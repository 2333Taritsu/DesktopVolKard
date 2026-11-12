// Offline conversion. Original upstream JSON and license are kept in resources/sources.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const books = [
  ['CET4_T', 'cet4', '大学英语四级', 2607],
  ['KaoYan_3_T', 'postgraduate', '考研英语', 3728],
  ['IELTS_3_T', 'ielts', '雅思 IELTS', 3575]
]
const manifest = []
for (const [file, id, name, expected] of books) {
  const raw = readFileSync(`resources/sources/${file}.json`)
  const source = JSON.parse(raw)
  if (source.length !== expected) throw new Error(`${file}: expected ${expected}, received ${source.length}`)
  const seen = new Set()
  const words = source.map(item => {
    if (typeof item.name !== 'string' || !Array.isArray(item.trans) || !item.trans.length) throw new Error(`Invalid entry: ${file}`)
    const word = item.name.trim(), phone = item.ukphone || item.usphone || ''
    return { word, phonetic: phone ? `/${phone}/` : '', meaning: item.trans.join('；'), example: '' }
  }).filter(item => { const key = item.word.toLowerCase(); if (seen.has(key)) return false; seen.add(key); return true })
  writeFileSync(`resources/decks/${id}.json`, JSON.stringify(words, null, 2) + '\n')
  manifest.push({ id: `download-${id}`, name, upstreamCount: source.length, importedCount: words.length, source: `https://raw.githubusercontent.com/RealKai42/qwerty-learner/master/public/dicts/${file}.json`, sha256: createHash('sha256').update(raw).digest('hex'), downloadedOn: '2026-11-11' })
}
writeFileSync('resources/decks/manifest.json', JSON.stringify(manifest, null, 2) + '\n')
console.log(manifest.map(book => `${book.name}: ${book.importedCount}`).join('\n'))
