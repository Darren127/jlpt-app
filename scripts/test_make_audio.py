import json
import numpy as np
import pytest
import pyopenjtalk
from ja import hira2kata
from make_audio import ROOT, jobs, kind_of, long_kana, steady, synth

KANA = sorted({v[0] for k, v in jobs().items() if kind_of(k, v) == "kana"})

def test_every_single_kana_is_long_and_steady_enough_to_hear():
    bad = {}
    for k in KANA:
        x, sr = synth([k], "kana")
        start, seconds = steady(x, sr)
        if not (0.28 <= seconds <= 0.75 and start <= 0.4): bad[k] = (start, seconds)
    assert bad == {}

def test_every_kana_is_pronounced_like_its_romaji():
    items = json.loads((ROOT / "content" / "kana.json").read_text("utf-8"))
    for k in items:
        if k.get("special"): continue
        said = pyopenjtalk.g2p(long_kana(hira2kata(k["char"]))).lower().split()
        assert "".join(said[:-1]) == k["romaji"], k["char"]
        assert said[-1] == said[-2]

@pytest.mark.parametrize("text,kind,low,high", [("学生", "word", 0.75, 1.3), ("パン", "word", 0.42, 0.9), ("ペン", "word", 0.42, 0.9), ("水", "word", 0.42, 0.9), ("私は学生です。", "sentence", 1.5, 2.6)])
def test_speech_is_slow_enough_for_beginners(text, kind, low, high):
    x, sr = synth([text], kind)
    assert low <= len(x) / sr - 0.5 <= high

def test_dialogue_uses_two_voices():
    a, sr = synth(["A：これは本です。"], "dialogue"); b, _ = synth(["B：これは本です。"], "dialogue")
    assert len(a) != len(b) or not np.allclose(a, b)

def test_one_kana_words_are_lengthened_too():
    assert kind_of("k-3081-ex1", ["め"]) == "kana"
    assert steady(*synth(["め"], "kana"))[1] >= 0.28
