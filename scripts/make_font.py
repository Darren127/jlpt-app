"""把字体裁成用得到的字，离线也能显示。改了文案、加了新课程后都要重新运行。
中文用霞鹜文楷，日文用 Klee One（两种字出自同一套笔形，放在一起很协调），印章和大字用毛笔体 Yuji Boku，数字用 Zen Maru Gothic。都是 SIL OFL 1.1。"""
import json, pathlib, re, sys, tempfile, urllib.request
from fontTools import subset

ROOT = pathlib.Path(__file__).parent.parent
OUT = ROOT / "src" / "ui" / "fonts"
GOOGLE = "https://raw.githubusercontent.com/google/fonts/main/ofl/"
FONTS = {
    "wenkai": "https://raw.githubusercontent.com/lxgw/LxgwWenKai/main/fonts/TTF/LXGWWenKai-Medium.ttf",
    "klee": GOOGLE + "kleeone/KleeOne-SemiBold.ttf", "brush": GOOGLE + "yujiboku/YujiBoku-Regular.ttf", "num": GOOGLE + "zenmarugothic/ZenMaruGothic-Black.ttf",
}
JA_KEYS = {"surface", "reading", "ja", "form", "char", "masu", "script", "on", "kun", "text", "prompt", "choices"}
ASCII = set(map(chr, range(0x20, 0x7F)))
KANA = {chr(c) for c in (*range(0x3041, 0x3097), *range(0x30A1, 0x30F7), 0x30FB, 0x30FC)}
MARKS = set("、。「」『』！？〜～・ー（）：；…，／＿★〇０１２３４５６７８９ 　")
KANJI = lambda s: {c for c in s if "一" <= c <= "鿿" or c == "々"}

def strings(node, key=None):
    if isinstance(node, dict):
        for k, v in node.items(): yield from strings(v, k)
    elif isinstance(node, list):
        for v in node: yield from strings(v, key)
    elif isinstance(node, str): yield key, node

def content(*names):
    for f in names: yield from strings(json.loads((ROOT / "content" / f).read_text("utf-8")))

def source(): return "".join(p.read_text("utf-8") for p in sorted((ROOT / "src").rglob("*.ts*")))

def in_japan(c):
    """日本汉字；「动词」这类简体字由中文字体显示"""
    try: return bool(c.encode("cp932"))
    except UnicodeEncodeError: return False

def japanese_chars():
    """课程和达摩说的日语用到的全部字，加上完整的假名"""
    out = KANA | {c for k, s in content("kana.json", "n5.json") if k in JA_KEYS for c in KANJI(s)}
    out |= {c for _, s in content("daruma.json") for c in KANJI(s)} | KANJI((ROOT / "src" / "core" / "trip.ts").read_text("utf-8"))
    # 界面里直接写的日语
    out |= {c for s in re.findall(r"lang=\"ja\"[^>]*>([^<{]+)<", source()) for c in KANJI(s)}
    return {c for c in out if in_japan(c)}

def chinese_chars():
    """界面、讲解和译文里的字"""
    return KANJI(source()) | {c for _, s in content("kana.json", "n5.json", "daruma.json") for c in KANJI(s)} | KANA

def brush_chars():
    """印章册的地名和日期、达摩肚子上的字、过关时的大字"""
    trip = (ROOT / "src" / "core" / "trip.ts").read_text("utf-8")
    return {c for c in KANJI(trip) if in_japan(c)} | KANA | set("〇一二三四五六七八九十百年月日令和旅記念達摩正解合格縁夢福印見事惜大丈夫回立上卒祝第課灯")

def common_chars():
    """常用汉字里剩下的字：自己写的愿望会用到，需要时才下载"""
    out = set()
    for hi in range(0xB0, 0xD8):
        for lo in range(0xA1, 0xFF):
            try: out.add(bytes([hi, lo]).decode("gb2312"))
            except UnicodeDecodeError: pass
    return out - chinese_chars()

def main():
    OUT.mkdir(exist_ok=True)
    zh = MARKS | ASCII | set("“”‘’《》·—％＋－×÷＝→←○●✓℃￥")
    jobs = {"wenkai": ("wenkai", chinese_chars() | zh), "wenkai-more": ("wenkai", common_chars()), "klee": ("klee", japanese_chars() | MARKS | ASCII), "brush": ("brush", brush_chars() | MARKS | set("0123456789")), "num": ("num", set("0123456789/%+-.: ×"))}
    with tempfile.TemporaryDirectory() as tmp:
        src = {}
        for name, url in FONTS.items():
            src[name] = pathlib.Path(tmp) / f"{name}.ttf"
            urllib.request.urlretrieve(url, src[name])
        for out, (name, chars) in jobs.items():
            subset.main([str(src[name]), f"--text={''.join(sorted(chars))}", "--flavor=woff2", f"--output-file={OUT / f'{out}.woff2'}"])
            print(out, len(chars), "字", (OUT / f"{out}.woff2").stat().st_size // 1024, "KB")
        for f, url in {"OFL-wenkai.txt": "https://raw.githubusercontent.com/lxgw/LxgwWenKai/main/OFL.txt", "OFL-klee.txt": GOOGLE + "kleeone/OFL.txt", "OFL-brush.txt": GOOGLE + "yujiboku/OFL.txt", "OFL-num.txt": GOOGLE + "zenmarugothic/OFL.txt"}.items():
            urllib.request.urlretrieve(url, OUT / f)

if __name__ == "__main__":
    sys.exit(main())
