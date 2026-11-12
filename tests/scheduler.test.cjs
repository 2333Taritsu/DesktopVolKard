const test = require('node:test')
const assert = require('node:assert/strict')
const { applyReview, rankMistakes, selectNextWord } = require('../.test-build/src/main/scheduler.js')
const { parseCsv } = require('../.test-build/src/main/csv.js')
const { createBuiltinDecks } = require('../.test-build/src/main/decks.js')

const sample = (id, nextReviewAt = 0, reviewCount = 0) => ({
  id, word: id, phonetic: '', meaning: '', example: '', nextReviewAt, reviewCount, knownCount: 0, mistakeCount: 0, lastMistakeAt: 0, mastery: 'new'
})

test('unknown and fuzzy reviews schedule one and ten minutes later', () => {
  const now = 1_000_000
  assert.equal(applyReview(sample('a'), 'unknown', now).nextReviewAt, now + 60_000)
  assert.equal(applyReview(sample('a'), 'fuzzy', now).nextReviewAt, now + 600_000)
})

test('known reviews progress through 1, 3, 7, and 14 days, then cap', () => {
  const now = 1_000_000
  const delays = [1, 3, 7, 14, 14].map((_, i) => {
    const word = applyReview({ ...sample('a', 0, i), knownCount: i }, 'known', now)
    return (word.nextReviewAt - now) / 86_400_000
  })
  assert.deepEqual(delays, [1, 3, 7, 14, 14])
})

test('unknown and fuzzy reviews do not advance the known interval sequence', () => {
  const now = 1_000_000
  const first = applyReview(sample('a'), 'unknown', now)
  const second = applyReview(first, 'known', now)
  assert.equal((second.nextReviewAt - now) / 86_400_000, 1)
})

test('mistakes receive a weighted count and rank above less frequently forgotten words', () => {
  const now = 1_000_000
  const unknown = applyReview(sample('often'), 'unknown', now)
  const fuzzy = applyReview(sample('sometimes'), 'fuzzy', now + 100)
  assert.equal(unknown.mistakeCount, 1)
  assert.equal(fuzzy.mistakeCount, 0.5)
  assert.deepEqual(rankMistakes([fuzzy, unknown]).map((word) => word.id), ['often', 'sometimes'])
})

test('due words take priority and current word is skipped when alternatives exist', () => {
  const words = [sample('current', 0), sample('future', 2_000), sample('due', 0)]
  assert.equal(selectNextWord(words, 'current', 1_000).id, 'due')
})

test('when no words are due, selection is random among eligible words', () => {
  const words = [sample('current', 5_000), sample('a', 6_000), sample('b', 7_000)]
  const originalRandom = Math.random
  Math.random = () => 0.99
  try { assert.equal(selectNextWord(words, 'current', 1_000).id, 'b') }
  finally { Math.random = originalRandom }
})

test('CSV parser preserves commas, escaped quotes, and quoted newlines', () => {
  assert.deepEqual(parseCsv('word,meaning,example\r\nbrief,"简短；短暂","He said ""go, now"".\nThen left."'), [
    ['word', 'meaning', 'example'],
    ['brief', '简短；短暂', 'He said "go, now".\nThen left.']
  ])
})

test('built-in deck catalog contains the starter, postgraduate, IELTS, and CET4 books', () => {
  const decks = createBuiltinDecks()
  assert.deepEqual(decks.map((deck) => deck.id), ['core', 'postgraduate', 'ielts', 'cet4'])
  assert.ok(decks.every((deck) => deck.words.length >= 10))
})
