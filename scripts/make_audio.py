"""生成音频。只重做文字有变化的文件。用法：python scripts/make_audio.py"""
import json, os, re, pathlib, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
import numpy as np
import pyopenjtalk
from ja import hira2kata, sayable, word_sayable

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "audio"
INDEX = OUT / "index.json"
VERSION = "4"

# 语速，1 是正常。初学者要听得清，所以都放慢；单个假名另外拉长到固定的长度。
SPEED = {"word": 0.65, "sentence": 0.72, "dialogue": 0.78}
KANA_SECONDS = 0.36
WORD_SECONDS = 0.45
LEAD, TAIL = 0.2, 0.3
# 主要声音用 tohoku-f01；对话里的 B 用 Mei。Mei 念单个假名时会变成很短的杂音，不要用它念假名。
VOICE = str(ROOT / "scripts" / "voices" / "tohoku-f01-neutral.htsvoice")
# 达摩用开心的声音，再调高一点，听起来像个小家伙
DARUMA_VOICE, DARUMA_PITCH, DARUMA_SPEED = str(ROOT / "scripts" / "voices" / "tohoku-f01-happy.htsvoice"), 3.5, 0.86

@lru_cache(maxsize=None)
def _engine(voice):
    return pyopenjtalk.HTSEngine(voice.encode() if voice else pyopenjtalk.DEFAULT_HTS_VOICE)

def _tts(text, speed, voice=VOICE, pitch=0):
    e = _engine(voice)
    e.set_speed(speed)
    e.add_half_tone(pitch)
    return e.synthesize(pyopenjtalk.extract_fullcontext(text)), e.get_sampling_frequency()

def _loud(x, sr, level):
    w = int(0.02 * sr)
    rms = np.array([np.sqrt(np.mean(x[i:i + w] ** 2)) for i in range(0, len(x) - w, w)])
    return np.flatnonzero(rms > level * rms.max()) * 0.02

def steady(x, sr):
    """清楚的声音从第几秒开始、一共多少秒。短促的杂音不会算成长的声音。"""
    on = _loud(x, sr, 0.2)
    return float(on[0]), len(on) * 0.02

def _trim(x, sr):
    """去掉多余的静音，并统一音量"""
    on = _loud(x, sr, 0.02)
    body = x[int(max(0, on[0] - 0.03) * sr):int((on[-1] + 0.07) * sr)]
    body = body * (26000 / np.abs(body).max())
    return np.concatenate([np.zeros(int((LEAD - 0.03) * sr)), body, np.zeros(int(TAIL * sr))])

def long_kana(k):
    """把单个假名写成拉长元音的样子，并确认音素没有变（「シー」会被念成 si，要写成「シイ」）。"""
    want = pyopenjtalk.g2p(k).split()
    for text in (k + "ー", *(k + v for v in "アイウエオ")):
        if [p.lower() for p in pyopenjtalk.g2p(text).split()] == [p.lower() for p in want + want[-1:]]: return text
    raise ValueError(f"语音工具念不准：{k}")

def synth(lines, kind):
    if kind == "kana":
        # 单个假名太短，语音工具念不清楚，所以拉长元音来念，和老师示范时一样
        for speed in (0.7, 0.6, 0.5, 0.42, 0.35, 0.3):
            x, sr = _tts(long_kana(hira2kata(lines[0])), speed)
            if steady(x, sr)[1] >= KANA_SECONDS: break
        return _trim(x, sr), sr
    if kind == "daruma":
        x, sr = _tts(lines[0], DARUMA_SPEED, DARUMA_VOICE, DARUMA_PITCH)
        return _trim(x, sr), sr
    if kind == "word":
        for speed in (SPEED["word"], 0.55, 0.47, 0.4, 0.33, 0.3):   # 两拍的短词再放慢一些
            x, sr = _tts(lines[0], speed)
            x = _trim(x, sr)
            if len(x) / sr - LEAD - TAIL >= WORD_SECONDS: break
        return x, sr
    parts = []
    for line in lines:
        who, sep, body = line.partition("：")
        x, sr = _tts(body if sep else line, SPEED[kind], None if sep and who == "B" else VOICE)
        parts += [_trim(x, sr), np.zeros(int(sr * (0.2 if len(lines) > 1 else 0)))]
    return np.concatenate(parts), sr

def kind_of(name, lines):
    if name.startswith("d-"): return "daruma"
    if len(lines) == 1 and re.fullmatch("[ぁ-ヺ]", lines[0]): return "kana"
    if name.startswith("k-") and "-ex" not in name and len(lines[0]) <= 2 and not lines[0].endswith("ー"): return "kana"
    if name.startswith("k-") or ("-w" in name and "-ex" not in name): return "word"
    return "dialogue" if len(lines) > 1 else "sentence"


def say(marked):
    text = sayable(marked)
    if text is None: raise ValueError(f"语音工具读不对：{marked}")
    return text

def say_lines(text):
    """对话逐行处理，保留「A：」标记。"""
    out = []
    for line in text.split("\n"):
        who, sep, body = line.rpartition("：")
        out.append(who + sep + say(body))
    return out

def daruma_lines(node, name="d"):
    """达摩说的话：[日语, 中文] 或 [日语, 中文, 念法]。编号是它在文件里的位置。"""
    if isinstance(node, dict) and "ja" in node: yield name, node["ja"], None
    elif isinstance(node, dict):
        for k, v in node.items(): yield from daruma_lines(v, f"{name}-{k}")
    elif isinstance(node[0], str): yield name, node[0], node[2] if len(node) > 2 else None
    else:
        for i, v in enumerate(node): yield from daruma_lines(v, f"{name}-{i}")

def jobs():
    load = lambda n: json.loads((ROOT / "content" / n).read_text("utf-8"))
    out = {}
    for k in load("kana.json"):
        word = word_sayable(k["example"]["ja"])
        out[k["id"]] = [word if k.get("special") else hira2kata(k["char"])]
        out[f"{k['id']}-ex1"] = [word]
    p = load("n5.json")
    for w in p["words"]:
        out[w["id"]] = [word_sayable(w["reading"]) if w["surface"] == w["reading"] else say(f"{{{w['surface']}|{w['reading']}}}")]
        out[f"{w['id']}-ex1"] = [say(w["example"]["ja"])]
    for g in p["grammar"]:
        for n, e in enumerate(g["examples"], 1): out[f"{g['id']}-ex{n}"] = [say(e["ja"])]
    for l in p["lessons"]:
        if l["passage"]["kind"] == "listening": out[f"{l['id']}-passage"] = say_lines(l["passage"]["text"])
        for q in l["practice"] + l["test"] + l["passage"]["questions"]:
            if q.get("script"): out[q["id"]] = say_lines(q["script"])
    for name, ja, spoken in daruma_lines(load("daruma.json")): out[name] = [spoken or say(ja)]
    return out

def render(job):
    name, lines = job
    x, sr = synth(lines, kind_of(name, lines))
    pcm = np.clip(x, -32768, 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(sr), "-ac", "1", "-i", "-", "-ar", "24000", "-b:a", "64k", str(OUT / f"{name}.mp3")], input=pcm, check=True)
    return name

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    want = {k: VERSION + "|" + "\n".join(v) for k, v in jobs().items()}
    have = json.loads(INDEX.read_text("utf-8")) if INDEX.exists() else {}
    todo = [(k, v.split("|", 1)[1].split("\n")) for k, v in want.items() if have.get(k) != v or not (OUT / f"{k}.mp3").exists()]
    with ProcessPoolExecutor(min(8, os.cpu_count() or 2)) as ex:
        for _ in ex.map(render, todo, chunksize=4): pass
    for f in OUT.glob("*.mp3"):
        if f.stem not in want: f.unlink()
    INDEX.write_text(json.dumps(want, ensure_ascii=False, indent=0, sort_keys=True), "utf-8")
    print(f"生成 {len(todo)} 个，共 {len(want)} 个")
