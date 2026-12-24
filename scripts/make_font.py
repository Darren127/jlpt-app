"""把 Zen Maru Gothic（SIL OFL 1.1）裁成课程用得到的字，离线也能显示。加了新课程后要重新运行。"""
import json, pathlib, sys, tempfile, urllib.request
from fontTools import subset

ROOT = pathlib.Path(__file__).parent.parent
OUT = ROOT / "src" / "ui" / "fonts"
URL = "https://raw.githubusercontent.com/google/fonts/main/ofl/zenmarugothic/"
JA_KEYS = {"surface", "reading", "ja", "form", "char", "masu", "script", "on", "kun", "text", "prompt", "choices"}

def strings(node, key=None):
    if isinstance(node, dict):
        for k, v in node.items(): yield from strings(v, k)
    elif isinstance(node, list):
        for v in node: yield from strings(v, key)
    elif isinstance(node, str): yield key, node

def in_japan(c):
    """日本汉字；「动词」这类简体字由手机自带的字体显示"""
    try: return bool(c.encode("cp932"))
    except UnicodeEncodeError: return False

def japanese_chars():
    """课程里日语用到的全部字，加上完整的假名"""
    out = {chr(c) for c in (*range(0x3041, 0x3094), *range(0x30A1, 0x30F7), 0x30FB, 0x30FC)}
    for f in ("kana.json", "n5.json"):
        for k, s in strings(json.loads((ROOT / "content" / f).read_text("utf-8"))):
            if k in JA_KEYS: out |= {c for c in s if "぀" <= c <= "ヿ" or "一" <= c <= "鿿" or c == "々"}
    # 地图上的站名
    out |= {c for c in (ROOT / "src" / "core" / "trip.ts").read_text("utf-8") if "一" <= c <= "鿿"}
    return {c for c in out if in_japan(c)}

def main():
    OUT.mkdir(exist_ok=True)
    text = "".join(sorted(japanese_chars() | set(map(chr, range(0x20, 0x7F))) | set("、。「」！？〜～・ー（）：；…，／＿★０１２３４５６７８９")))
    with tempfile.TemporaryDirectory() as tmp:
        for w in ("Medium", "Bold"):
            src = pathlib.Path(tmp) / f"{w}.ttf"
            urllib.request.urlretrieve(URL + f"ZenMaruGothic-{w}.ttf", src)
            subset.main([str(src), f"--text={text}", "--flavor=woff2", f"--output-file={OUT / f'zen-maru-{w.lower()}.woff2'}"])
        urllib.request.urlretrieve(URL + "OFL.txt", OUT / "OFL.txt")
    print(len(text), "字")

if __name__ == "__main__":
    sys.exit(main())
