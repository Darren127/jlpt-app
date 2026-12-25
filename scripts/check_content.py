"""检查课程内容。用法：python scripts/check_content.py"""
import importlib.util, json, pathlib, re, sqlite3, sys
from make_audio import daruma_lines
from make_chunks import sentences
from ja import KANJI, RUBY, kana, norm, plain, sayable, tokens

ROOT = pathlib.Path(__file__).resolve().parent.parent
FREE_POS = {"助詞", "助動詞", "記号", "フィラー", "接頭詞"}
FREE_GROUP = {"接尾", "数", "固有名詞"}
FREE_WORDS = {"する", "さん", "です", "ます", "の", "で", "王"}   # 语法词和人名
CLOCK = re.compile(r"[一二三四五六七八九十]+時(半)?|[一二三四五六七八九十百千万]+円")
LISTEN_ONLY = {"response", "express", "task", "point"}

def _db():
    d = pathlib.Path(importlib.util.find_spec("jamdict_data").origin).parent / "jamdict.db"
    return sqlite3.connect(d)
DB = _db()

def in_jmdict(surface, reading):
    if surface == reading:
        return DB.execute("select 1 from Kana where text=? limit 1", (surface,)).fetchone() is not None
    return DB.execute("select 1 from Kanji k join Kana r on k.idseq=r.idseq where k.text=? and r.text=? limit 1", (surface, reading)).fetchone() is not None

def composed(s, known):
    """s 能否由学过的词拼成，例如 中国+人"""
    return s == "" or any(s.startswith(k) and composed(s[len(k):], known) for k in known if k)

def unknown(text, known):
    out = []
    text = CLOCK.sub("一", plain(text)).replace("じゃありません", "です").replace("いけません", "です").replace("降り", "降る").replace("＿", "、").replace("★", "、")
    known = known | {k[:-1] for k in known if k.endswith("に")} | {k[1:] for k in known if k.startswith("お") and len(k) > 2}   # お菓子 会被拆成 お＋菓子
    if "いい" in known: known |= {"よい", "良い"}   # いい 变化时用 よ
    for t in tokens(text):
        if t["pos"] in FREE_POS or t["pos_group1"] in FREE_GROUP: continue
        if {t["string"], t["orig"]} & (known | FREE_WORDS): continue
        if composed(t["string"], known): continue
        out.append(t["string"])
    return out

def check(kana_items, pack, audio_dir):
    errs, ids = [], set()
    audio_dir = pathlib.Path(audio_dir)
    def add(i):
        if i in ids: errs.append(f"{i}: 编号重复")
        ids.add(i)
    def audio(i):
        if not (audio_dir / f"{i}.mp3").exists(): errs.append(f"{i}: 缺少音频")
    def text(i, t, known, gloss=None, voiced=True):
        for part in RUBY.sub("", t).split("_")[::2]:
            if KANJI.search(part): errs.append(f"{i}: 汉字没有注音：{t}")
        if known is not None:
            bad = unknown(t, known | set(gloss or {}))
            if bad: errs.append(f"{i}: 用了没学过的词 {'、'.join(bad)}：{plain(t)}")
        if voiced and "＿" not in t and sayable(t) is None:
            errs.append(f"{i}: 读音对不上：{plain(t)} / {kana(t)} / {norm(kana(t))} ≠ {''.join(x['pron'] for x in tokens(plain(t)))}")

    for k in kana_items:
        add(k["id"]); audio(k["id"]); audio(f"{k['id']}-ex1")
        if k["char"] not in k["example"]["ja"]: errs.append(f"{k['id']}: 例词里没有 {k['char']}")
        if k["char"] != "ヲ" and not in_jmdict(k["example"]["ja"], k["example"]["ja"]): errs.append(f"{k['id']}: 例词不在 JMdict：{k['example']['ja']}")

    words = {w["id"]: w for w in pack["words"]}
    items = set(words) | {k["id"] for k in pack["kanji"]} | {g["id"] for g in pack["grammar"]}
    grammar = {g["id"]: g for g in pack["grammar"]}
    for w in pack["words"]:
        add(w["id"]); audio(w["id"]); audio(f"{w['id']}-ex1")
        if not in_jmdict(w["surface"], w["reading"]): errs.append(f"{w['id']}: {w['surface']}[{w['reading']}] 不在 JMdict")
        elif w["surface"] != w["reading"] and sayable(f"{{{w['surface']}|{w['reading']}}}") is None: errs.append(f"{w['id']}: 语音工具读不对 {w['surface']}[{w['reading']}]")
    for k in pack["kanji"]:
        add(k["id"])
        for i in k["wordIds"]:
            if i not in words: errs.append(f"{k['id']}: 找不到词 {i}")
            elif k["char"] not in words[i]["surface"]: errs.append(f"{k['id']}: {words[i]['surface']} 里没有 {k['char']}")
    for g in pack["grammar"]:
        add(g["id"])
        if len(g["examples"]) != 3: errs.append(f"{g['id']}: 例句应为 3 个")
        for n in range(len(g["examples"])): audio(f"{g['id']}-ex{n+1}")

    learned, placed = set(), set()
    for l in pack["lessons"]:
        add(l["id"])
        if len(l["wordIds"]) != 16: errs.append(f"{l['id']}: 每课应有 16 个词，现在 {len(l['wordIds'])}")
        if len(l["kanjiIds"]) != 2: errs.append(f"{l['id']}: 每课应有 2 个汉字")
        if len(l["practice"]) != 5 or len(l["test"]) != 10: errs.append(f"{l['id']}: 练习应 5 题、测验应 10 题")
        forms = lambda wid: {words[wid]["surface"], words[wid]["reading"]}
        half = learned.union(*(forms(i) for i in l["wordIds"][:8]))
        full = half.union(*(forms(i) for i in l["wordIds"]))
        half_ids = placed | set(l["wordIds"][:8]) | set(l["kanjiIds"][:1]) | set(l["grammarIds"][:1])
        placed |= set(l["wordIds"]) | set(l["kanjiIds"]) | set(l["grammarIds"])
        for i in l["wordIds"]:
            e = words[i]["example"]; text(i, e["ja"], full, e.get("gloss"))
        for i in l["grammarIds"]:
            for e in grammar[i]["examples"]: text(i, e["ja"], full, e.get("gloss"))
        p = l["passage"]
        for line in p["text"].split("\n"): text(f"{l['id']}-passage", line.split("：", 1)[-1], full, p.get("gloss"))
        if p["kind"] == "listening": audio(f"{l['id']}-passage")
        for q in l["practice"] + l["test"] + p["questions"]:
            i = q["id"]; add(i)
            practice = q in l["practice"]
            n = len(q["choices"])
            if n not in (3, 4): errs.append(f"{i}: 选项应为 3 或 4 个")
            if not 0 <= q["answer"] < n: errs.append(f"{i}: 答案超出选项范围")
            if len({plain(c) for c in q["choices"]}) != n: errs.append(f"{i}: 选项重复")
            if q["type"] in LISTEN_ONLY and q in l["practice"] + l["test"] and not q.get("script"): errs.append(f"{i}: 听力题没有原文")
            for t in q["targets"]:
                if t not in items: errs.append(f"{i}: 找不到对应内容 {t}")
                elif practice and t not in half_ids: errs.append(f"{i}: 练习只能用前半课内容，{t} 在后半")
                elif t not in placed: errs.append(f"{i}: {t} 还没学")
            if q["prompt"] and q["type"] not in ("comprehension", "task", "point", "express", "response"):
                text(i, q["prompt"], half if practice else full, q.get("gloss"), voiced="_" not in q["prompt"])
            if q.get("script"):
                audio(i)
                for line in q["script"].split("\n"): text(i, line.split("：", 1)[-1], half if practice else full, q.get("gloss"))
        learned = full
    return errs

def check_daruma(data, audio_dir):
    """达摩说的话：汉字都有注音，读音对得上，录音齐全，中文里没有注音记号"""
    errs, audio_dir = [], pathlib.Path(audio_dir)
    for name, ja, spoken in daruma_lines(data):
        if KANJI.search(RUBY.sub("", ja)): errs.append(f"{name}: 汉字没有注音：{ja}")
        elif spoken and norm(kana(ja)) != norm(spoken) or not spoken and sayable(ja) is None: errs.append(f"{name}: 读音对不上：{plain(ja)} / {spoken or kana(ja)}")
        if not (audio_dir / f"{name}.mp3").exists(): errs.append(f"{name}: 缺少音频")
    def chinese(node, name="d"):
        if isinstance(node, dict):
            for k, v in node.items():
                if k == "zh" and isinstance(v, list): yield from ((f"{name}-zh", s) for s in v)
                elif k == "jaZh": yield f"{name}-jaZh", v
                elif k != "ja": yield from chinese(v, f"{name}-{k}")
        elif isinstance(node[0], str): yield name, node[1]
        else:
            for i, v in enumerate(node): yield from chinese(v, f"{name}-{i}")
    for name, zh in chinese(data):
        if not zh or "{" in zh or "_" in zh: errs.append(f"{name}: 中文是空的，或混进了注音记号：{zh}")
    return errs

if __name__ == "__main__":
    load = lambda n: json.loads((ROOT / "content" / n).read_text("utf-8"))
    errs = check(load("kana.json"), load("n5.json"), ROOT / "public" / "audio")
    errs += check_daruma(load("daruma.json"), ROOT / "public" / "audio")
    chunks = load("chunks.json")
    errs += [f"{i}: 例句没有切块或已过期，请运行 make_chunks.py" for i, t in sentences(load("n5.json")) if "".join(chunks.get(i, [])) != t]
    print("\n".join(errs)); print(f"{len(errs)} errors")
    sys.exit(bool(errs))
