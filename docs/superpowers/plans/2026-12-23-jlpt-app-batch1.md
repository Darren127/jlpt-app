# JLPT 学习 APP 第一批（试用版）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 做出可在手机上使用的试用版：全部五十音、N5 前 5 课、复习、备份。

**Architecture:** 纯前端 PWA，没有服务器。课程内容是按级别分开的 JSON 内容包，由脚本检查并预先生成音频；学习记录存 IndexedDB。学习逻辑是不依赖界面的纯函数，界面只调用它们。

**Tech Stack:** TypeScript、React 19、Vite 8、vite-plugin-pwa 2、ts-fsrs 6、idb 8、Vitest、fake-indexeddb、Playwright；内容脚本用 Python 3（pyopenjtalk-plus、jamdict-data）。

**Spec:** `docs/superpowers/specs/2026-12-23-jlpt-app-design.md`

**不在本计划内：** N5 第 6 课以后（第二批）、模拟考（第三批）。两者各有自己的计划。试用版的「模拟考」页显示「N5 课程完成后开放」。

## Global Constraints

- 项目根目录：`/home/user/jlpt-app`，独立 git 仓库；不推送、不发布，除非用户同意。
- 界面文字全部用简体中文；日语文字的元素加 `lang="ja"`，避免显示成中文字形。
- 没有账号、服务器、AI 调用、统计追踪。
- 每天新词：10 分钟 = 4 个，15 分钟 = 8 个（默认），30 分钟 = 16 个。
- 待复习超过 60 个：当天不上新课。
- 课程测验 ≥ 80% 解锁下一课；五十音测验 ≥ 90% 进入 N5。
- 每课 16 个词、2 个汉字、1 到 2 个语法点。
- 备份提醒每 7 天一次。
- 内容编号发布后永不更改或重用。
- 不复制 JLPT 真题或教材。
- 来源页注明：JMdict（EDRDG，CC BY-SA）、KanjiVG（CC BY-SA 3.0）、Open JTalk 与 HTS Voice "Mei"（按随附许可）。
- 触控目标至少 44×44 px；正文对比度至少 4.5:1；360 px 宽不横向滚动。

## Review Focus

1. 连点答案按钮：只记一次，不跳过下一题。（任务 7）
2. 手机日期被调回过去或换了时区：不产生负数、不丢记录、不重复发放当天新词。（任务 4）
3. 浏览器禁止存储或空间已满：明确告知「记录无法保存」，不能假装已保存。（任务 7）
4. 导入损坏、不是本 APP、或版本更新的备份：拒绝并说明，原记录不变。（任务 5）
5. 学到一半时 APP 有新版本：不自动刷新，回到首页才提示更新。（任务 9）

## File Structure

```
jlpt-app/
  content/kana.json, content/n5.json      课程内容（唯一来源）
  scripts/check_content.py                对照词典并检查内容
  scripts/make_audio.py                   生成音频
  scripts/make_strokes.py                 从 KanjiVG 生成笔顺
  public/audio/, public/strokes/          生成物
  src/content/types.ts, load.ts           内容类型与读取
  src/core/furigana.ts                    假名标注解析
  src/core/srs.ts                         复习排程
  src/core/today.ts                       今天学什么
  src/core/quiz.ts                        出题、判分、解锁
  src/data/db.ts, backup.ts               存储、备份
  src/ui/                                 组件、页面、样式
  tests/, e2e/
```

---

### Task 1: 项目与内容格式

**Files:** Create `package.json`、`vite.config.ts`、`src/content/types.ts`、`src/content/load.ts`、`src/core/furigana.ts`；Test `tests/furigana.test.ts`

**Interfaces — Produces:**
```ts
type LevelId = 'n5'|'n4'|'n3'|'n2'|'n1'
type JaText = string                       // "{学生|がくせい}です"
interface Example { ja: JaText; zh: string; audio: string }
interface Kana { id: string; char: string; romaji: string; script: 'hira'|'kata'; lesson: number; audio: string; strokes: string[]; example: Example }
interface Word { id: string; surface: string; reading: string; meaning: string; trap?: string; audio: string; example: Example }
interface Kanji { id: string; char: string; on: string[]; kun: string[]; meaning: string; wordIds: string[] }
interface Grammar { id: string; title: string; form: string; explain: string; examples: Example[]; mistake: string }
type Section = 'vocab'|'grammar'|'reading'|'listening'
interface Question { id: string; section: Section; type: string; prompt: JaText; audio?: string; choices: JaText[]; answer: number; explain: string; targets: string[] }
interface Passage { kind: 'reading'|'listening'; text: JaText; zh: string; audio?: string; questions: Question[] }
interface Lesson { id: string; no: number; title: string; wordIds: string[]; kanjiIds: string[]; grammarIds: string[]; passage: Passage; practice: Question[]; test: Question[] }
interface LevelPack { level: LevelId; version: number; words: Word[]; kanji: Kanji[]; grammar: Grammar[]; lessons: Lesson[] }
function parseFurigana(t: JaText): { text: string; ruby?: string }[]
function plain(t: JaText): string
function loadKana(): Promise<Kana[]>
function loadLevel(l: LevelId): Promise<LevelPack | null>   // 未完成的级别返回 null
```

- [ ] **Step 1:** 建立 Vite React-TS 项目，`git init`，把 `/home/user/docs` 复制到项目内。
- [ ] **Step 2: 写失败测试**
```ts
expect(parseFurigana('{学生|がくせい}です')).toEqual([{text:'学生',ruby:'がくせい'},{text:'です'}])
expect(plain('{学生|がくせい}です')).toBe('学生です')
expect(() => parseFurigana('{学生|')).toThrow()
```
- [ ] **Step 3:** `npx vitest run tests/furigana.test.ts` → FAIL。
- [ ] **Step 4:** 实现上述类型与函数。
- [ ] **Step 5:** 测试通过，`npx tsc --noEmit` 无错误，提交。

### Task 2: 内容检查与媒体生成

**Files:** Create `scripts/check_content.py`、`scripts/make_audio.py`、`scripts/make_strokes.py`、`scripts/requirements.txt`；Test `scripts/test_check_content.py`

**Interfaces — Produces:** `check(kana: list, pack: dict, audio_dir: Path) -> list[str]`，空列表表示通过；命令行 `python scripts/check_content.py`，有错退出码 1。音频文件名为 `<id>.mp3`，例句为 `<id>-ex<n>.mp3`。

- [ ] **Step 1: 写失败测试**，每项用一个最小内容包，断言返回的错误含对应编号：
  `test_reading_not_in_jmdict`、`test_duplicate_id`、`test_answer_out_of_range`、`test_duplicate_choices`、`test_missing_audio`、`test_question_target_unknown`、`test_example_uses_unlearned_word`、`test_lesson_not_16_words`、`test_valid_pack_passes`。
- [ ] **Step 2:** 运行 → FAIL。
- [ ] **Step 3:** 实现。未学词用 pyopenjtalk 的 `run_frontend` 分词，与「本课及之前的词 + 语法允许表」比较；例外写进例句的 `gloss` 字段。
- [ ] **Step 4:** `make_audio.py`：Open JTalk 合成后用 ffmpeg 转 64 kbps 单声道 mp3；只重做文字已变的文件；多进程运行。听力对话第二个声音用 `half_tone=-4`。读音以内容里的假名为准，不让工具猜。
- [ ] **Step 5:** `make_strokes.py`：从 KanjiVG 的 `kanji/<5 位十六进制>.svg` 取每一笔的路径，保留授权说明。
- [ ] **Step 6:** 测试通过，提交。

### Task 3: 五十音与 N5 前 5 课内容

**Files:** Create `content/kana.json`、`content/n5.json`、`content/REVIEW.md`、`public/audio/*`、`public/strokes/*`

**Interfaces — Consumes:** Task 1 类型、Task 2 脚本。

- [ ] **Step 1:** 五十音 10 课：1–4 平假名清音，5 平假名浊音与半浊音，6 平假名拗音、促音、长音，7–8 片假名清音，9 片假名浊音与半浊音，10 片假名拗音、促音、长音。
- [ ] **Step 2:** N5 五课，共 80 词、10 汉字、5 到 10 个语法点：
  1 自我介绍（は・です、も）；2 东西是谁的（これ/それ/あれ、の）；3 时间与每天（ます、に）；4 去哪里（へ/で、动词过去与否定）；5 吃喝与喜好（を、が好き）。
  每课 `practice` 5 题、`test` 10 题；第 1、3、5 课配阅读，第 2、4 课配听力。
- [ ] **Step 3:** 生成音频与笔顺；`python scripts/check_content.py` → `0 errors`。
- [ ] **Step 4:** 从头重读每一条：句子是否自然、解释是否正确、错误选项是否真的错、汉字注音是否正确。逐课在 `REVIEW.md` 记下改了什么。
- [ ] **Step 5:** 再次运行检查 → `0 errors`，提交。

### Task 4: 学习逻辑

**Files:** Create `src/core/srs.ts`、`src/core/today.ts`、`src/core/quiz.ts`；Test `tests/srs.test.ts`、`tests/today.test.ts`、`tests/quiz.test.ts`

**Interfaces — Produces:**
```ts
type Card = FsrsCard & { id: string }
function newCard(id: string, now: Date): Card
function review(c: Card, remembered: boolean, now: Date): Card      // true=Good, false=Again
function dueCards(cs: Card[], now: Date): Card[]                    // 最容易忘的在前，最多 60
interface LessonState { lessonId: string; blocksDone: 0|1|2|3|4; bestScore: number|null; passed: boolean }
interface DayLog { date: string; blocks: number; reviews: number }   // date 为当地 YYYY-MM-DD
type Minutes = 10|15|30
interface TodayPlan { reviewIds: string[]; lessonId: string|null; blocks: number; paused: 'backlog'|null }
function planToday(i: { cards: Card[]; lessons: Lesson[]; states: LessonState[]; log: DayLog[]; minutes: Minutes; now: Date }): TodayPlan
function score(qs: Question[], answers: number[]): { ratio: number; wrongTargets: string[]; wrongIds: string[] }
const PASS_LESSON = 0.8, PASS_KANA = 0.9
```
每课分 4 小段，每段 4 词。第 2 段末有第 1 个汉字、第 1 个语法点和 `practice`（即「上」）；第 4 段末有其余汉字和语法点、`passage`、`test`（即「下」）。10/15/30 分钟分别为每天 1/2/4 段。

- [ ] **Step 1: 写失败测试**
```ts
// today
60 张到期 → paused === null;  61 张到期 → paused === 'backlog' && blocks === 0
minutes 10/15/30 → blocks 1/2/4
今天已做 2 段、minutes 15 → blocks === 0
blocksDone 3、minutes 15 → blocks === 1        // 不跨到未解锁的下一课
// quiz
10 题对 8 → 通过;  对 7 → 不通过;  wrongTargets 去重
// srs
忘了的卡 due 早于记得的卡;  90 张到期 → dueCards 返回 60 张
```
- [ ] **Step 2: 写日期测试**：`now` 早于上次复习时，`review` 不抛错且 `due >= now`；`log` 有比今天更晚的日期时，`planToday` 当天不再发新段。
- [ ] **Step 3:** 运行 → FAIL；实现；运行 → PASS；提交。

### Task 5: 存储与备份

**Files:** Create `src/data/db.ts`、`src/data/backup.ts`；Test `tests/db.test.ts`、`tests/backup.test.ts`

**Interfaces — Consumes:** Task 4 类型。**Produces:**
```ts
interface Settings { minutes: Minutes; furigana: 'auto'|'always'|'tap'; kanaPassed: boolean; lastBackupAt: string|null }
interface Session { key: string; index: number; answers: number[]; updatedAt: string }   // 中途退出后继续
interface Report { itemId: string; note: string; at: string }
interface Snapshot { cards: Card[]; lessons: LessonState[]; log: DayLog[]; settings: Settings; sessions: Session[]; reports: Report[] }
function openStore(): Promise<Store>     // Store: snapshot(), save(patch: Partial<Snapshot>), replaceAll(s: Snapshot)
function exportBackup(s: Snapshot, now: Date): string                // {app:'jlpt-app', version:1, exportedAt, data}
function parseBackup(text: string): { ok: true; data: Snapshot; exportedAt: string } | { ok: false; reason: 'corrupt'|'not-ours'|'newer' }
function backupDue(s: Settings, firstUse: Date, now: Date): boolean  // ≥7 天
```
`save` 和 `replaceAll` 各用单一事务，失败时全部回滚。

- [ ] **Step 1: 写失败测试**：导出再导入后完全相同（含 `Date`）；三种坏备份得到对应 `reason`；`replaceAll` 中途失败后旧记录仍在；第 6 天不提醒、第 7 天提醒。
- [ ] **Step 2:** 运行 → FAIL；实现；运行 → PASS；提交。

### Task 6: 界面基础

**Files:** Create `src/ui/tokens.css`、`src/ui/components/{Button,Ja,AudioButton,Choice,Progress,TabBar,Notice,StrokeOrder}.tsx`、`src/ui/App.tsx`；Test `tests/components.test.tsx`

**Interfaces — Produces:** `<Ja text furigana>`、`<AudioButton src>`、`<Choice choices onAnswer(index)>`、`<StrokeOrder id>`；`useStore(): { snapshot, save, error }`。

- [ ] **Step 1:** 样式只从 `tokens.css` 取值：主色靛蓝 `#2F4B8F`，浅底 `#FAFAF7`，正确绿、错误红都配图标和文字；系统字体，日语优先 Hiragino / Noto Sans JP；跟随系统深色模式。
- [ ] **Step 2: 写失败测试**：`Ja` 输出 `<ruby>` 且带 `lang="ja"`；`tap` 模式点一下才显示假名；音频失败时显示「重试」。
- [ ] **Step 3:** 实现四个底部标签：今天、课程、模拟考、我。测试通过，提交。

### Task 7: 学习流程页面

**Files:** Create `src/ui/pages/{Today,Review,KanaLesson,Lesson,Quiz}.tsx`；Test `tests/quiz-page.test.tsx`、`tests/review-page.test.tsx`、`e2e/learn.spec.ts`

**Interfaces — Consumes:** Tasks 4–6。

- [ ] **Step 1: 写失败测试**：连点同一答案两次只记录一次；测验做到第 4 题后重新打开，仍在第 4 题；存储写入失败时显示「记录无法保存」；没通过时只重做错题，重做全对即通过；音频失败的听力题不计错。
- [ ] **Step 2:** 实现：
  - 今天：按设计文档的首页草图；积压时说明「先清复习，明天再学新课」。
  - 复习：先看日语并可听音，点「看答案」，再选「不记得」或「记得」；不记得的本次末尾再出现。
  - 五十音：发音、笔顺、例词，然后「看字选音」「听音选字」；毕业测验 40 题，可直接考。
  - 课程：单词 → 汉字 → 语法 → 阅读或听力 → 测验，按 Task 4 的四小段停顿。学过的项目建立复习卡；答错题的 `targets` 标为「不记得」。
  - 有 `trap` 的词显示「陷阱」标签和说明。
- [ ] **Step 3:** 端到端测试：新用户 → 五十音测验 → N5 第 1 课 → 次日复习（用 Playwright 时钟）→ 第 2 课解锁。
- [ ] **Step 4:** 全部通过，提交。

### Task 8: 课程、模拟考、我

**Files:** Create `src/ui/pages/{Courses,Mock,Me,Sources}.tsx`；Test `tests/me-page.test.tsx`、`e2e/backup.spec.ts`

- [ ] **Step 1: 写失败测试**：导入前显示备份日期和「会覆盖现在的记录」，取消则不变；三种坏备份显示各自说明；改为 30 分钟后今天页变为 4 段。
- [ ] **Step 2:** 实现课程列表（N4–N1 显示「准备中」）、模拟考占位、学习天数、已掌握词数（FSRS 稳定度 ≥ 21 天）、最弱题型、每日分钟、假名显示、导出导入、「这里有问题」记录、来源页。
- [ ] **Step 3:** 端到端：导出 → 清空 → 导入 → 进度相同。通过后提交。

### Task 9: 离线与安装

**Files:** Modify `vite.config.ts`；Create `public/icons/*`、`src/ui/InstallGuide.tsx`、`src/ui/UpdatePrompt.tsx`；Test `e2e/offline.spec.ts`、`tests/update-prompt.test.tsx`

- [ ] **Step 1: 写失败测试**：断网后能打开当前课并播放音频，下一课也已缓存；有新版本时在测验页不提示、回首页才提示，不自动刷新。
- [ ] **Step 2:** 实现 PWA（`registerType: 'prompt'`）；进入一课时缓存本课与下一课音频；调用 `navigator.storage.persist()`；iPhone 与 Android 各有加到主屏幕的图示步骤。
- [ ] **Step 3:** 通过后提交。

### Task 10: 总验收

- [ ] **Step 1:** 同时运行 `npx vitest run`、`npx tsc --noEmit`、`npm run build`、`python scripts/check_content.py`、`npx playwright test --trace off`，全部通过。
- [ ] **Step 2:** 在 360×740 和 390×844、浅色与深色下截图每一页，检查溢出、对比度、触控大小和中日字形，修正问题。
- [ ] **Step 3:** 把关键页面截图给用户看，并询问要发布到哪个网址。得到同意后才发布。
