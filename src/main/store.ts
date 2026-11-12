import { app } from 'electron'
import { existsSync, readFileSync, writeFileSync, renameSync, copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Mastery, VocabWord } from './scheduler'
import { createBuiltinDecks } from './decks'
import { defaultShortcuts, type Shortcuts } from '../shared/shortcuts'
import { ensureNotebook } from './notebook'
import { downloadedDecks } from './downloaded'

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
  shortcuts: Shortcuts
}

export interface VocabDeck {
  id: string
  name: string
  kind: 'builtin' | 'imported' | 'mistakes'
  sourcePath?: string
  words: VocabWord[]
}

export interface PersistedData {
  settings: Settings
  decks: VocabDeck[]
  words: VocabWord[]
  dailyStats: { date: string; reviewed: number }
}

export const defaultSettings: Settings = {
  opacity: 0.92, fontSize: 38, displayInterval: 90, dailyGoal: 20,
  position: { x: 0, y: 0 }, selectedDeck: 'core', paused: false, clickThrough: false, hidden: false,
  shortcuts: { ...defaultShortcuts }
}

export function todayKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function defaultDailyStats() { return { date: todayKey(), reviewed: 0 } }

function dataPath() { return join(app.getPath('userData'), 'data.json') }

function normalizeWord(item: Partial<VocabWord> & { word: string }, id: string): VocabWord {
  return {
    id, word: item.word.trim(), phonetic: item.phonetic ?? '', meaning: item.meaning ?? '', example: item.example ?? '',
    reviewCount: item.reviewCount ?? 0, knownCount: item.knownCount ?? 0, mistakeCount: item.mistakeCount ?? 0, lastMistakeAt: item.lastMistakeAt ?? 0, nextReviewAt: item.nextReviewAt ?? 0,
    mastery: item.mastery ?? ('new' as Mastery)
  }
}

export function normalizeWords(items: Array<Partial<VocabWord> & { word: string }>, prefix: string): VocabWord[] {
  return items.filter((item) => item.word?.trim()).map((item, index) => normalizeWord(item, item.id ?? `${prefix}-${index}-${item.word.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`))
}

function normalizeDeck(deck: Partial<VocabDeck>, index: number): VocabDeck {
  const id = deck.id ?? `imported-${index}`
  return { id, name: deck.name ?? id, kind: deck.kind ?? 'imported', sourcePath: deck.sourcePath, words: normalizeWords(deck.words ?? [], id) }
}

export function migrate(parsed: Partial<PersistedData>): PersistedData {
  const builtin = [...createBuiltinDecks(), { id: 'mistakes', name: '动态生词本', kind: 'mistakes' as const, words: [] }]
  if (Array.isArray(parsed.decks) && parsed.decks.length) {
    const decks = parsed.decks.map(normalizeDeck)
    const selectedDeck = parsed.settings?.selectedDeck ?? decks[0].id
    if (!decks.some((deck) => deck.id === 'mistakes')) decks.push({ id: 'mistakes', name: '动态生词本', kind: 'mistakes', words: [] })
    return { settings: { ...defaultSettings, ...(parsed.settings ?? {}), shortcuts: { ...defaultSettings.shortcuts, ...(parsed.settings?.shortcuts ?? {}) }, selectedDeck }, decks, words: decks.find((deck) => deck.id === selectedDeck)?.words ?? decks[0].words, dailyStats: parsed.dailyStats ?? defaultDailyStats() }
  }
  const legacyWords = normalizeWords(parsed.words ?? [], 'legacy')
  if (legacyWords.length) builtin[0].words = legacyWords
  const selectedDeck = parsed.settings?.selectedDeck && builtin.some((deck) => deck.name === parsed.settings?.selectedDeck)
    ? builtin.find((deck) => deck.name === parsed.settings?.selectedDeck)?.id ?? 'core'
    : 'core'
  return { settings: { ...defaultSettings, ...(parsed.settings ?? {}), shortcuts: { ...defaultShortcuts, ...parsed.settings?.shortcuts }, selectedDeck }, decks: builtin, words: builtin.find((deck) => deck.id === selectedDeck)?.words ?? builtin[0].words, dailyStats: parsed.dailyStats ?? defaultDailyStats() }
}

export function loadData(): PersistedData {
  const file = dataPath()
  let parsed: Partial<PersistedData> = {}
  if (existsSync(file)) {
    copyFileSync(file, `${file}.backup`)
    try { parsed = JSON.parse(readFileSync(file, 'utf8')) }
    catch { copyFileSync(file, `${file}.corrupt-${Date.now()}`) }
  }
  const data = migrate(parsed)
  ensureNotebook(data)
  for (const deck of downloadedDecks()) if (!data.decks.some(item => item.id === deck.id)) data.decks.push(deck)
  if (!existsSync(file)) selectDeck(data, 'download-cet4')
  saveData(data)
  return data
}

export function saveData(data: PersistedData) {
  mkdirSync(app.getPath('userData'), { recursive: true })
  const file = dataPath()
  // words is an in-memory alias of the selected deck; do not duplicate it on disk.
  const { words, ...persisted } = data
  writeFileSync(`${file}.tmp`, JSON.stringify(persisted), 'utf8')
  renameSync(`${file}.tmp`, file)
}

export function selectedDeck(data: PersistedData): VocabDeck {
  return data.decks.find((deck) => deck.id === data.settings.selectedDeck) ?? data.decks[0]
}

export function selectDeck(data: PersistedData, deckId: string): PersistedData {
  const deck = data.decks.find((item) => item.id === deckId)
  if (!deck) return data
  data.settings.selectedDeck = deck.id
  data.words = deck.words
  return data
}
