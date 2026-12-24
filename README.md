# Gambatte Japanese

从五十音到 JLPT N1 的个人学习 APP。现在是试用版：五十音全部，N5 前 15 课（共约 50 课，陆续加入）。

```bash
npm install && npm run dev      # 本地打开
npm test                        # 逻辑与页面测试
npm run build && npm run e2e    # 浏览器里走完整流程
```

课程内容在 `content/`。改完要重新生成音频并检查：

```bash
python3 -m venv .venv && .venv/bin/pip install -r scripts/requirements.txt
.venv/bin/python scripts/make_audio.py && .venv/bin/python scripts/make_strokes.py
.venv/bin/python scripts/make_chunks.py && .venv/bin/python scripts/make_font.py
.venv/bin/python scripts/check_content.py
```

已发布的内容编号不能改，也不能重用，学习记录靠它对应。
