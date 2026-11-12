import { applyReview, rankMistakes, type VocabWord } from './scheduler'
import type { PersistedData } from './store'

export function ensureNotebook(data: PersistedData) {
  let notebook = data.decks.find(deck => deck.id === 'mistakes')
  if (!notebook) {
    notebook = { id: 'mistakes', name: '动态生词本', kind: 'mistakes', words: [] }
    data.decks.push(notebook)
  }
  return notebook
}

export function reviewInDeck(data: PersistedData, id: string, result: string, now = Date.now()): boolean {
  if (result !== 'known' && result !== 'unknown' && result !== 'fuzzy') return false
  const source = data.words.find(word => word.id === id)
  if (!source) return false
  const updated = applyReview(source, result, now)
  const { reviewCount, knownCount, mistakeCount, lastMistakeAt, nextReviewAt, mastery } = updated
  // Share learning records, but preserve edits to the notebook's definitions/examples.
  for (const deck of data.decks) for (const word of deck.words) {
    if (word.id === id) Object.assign(word, { reviewCount, knownCount, mistakeCount, lastMistakeAt, nextReviewAt, mastery })
  }
  Object.assign(source, { reviewCount, knownCount, mistakeCount, lastMistakeAt, nextReviewAt, mastery })
  const notebook = ensureNotebook(data)
  if (result !== 'known' && mistakeCount >= 1 && !notebook.words.some(word => word.id === id)) notebook.words.push({ ...updated })
  return true
}

export function notebookRanking(data: PersistedData): VocabWord[] {
  return rankMistakes(ensureNotebook(data).words)
}
