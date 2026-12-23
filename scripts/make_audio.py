"""生成音频。只重做文字有变化的文件。用法：python scripts/make_audio.py"""
import json, os, pathlib, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from ja import hira2kata, sayable, word_sayable

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "audio"
INDEX = OUT / "index.json"
VERSION = "1"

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
    return out

def render(job):
    import pyopenjtalk
    name, lines = job
    parts, sr = [], 48000
    for line in lines:
        who, sep, body = line.partition("：")
        x, sr = pyopenjtalk.tts(body if sep else line, speed=0.9, half_tone=-4.0 if sep and who == "B" else 0.0)
        parts += [x, np.zeros(int(sr * (0.5 if len(lines) > 1 else 0.1)))]
    pcm = np.clip(np.concatenate(parts), -32768, 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(sr), "-ac", "1", "-i", "-", "-ar", "24000", "-b:a", "64k", str(OUT / f"{name}.mp3")], input=pcm, check=True)
    return name

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    want = {k: VERSION + "|" + "\n".join(v) for k, v in jobs().items()}
    have = json.loads(INDEX.read_text("utf-8")) if INDEX.exists() else {}
    todo = [(k, v.split("|", 1)[1].split("\n")) for k, v in want.items() if have.get(k) != v or not (OUT / f"{k}.mp3").exists()]
    with ProcessPoolExecutor(min(8, os.cpu_count() or 2)) as ex:
        for _ in ex.map(render, todo, chunksize=8): pass
    for f in OUT.glob("*.mp3"):
        if f.stem not in want: f.unlink()
    INDEX.write_text(json.dumps(want, ensure_ascii=False, indent=0, sort_keys=True), "utf-8")
    print(f"生成 {len(todo)} 个，共 {len(want)} 个")
