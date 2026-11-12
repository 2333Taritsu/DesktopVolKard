export type Mastery = 'new' | 'unknown' | 'fuzzy' | 'known'

export interface VocabWord {
  id: string
  word: string
  phonetic: string
  meaning: string
  example: string
  reviewCount: number
  knownCount: number
  mistakeCount: number
  lastMistakeAt: number
  nextReviewAt: number
  mastery: Mastery
}

export interface ReviewRecord {
  reviewCount: number
  nextReviewAt: number
  mastery: Mastery
}

const KNOWN_DELAYS = [24 * 60 * 60 * 1000, 3 * 24 * 60 * 60 * 1000, 7 * 24 * 60 * 60 * 1000, 14 * 24 * 60 * 60 * 1000]

export function applyReview(word: VocabWord, result: 'known' | 'fuzzy' | 'unknown', now = Date.now()): VocabWord {
  const reviewCount = word.reviewCount + 1
  const knownCount = word.knownCount + (result === 'known' ? 1 : 0)
  const mistakeCount = word.mistakeCount + (result === 'unknown' ? 1 : result === 'fuzzy' ? 0.5 : 0)
  const nextReviewAt = result === 'unknown'
    ? now + 60 * 1000
    : result === 'fuzzy'
      ? now + 10 * 60 * 1000
      : now + KNOWN_DELAYS[Math.min(Math.max(knownCount - 1, 0), KNOWN_DELAYS.length - 1)]
  return { ...word, reviewCount, knownCount, mistakeCount, lastMistakeAt: result === 'known' ? word.lastMistakeAt : now, nextReviewAt, mastery: result }
}

export function rankMistakes(words: VocabWord[]): VocabWord[] {
  return [...words].sort((a, b) => b.mistakeCount - a.mistakeCount || b.lastMistakeAt - a.lastMistakeAt || a.word.localeCompare(b.word))
}

export function selectNextWord(words: VocabWord[], currentId?: string, now = Date.now()): VocabWord | undefined {
  if (!words.length) return undefined
  const eligible = words.filter((w) => w.id !== currentId)
  const pool = eligible.length ? eligible : words
  const due = pool.filter((w) => w.nextReviewAt <= now)
  if (!due.length) return pool[Math.floor(Math.random() * pool.length)]
  return [...due].sort((a, b) => {
    // Previously studied overdue words must not be starved by thousands of unseen words.
    if (!!a.reviewCount !== !!b.reviewCount) return a.reviewCount ? -1 : 1
    if (a.nextReviewAt !== b.nextReviewAt) return a.nextReviewAt - b.nextReviewAt
    return a.reviewCount - b.reviewCount
  })[0]
}

export function makeId(word: string, index = 0): string {
  return `${word.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'word'}-${index}`
}
