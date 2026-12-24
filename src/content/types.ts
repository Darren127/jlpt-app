export type LevelId = 'n5' | 'n4' | 'n3' | 'n2' | 'n1'

/** 日语文本。`{学生|がくせい}` 是注音，`_先生_` 是题目里划线的部分。 */
export type JaText = string

/** 还没学过的词的临时注释：写法 → 中文 */
export type Gloss = Record<string, string>

export interface Example { ja: JaText; zh: string; audio: string; gloss?: Gloss; /** 切成小块，给「排成句子」用 */ parts?: JaText[] }

/** special：促音、长音符号，单独没有发音，不出单字题 */
export interface Kana {
  id: string; char: string; romaji: string; special?: true; script: 'hira' | 'kata'; lesson: number
  audio: string; example: Example
}

export interface Word {
  id: string; surface: string; reading: string; meaning: string
  masu?: string; trap?: string; audio: string; example: Example
}

export interface Kanji { id: string; char: string; on: string[]; kun: string[]; meaning: string; wordIds: string[] }

export interface Grammar { id: string; title: string; form: string; explain: string; examples: Example[]; mistake: string }

export type Section = 'vocab' | 'grammar' | 'reading' | 'listening'

export interface Question {
  id: string; section: Section; type: string; prompt: JaText
  /** 听力题的原文，作答后才显示 */
  script?: JaText
  audio?: string
  choices: JaText[]; answer: number; explain: string; targets: string[]; gloss?: Gloss
}

export interface Passage {
  kind: 'reading' | 'listening'; text: JaText; zh: string; audio?: string; gloss?: Gloss; questions: Question[]
}

export interface Lesson {
  id: string; no: number; title: string
  wordIds: string[]; kanjiIds: string[]; grammarIds: string[]
  passage: Passage; practice: Question[]; test: Question[]
}

export interface LevelPack {
  level: LevelId; version: number
  words: Word[]; kanji: Kanji[]; grammar: Grammar[]; lessons: Lesson[]
}
