"""日语文本的共用工具：注音展开、分词、读音比较。"""
import re
from functools import lru_cache
import pyopenjtalk

RUBY = re.compile(r"\{([^{}|]+)\|([^{}|]+)\}")
KANJI = re.compile(r"[一-龯々]")

def plain(t): return RUBY.sub(r"\1", t).replace("_", "")
def kana(t): return RUBY.sub(r"\2", t).replace("_", "")
def hira2kata(s): return "".join(chr(ord(c) + 96) if "ぁ" <= c <= "ゖ" else c for c in s)

@lru_cache(maxsize=None)
def tokens(text): return pyopenjtalk.run_frontend(text)

_VOWEL = {}
for v, row in {"ア": "アカサタナハマヤラワガザダバパャァ", "イ": "イキシチニヒミリギジヂビピィ", "ウ": "ウクスツヌフムユルグズヅブプュゥヴ",
               "エ": "エケセテネヘメレゲゼデベペェ", "オ": "オコソトノホモヨロヲゴゾドボポョォ"}.items():
    for c in row: _VOWEL[c] = v

def norm(s):
    """把假名变成可比较的发音：长音、助词 は/へ/を、ぢ/づ 视为相同。"""
    s = "".join(c for c in hira2kata(s) if "ァ" <= c <= "ヶ" or c == "ー")
    out = ""
    for c in s:
        prev = _VOWEL.get(out[-1]) if out else None
        if c == "ー" and prev: c = prev
        elif c == "ウ" and prev == "オ": c = "オ"
        elif c == "イ" and prev == "エ": c = "エ"
        out += c
    return out.translate(str.maketrans("ハヘヲヂヅ", "ワエオジズ"))

def spoken(text): return norm("".join(t["pron"].replace("’", "") for t in tokens(text)))

# 语音工具常读成另一种读法的词。只有人工确认过的才放进来，否则会掩盖写错的注音。
ALT = {("日本人", "にほんじん"), ("何", "なん"), ("何", "なに"), ("明日", "あした"), ("昨日", "きのう"), ("家", "いえ"), ("私", "わたし"), ("降", "ふ")}

def sayable(marked):
    """返回能让语音工具读对的文字；读不对的返回 None（多半是注音写错了）。"""
    want = norm(kana(marked))
    if spoken(plain(marked)) == want: return plain(marked)
    text = RUBY.sub(lambda m: hira2kata(m[2]) if (m[1], m[2]) in ALT else m[1], marked).replace("_", "")
    return text if spoken(text) == want else None

def word_sayable(word):
    """单个假名词：开头的 は/へ 可能被当成助词，要严格比较。"""
    strict = lambda s: s.translate(str.maketrans("ヅヂ", "ズジ"))
    pron = "".join(t["pron"].replace("’", "") for t in tokens(word))
    head = strict(hira2kata(word))[0]
    return word if pron[:1] == head and spoken(word) == norm(word) else hira2kata(word)
