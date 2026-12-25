import copy, pathlib
import pytest
from check_content import check, check_daruma

W = ["私|わたし","学生|がくせい","先生|せんせい","会社員|かいしゃいん","医者|いしゃ","人|ひと","はい|はい","いいえ|いいえ",
     "友達|ともだち","名前|なまえ","日本|にほん","中国|ちゅうごく","日本語|にほんご","英語|えいご","大学|だいがく","何|なに"]

def q(i, target="w1"):
    return dict(id=i, section="vocab", type="context", prompt="{私|わたし}は＿です。", choices=["{学生|がくせい}","{人|ひと}","{医者|いしゃ}","{先生|せんせい}"],
                answer=0, explain="x", targets=[target])

@pytest.fixture
def pack(tmp_path):
    ex = {"ja": "{私|わたし}です。", "zh": "是我。"}
    words = [dict(id=f"w{n+1}", surface=s.split("|")[0], reading=s.split("|")[1], meaning="x", example=dict(ex)) for n, s in enumerate(W)]
    p = dict(level="n5", version=1, words=words,
             kanji=[dict(id="k1", char="学", on=["ガク"], kun=[], meaning="x", wordIds=["w2"]), dict(id="k2", char="人", on=["ジン"], kun=["ひと"], meaning="x", wordIds=["w6"])],
             grammar=[dict(id="g1", title="x", form="x", explain="x", mistake="x", examples=[dict(ex) for _ in range(3)])],
             lessons=[dict(id="l1", no=1, title="x", wordIds=[w["id"] for w in words], kanjiIds=["k1","k2"], grammarIds=["g1"],
                           practice=[q(f"p{i}") for i in range(5)], test=[q(f"t{i}") for i in range(10)],
                           passage=dict(kind="reading", text="{私|わたし}は{学生|がくせい}です。", zh="x", questions=[q("r1")]))])
    for w in words:
        (tmp_path / f"{w['id']}.mp3").touch(); (tmp_path / f"{w['id']}-ex1.mp3").touch()
    for i in (1, 2, 3): (tmp_path / f"g1-ex{i}.mp3").touch()
    return copy.deepcopy(p), tmp_path

def has(errs, *parts): assert any(all(s in e for s in parts) for e in errs), errs

def test_valid_pack_passes(pack): assert check([], *pack) == []
def test_reading_not_in_jmdict(pack):
    p, d = pack; p["words"][1]["reading"] = "がっせい"; has(check([], p, d), "w2", "JMdict")
def test_duplicate_id(pack):
    p, d = pack; p["kanji"][0]["id"] = "w1"; has(check([], p, d), "w1", "重复")
def test_answer_out_of_range(pack):
    p, d = pack; p["lessons"][0]["test"][0]["answer"] = 4; has(check([], p, d), "t0", "答案")
def test_duplicate_choices(pack):
    p, d = pack; p["lessons"][0]["test"][0]["choices"][1] = "学生"; has(check([], p, d), "t0", "选项")
def test_missing_audio(pack):
    p, d = pack; (d / "w3.mp3").unlink(); has(check([], p, d), "w3", "音频")
def test_question_target_unknown(pack):
    p, d = pack; p["lessons"][0]["test"][0]["targets"] = ["zz"]; has(check([], p, d), "t0", "zz")
def test_example_uses_unlearned_word(pack):
    p, d = pack; p["words"][0]["example"]["ja"] = "{図書館|としょかん}です。"; has(check([], p, d), "w1", "図書館")
def test_gloss_allows_unlearned_word(pack):
    p, d = pack; p["words"][0]["example"].update(ja="{図書館|としょかん}です。", gloss={"図書館": "图书馆"}); assert check([], p, d) == []
def test_practice_uses_second_half_word(pack):
    p, d = pack; p["lessons"][0]["practice"][0]["targets"] = ["w16"]; has(check([], p, d), "p0", "前半")
def test_lesson_not_16_words(pack):
    p, d = pack; p["lessons"][0]["wordIds"].pop(); has(check([], p, d), "l1", "16")
def test_wrong_furigana(pack):
    p, d = pack; p["words"][0]["example"]["ja"] = "{私|わだし}です。"; has(check([], p, d), "w1", "读音")
def test_kanji_without_furigana(pack):
    p, d = pack; p["words"][0]["example"]["ja"] = "私です。"; has(check([], p, d), "w1", "注音")
def test_prices_and_forms_of_ii_count_as_learned():
    from check_content import unknown
    known = {"いい", "これ", "天気"}
    assert unknown("これは{三千円|さんぜんえん}です。", known) == []
    assert unknown("{天気|てんき}はよくなかったです。", known) == []
    assert unknown("{天気|てんき}はよくなかったです。", {"天気"}) != []
def test_prohibition_and_words_with_o_count_as_learned():
    from check_content import unknown
    assert unknown("お{菓子|かし}を{食|た}べてはいけません。", {"お菓子", "食べる"}) == []
    assert unknown("お{菓子|かし}です。", {"食べる"}) != []

def daruma(tmp_path, ja="{水|みず}、{飲|の}んだ？", zh="你喝水了吗？", *spoken):
    (tmp_path / "d-poke-0.mp3").touch()
    return check_daruma({"poke": [[ja, zh, *spoken]]}, tmp_path)
def test_daruma_line_passes(tmp_path): assert daruma(tmp_path) == []
def test_daruma_kanji_without_reading(tmp_path): has(daruma(tmp_path, "水、{飲|の}んだ？"), "d-poke-0", "注音")
def test_daruma_wrong_reading(tmp_path): has(daruma(tmp_path, "{水|すいい}、{飲|の}んだ？"), "d-poke-0", "读音")
def test_daruma_spoken_form_must_match(tmp_path): has(daruma(tmp_path, "{目|め}を{描|か}いて。", "画眼睛。", "めを、えがいて。"), "d-poke-0", "读音")
def test_daruma_chinese_has_no_ruby_marks(tmp_path): has(daruma(tmp_path, zh="去{初詣|はつもうで}。"), "d-poke-0", "中文")
def test_daruma_missing_audio(tmp_path): has(check_daruma({"letters": {"tokyo": {"ja": "はい。", "jaZh": "是。", "zh": ["好。"]}}}, tmp_path), "d-letters-tokyo", "音频")
