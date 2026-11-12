const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { reviewInDeck, ensureNotebook, notebookRanking } = require('../.test-build/src/main/notebook.js')
const { selectNextWord } = require('../.test-build/src/main/scheduler.js')
const { Hotkeys } = require('../.test-build/src/main/hotkeys.js')
const { defaultShortcuts, validateShortcuts } = require('../.test-build/src/shared/shortcuts.js')
const { parseWordFile } = require('../.test-build/src/main/importer.js')
function fixture() {
  const words = [{ id: 'a', word: 'alpha', meaning: '原义', reviewCount: 0, knownCount: 0, mistakeCount: 0, lastMistakeAt: 0, nextReviewAt: 0, mastery: 'new' }]
  return { words, decks: [{ id: 'source', words }], settings: { selectedDeck: 'source' } }
}
test('notebook records once, synchronizes reviews in both directions, preserves edited meanings', () => {
  const data = fixture()
  reviewInDeck(data, 'a', 'unknown', 100)
  const book = ensureNotebook(data)
  assert.equal(book.words[0].reviewCount, 1)
  book.words[0].meaning = '我的解释'
  data.words = book.words
  reviewInDeck(data, 'a', 'known', 200)
  assert.equal(data.decks[0].words[0].reviewCount, 2)
  assert.equal(data.decks[0].words[0].mastery, 'known')
  assert.equal(book.words[0].meaning, '我的解释')
  assert.equal(book.words[0].nextReviewAt, 200 + 86400000)
  data.words = data.decks[0].words
  reviewInDeck(data, 'a', 'unknown', 300)
  assert.equal(book.words[0].reviewCount, 3)
  assert.equal(book.words[0].meaning, '我的解释')
})
test('two fuzzy reviews reach inclusion threshold; invalid reviews never mutate', () => {
  const data = fixture()
  reviewInDeck(data, 'a', 'fuzzy', 10)
  assert.equal(ensureNotebook(data).words.length, 0)
  reviewInDeck(data, 'a', 'fuzzy', 20)
  assert.equal(ensureNotebook(data).words.length, 1)
  const before = JSON.stringify(data)
  assert.equal(reviewInDeck(data, 'absent', 'unknown'), false)
  assert.equal(reviewInDeck(data, 'a', 'invalid'), false)
  assert.equal(JSON.stringify(data), before)
})
test('notebook ranking does not reorder selected words; removed mistakes return on new errors', () => {
  const data = fixture()
  reviewInDeck(data, 'a', 'unknown', 1)
  const book = ensureNotebook(data)
  book.words.push({ ...book.words[0], id: 'b', mistakeCount: 3 })
  assert.equal(notebookRanking(data)[0].id, 'b')
  assert.equal(book.words[0].id, 'a')
  book.words = []
  reviewInDeck(data, 'a', 'unknown', 2)
  assert.equal(book.words.length, 1)
})
test('overdue learned words take priority over a large unseen pool', () => {
  const fresh = fixture().words[0]
  const overdue = { ...fresh, id: 'due', reviewCount: 1, nextReviewAt: 100 }
  assert.equal(selectNextWord([...Array(5000).fill(fresh), overdue], undefined, 200).id, 'due')
})
test('shortcut validation canonicalizes aliases and rejects duplicates or missing recovery', () => {
  assert.equal(validateShortcuts({ ...defaultShortcuts, next: 'Shift+ctrl+f8' }).next, 'Control+Shift+F8')
  assert.throws(() => validateShortcuts({ ...defaultShortcuts, next: 'Alt+Ctrl+T' }), /重复/)
  assert.throws(() => validateShortcuts({ ...defaultShortcuts, next: 'Ctrl++' }), /使用/)
  assert.throws(() => validateShortcuts({ ...defaultShortcuts, toggleClickThrough: '' }), /必须/)
})
function hotkeyFixture(block = '') {
  const registered = new Map(), calls = []
  const hotkeys = new Hotkeys({ register: (key, cb) => { if (key === block || registered.has(key)) return false; registered.set(key, cb); return true }, unregister: key => registered.delete(key) }, action => calls.push(action))
  return { hotkeys, registered, calls }
}
test('hotkey update swaps existing bindings, disables optional actions', () => {
  const { hotkeys, registered, calls } = hotkeyFixture()
  assert.deepEqual(hotkeys.start(defaultShortcuts), [])
  hotkeys.replace({ ...defaultShortcuts, next: defaultShortcuts.reveal, reveal: defaultShortcuts.next, known: '' })
  registered.get(defaultShortcuts.next)()
  assert.deepEqual(calls, ['reveal'])
  assert.equal(hotkeys.has('known'), false)
})
test('hotkey conflict rolls back newly acquired keys and preserves working config', () => {
  const { hotkeys, registered, calls } = hotkeyFixture('Control+F10')
  hotkeys.start(defaultShortcuts)
  assert.throws(() => hotkeys.replace({ ...defaultShortcuts, next: 'Control+F9', reveal: 'Control+F10' }), /占用/)
  assert.equal(registered.has('Control+F9'), false)
  registered.get(defaultShortcuts.next)()
  assert.deepEqual(calls, ['next'])
  assert.equal(registered.size, 9)
})
test('startup conflict retains independent working hotkeys', () => {
  const { hotkeys } = hotkeyFixture(defaultShortcuts.toggleClickThrough)
  assert.equal(hotkeys.start(defaultShortcuts).length, 1)
  assert.equal(hotkeys.has('toggleClickThrough'), false)
  assert.equal(hotkeys.has('openDashboard'), true)
})
test('JSON/CSV import validates fields, strips BOM, deduplicates, preserves quoted data', () => {
  assert.equal(parseWordFile('\uFEFF[{"word":"a","meaning":"甲"},{"word":"A","meaning":"乙"}]', 'x.json').length, 1)
  assert.equal(parseWordFile('word,meaning,example\na,甲,"a,b"', 'x.csv')[0].example, 'a,b')
  assert.throws(() => parseWordFile('[null]', 'x.json'), /第 1 条/)
  assert.throws(() => parseWordFile('name,trans\na,b', 'x.csv'), /表头/)
  assert.throws(() => parseWordFile('[]', 'x.json'), /为空/)
})
test('downloaded books match manifest counts and contain nonempty meanings', () => {
  const manifest = JSON.parse(fs.readFileSync('resources/decks/manifest.json', 'utf8'))
  for (const book of manifest) {
    const words = parseWordFile(fs.readFileSync(`resources/decks/${book.id.replace('download-', '')}.json`, 'utf8'), 'book.json')
    assert.equal(words.length, book.importedCount)
    assert.ok(words.length > 2500)
    assert.ok(words.every(word => word.meaning.trim() && word.word.trim()))
  }
})
