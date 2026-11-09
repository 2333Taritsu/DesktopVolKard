const test = require('node:test')
const assert = require('node:assert/strict')
const { applyReview, selectNextWord } = require('../.test-build/scheduler.js')

const sample = (id, nextReviewAt = 0, reviewCount = 0) => ({
  id, word: id, phonetic: '', meaning: '', example: '', nextReviewAt, reviewCount, mastery: 'new'
})

test('unknown and fuzzy reviews schedule one and ten minutes later', () => {
  const now = 1_000_000
  assert.equal(applyReview(sample('a'), 'unknown', now).nextReviewAt, now + 60_000)
  assert.equal(applyReview(sample('a'), 'fuzzy', now).nextReviewAt, now + 600_000)
})

test('known reviews progress through 1, 3, 7, and 14 days, then cap', () => {
  const now = 1_000_000
  const delays = [1, 3, 7, 14, 14].map((_, i) => {
    const word = applyReview(sample('a', 0, i), 'known', now)
    return (word.nextReviewAt - now) / 86_400_000
  })
  assert.deepEqual(delays, [1, 3, 7, 14, 14])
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
