import cet4 from '../../resources/decks/cet4.json'
import postgraduate from '../../resources/decks/postgraduate.json'
import ielts from '../../resources/decks/ielts.json'
import type { VocabDeck } from './store'
export function downloadedDecks(): VocabDeck[] {
  return [{ id: 'cet4', name: '大学英语四级', words: cet4 }, { id: 'postgraduate', name: '考研英语', words: postgraduate }, { id: 'ielts', name: '雅思 IELTS', words: ielts }].map(book => ({
    id: `download-${book.id}`, name: `${book.name} · ${book.words.length} 词`, kind: 'imported', sourcePath: `resources/decks/${book.id}.json`,
    words: book.words.map((word, i) => ({ ...word, id: `download-${book.id}-${i}`, reviewCount: 0, knownCount: 0, mistakeCount: 0, lastMistakeAt: 0, nextReviewAt: 0, mastery: 'new' }))
  }))
}
