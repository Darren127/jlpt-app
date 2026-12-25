import pytest
from fontTools.ttLib import TTFont
from make_font import OUT, brush_chars, chinese_chars, common_chars, japanese_chars

@pytest.mark.parametrize("name,chars", [("klee", japanese_chars), ("wenkai", chinese_chars), ("brush", brush_chars), ("wenkai-more", common_chars)])
def test_font_has_every_character_the_app_uses(name, chars):
    """改了文案或加了课程以后没有重新运行 make_font.py，这里就会失败"""
    have = TTFont(OUT / f"{name}.woff2").getBestCmap()
    assert sorted(c for c in chars() if ord(c) not in have) == []
