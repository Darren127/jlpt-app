"""从 KanjiVG（CC BY-SA 3.0）取五十音和汉字的笔顺。用法：python scripts/make_strokes.py"""
import json, pathlib, re, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = "https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/%05x.svg"

def fetch(c):
    for wait in (2, 5, 10, 20, None):
        try:
            svg = urllib.request.urlopen(URL % ord(c), timeout=30).read().decode("utf-8")
            break
        except urllib.error.HTTPError as e:
            if e.code != 429 or wait is None: raise
            time.sleep(wait)
    return c, re.findall(r'<path[^>]*\sd="([^"]+)"', svg)

if __name__ == "__main__":
    load = lambda n: json.loads((ROOT / "content" / n).read_text("utf-8"))
    chars = {c for k in load("kana.json") for c in k["char"]} | {k["char"] for k in load("n5.json")["kanji"]}
    with ThreadPoolExecutor(3) as ex: strokes = dict(sorted(ex.map(fetch, chars)))
    assert all(strokes.values())
    out = {"license": "Stroke data from KanjiVG (https://kanjivg.tagaini.net), © Ulrich Apel, CC BY-SA 3.0", "strokes": strokes}
    (ROOT / "content" / "strokes.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(len(strokes))
