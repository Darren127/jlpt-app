"""把例句切成小块，给「听句子，排顺序」用。加了新课程后要重新运行。"""
import json, pathlib, re
from ja import RUBY, plain, tokens

ROOT = pathlib.Path(__file__).resolve().parent.parent
GLUE_POS, GLUE_GROUP = {"助詞", "助動詞", "記号"}, {"接尾", "非自立"}

def chunks(marked):
    """在实词前面切开。注音括号里、「じゃありません」和「勉強します」中间不切。"""
    text = plain(marked)
    # 每个字在原文里的位置；注音中间的字标 None，不能切
    at, pos = [], 0
    for m in re.finditer(RUBY.pattern + r"|.", marked, re.S):
        body = m[1] or m[0]
        at += [m.start()] + [None] * (len(body) - 1)
    cuts, i, prev = [0], 0, None
    for t in tokens(text):
        s = t["string"]
        if not text.startswith(s, i): raise ValueError(f"切不开：{text}")
        glue = (t["pos"] in GLUE_POS or t["pos_group1"] in GLUE_GROUP or (prev and (
            prev["pos"] == "接頭詞" or prev["pos_group1"] == "数" and t["pos_group1"] in ("数", "接尾")
            or prev["string"] == "じゃ" and t["orig"] == "ある"
            or prev["pos_group1"] == "サ変接続" and t["orig"] == "する")))
        if i and not glue and at[i] is not None: cuts.append(at[i])
        i, prev = i + len(s), t
    cuts.append(len(marked))
    return [marked[a:b] for a, b in zip(cuts, cuts[1:])]

def sentences(pack):
    for w in pack["words"]: yield f"{w['id']}-ex1", w["example"]["ja"]
    for g in pack["grammar"]:
        for n, e in enumerate(g["examples"], 1): yield f"{g['id']}-ex{n}", e["ja"]

if __name__ == "__main__":
    pack = json.loads((ROOT / "content" / "n5.json").read_text("utf-8"))
    rows = {i: chunks(t) for i, t in sentences(pack)}
    (ROOT / "content" / "chunks.json").write_text("{\n" + ",\n".join(f'"{k}": {json.dumps(v, ensure_ascii=False)}' for k, v in rows.items()) + "\n}\n", "utf-8")
    print(len(rows), "句")
