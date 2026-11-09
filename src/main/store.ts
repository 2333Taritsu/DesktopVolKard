import { app } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { VocabWord } from './scheduler'

export interface Settings {
  opacity: number
  fontSize: number
  displayInterval: number
  dailyGoal: number
  position: { x: number; y: number }
  selectedDeck: string
  paused: boolean
  clickThrough: boolean
  hidden: boolean
}

export interface PersistedData {
  settings: Settings
  words: VocabWord[]
}

export const DEFAULT_WORDS: Omit<VocabWord, 'id' | 'reviewCount' | 'nextReviewAt' | 'mastery'>[] = [
  ['abandon', '/əˈbændən/', '放弃；抛弃', 'He abandoned the plan.'],
  ['adapt', '/əˈdæpt/', '适应；改编', 'Animals adapt to their environment.'],
  ['brief', '/briːf/', '简短的；短暂的', 'The meeting was brief.'],
  ['clarify', '/ˈklærəfaɪ/', '澄清；阐明', 'Could you clarify your question?'],
  ['durable', '/ˈdjʊərəbl/', '耐用的', 'This material is durable.'],
  ['efficient', '/ɪˈfɪʃnt/', '高效的', 'The new process is more efficient.'],
  ['frequent', '/ˈfriːkwənt/', '频繁的', 'He is a frequent visitor.'],
  ['genuine', '/ˈdʒenjuɪn/', '真正的；真诚的', 'She gave a genuine smile.'],
  ['hesitate', '/ˈhezɪteɪt/', '犹豫', 'Do not hesitate to ask for help.'],
  ['maintain', '/meɪnˈteɪn/', '维持；保养', 'Exercise helps maintain health.']
].map(([word, phonetic, meaning, example]) => ({ word, phonetic, meaning, example }))

export const defaultSettings: Settings = {
  opacity: 0.92, fontSize: 38, displayInterval: 90, dailyGoal: 20,
  position: { x: 0, y: 0 }, selectedDeck: '内置示例词库', paused: false, clickThrough: false, hidden: false
}

function dataPath() { return join(app.getPath('userData'), 'data.json') }

function createWords(items: Array<Partial<VocabWord> & { word: string }>): VocabWord[] {
  return items.map((item, index) => ({
    id: item.id ?? `${item.word.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${index}`,
    word: item.word,
    phonetic: item.phonetic ?? '', meaning: item.meaning ?? '', example: item.example ?? '',
    reviewCount: item.reviewCount ?? 0, nextReviewAt: item.nextReviewAt ?? 0, mastery: item.mastery ?? 'new'
  }))
}

export function loadData(): PersistedData {
  try {
    const file = dataPath()
    if (existsSync(file)) {
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as Partial<PersistedData>
      return { settings: { ...defaultSettings, ...(parsed.settings ?? {}) }, words: createWords(parsed.words ?? []) }
    }
  } catch { /* recover with defaults */ }
  const words = createWords(DEFAULT_WORDS)
  const data = { settings: { ...defaultSettings }, words }
  saveData(data)
  return data
}

export function saveData(data: PersistedData) {
  writeFileSync(dataPath(), JSON.stringify(data, null, 2), 'utf8')
}
