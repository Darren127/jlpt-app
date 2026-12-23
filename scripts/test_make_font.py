import pytest
from fontTools.ttLib import TTFont
from make_font import OUT, japanese_chars

@pytest.mark.parametrize("weight", ["medium", "bold"])
def test_font_has_every_japanese_character_in_the_course(weight):
    have = TTFont(OUT / f"zen-maru-{weight}.woff2").getBestCmap()
    assert sorted(c for c in japanese_chars() if ord(c) not in have) == []
