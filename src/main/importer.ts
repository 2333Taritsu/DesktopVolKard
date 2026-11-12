import { parseCsv } from './csv'

export type ImportedWord = { word: string; phonetic: string; meaning: string; example: string }
export function parseWordFile(raw: string, filename: string): ImportedWord[] {
  raw = raw.replace(/^\uFEFF/, '')
  let rows: unknown[]
  if (filename.toLowerCase().endsWith('.json')) {
    const parsed = JSON.parse(raw)
    rows = Array.isArray(parsed) ? parsed : parsed?.words
    if (!Array.isArray(rows)) throw new Error('JSON 必须是词条数组或包含 words 数组')
  } else {
    const table = parseCsv(raw).filter(row => row.some(cell => cell.trim()))
    const header = table.shift()?.map(cell => cell.trim().toLowerCase()) ?? []
    if (!header.includes('word') || !header.includes('meaning')) throw new Error('CSV 必须包含 word 和 meaning 表头')
    rows = table.map(row => Object.fromEntries(header.map((name, i) => [name, row[i] ?? ''])))
  }
  const words: ImportedWord[] = []
  const seen = new Set<string>()
  for (const [index, row] of rows.entries()) {
    const item = row as Record<string, unknown> | null
    if (!item || typeof item.word !== 'string' || !item.word.trim() || typeof item.meaning !== 'string' || !item.meaning.trim()) throw new Error(`第 ${index + 1} 条缺少有效 word 或 meaning`)
    const word = item.word.trim(), key = word.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    words.push({ word, meaning: item.meaning.trim(), phonetic: typeof item.phonetic === 'string' ? item.phonetic : '', example: typeof item.example === 'string' ? item.example : '' })
  }
  if (!words.length) throw new Error('词书为空')
  return words
}
