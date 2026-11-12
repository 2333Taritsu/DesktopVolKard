import { app, BrowserWindow, dialog, globalShortcut, ipcMain, Menu, nativeImage, screen, Tray } from 'electron'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import { loadData, normalizeWords, saveData, selectDeck, todayKey, type PersistedData, type Settings, type VocabDeck } from './store'
import { selectNextWord, type VocabWord } from './scheduler'
import { reviewInDeck } from './notebook'
import { Hotkeys } from './hotkeys'
import { parseWordFile } from './importer'

let mainWindow: BrowserWindow | null = null
let dashboardWindow: BrowserWindow | null = null
let tray: Tray | null = null
let data: PersistedData
let isQuitting = false
let positionSaveTimer: ReturnType<typeof setTimeout> | undefined
let shortcutErrors: string[] = []
if (!app.requestSingleInstanceLock()) app.exit(0)
app.on('second-instance', () => { if (data) { setHidden(false); openDashboard() } })
const hotkeys = new Hotkeys(globalShortcut, (action) => {
  if (action === 'toggleVisibility') setHidden(!data.settings.hidden)
  else if (action === 'toggleClickThrough') setClickThrough(!data.settings.clickThrough)
  else if (action === 'togglePause') { data.settings.paused = !data.settings.paused; saveData(data); sendState() }
  else if (action === 'openDashboard') openDashboard()
  else mainWindow?.webContents.send('command', action)
})

function sendState() {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('state', { ...data, shortcutErrors })
  if (dashboardWindow && !dashboardWindow.isDestroyed()) dashboardWindow.webContents.send('state', { ...data, shortcutErrors })
}

function rendererUrl(query = '') { return process.env.ELECTRON_RENDERER_URL ? `${process.env.ELECTRON_RENDERER_URL}${query}` : `${pathToFileURL(join(__dirname, '../renderer/index.html')).href}${query}` }

function openDashboard() {
  if (dashboardWindow && !dashboardWindow.isDestroyed()) { dashboardWindow.show(); dashboardWindow.focus(); sendState(); return }
  dashboardWindow = new BrowserWindow({ width: 760, height: 640, minWidth: 620, minHeight: 520, title: '单词桌面卡片 · 学习仪表盘', show: false, backgroundColor: '#0f1722', webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, nodeIntegration: false } })
  dashboardWindow.loadURL(rendererUrl('?dashboard=1'))
  dashboardWindow.once('ready-to-show', () => { dashboardWindow?.show(); sendState() })
  dashboardWindow.on('closed', () => { dashboardWindow = null })
}

function setClickThrough(value: boolean) {
  if (value && !hotkeys.has('toggleClickThrough')) { openDashboard(); return }
  data.settings.clickThrough = value
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setIgnoreMouseEvents(value, { forward: true })
    // Card remains mouse-interactive without taking keyboard focus from the game.
    mainWindow.setFocusable(false)
  }
  saveData(data); sendState()
}

function setHidden(value: boolean) {
  data.settings.hidden = value
  if (mainWindow) value ? mainWindow.hide() : mainWindow.showInactive()
  saveData(data); sendState()
}

function createWindow() {
  data = loadData()
  shortcutErrors = hotkeys.start(data.settings.shortcuts)
  if (!hotkeys.has('toggleClickThrough')) data.settings.clickThrough = false
  mainWindow = new BrowserWindow({
    width: 390, height: 300, minWidth: 320, minHeight: 240, frame: false, transparent: true,
    resizable: true, alwaysOnTop: true, skipTaskbar: true, show: false, focusable: false,
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, nodeIntegration: false }
  })
  mainWindow.setAlwaysOnTop(true, 'floating')
  if (data.settings.position.x || data.settings.position.y) mainWindow.setPosition(data.settings.position.x, data.settings.position.y)
  else {
    const area = screen.getPrimaryDisplay().workArea
    mainWindow.setPosition(area.x + area.width - 410, area.y + 28)
  }
  mainWindow.setOpacity(Math.max(0.35, Math.min(1, data.settings.opacity)))
  mainWindow.on('move', () => {
    if (!mainWindow) return
    const [x, y] = mainWindow.getPosition()
    data.settings.position = { x, y }
    if (positionSaveTimer) clearTimeout(positionSaveTimer)
    positionSaveTimer = setTimeout(() => { saveData(data); positionSaveTimer = undefined }, 250)
  })
  mainWindow.on('close', (event) => {
    if (!isQuitting) { event.preventDefault(); mainWindow?.hide(); data.settings.hidden = true; saveData(data) }
  })
  mainWindow.on('closed', () => { mainWindow = null })
  mainWindow.loadURL(rendererUrl())
  mainWindow.webContents.on('did-finish-load', () => {
    setClickThrough(data.settings.clickThrough)
    if (data.settings.hidden) mainWindow?.hide(); else mainWindow?.showInactive()
    sendState()
  })
}

function createTray() {
  const pixels = Buffer.alloc(24 * 24 * 4)
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const offset = (y * 24 + x) * 4
    const ink = y >= 5 && y <= 18 && (x === Math.round(6 + (y - 5) / 2) || x === Math.round(18 - (y - 5) / 2))
    pixels.set(ink ? [255, 255, 255, 255] : [165, 130, 46, 255], offset)
  }
  tray = new Tray(nativeImage.createFromBitmap(pixels, { width: 24, height: 24 }))
  tray.setToolTip('单词桌面卡片')
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: '显示卡片', click: () => setHidden(false) },
    { label: '隐藏卡片', click: () => setHidden(true) },
    { label: '暂停 / 继续', click: () => { data.settings.paused = !data.settings.paused; saveData(data); sendState() } },
    { type: 'separator' },
    { label: '学习仪表盘', click: openDashboard },
    { label: '恢复交互并显示卡片', click: () => { setClickThrough(false); setHidden(false) } },
    { label: '切换点击穿透', click: () => setClickThrough(!data.settings.clickThrough) },
    { label: '设置', click: openDashboard },
    { label: '退出', click: () => { isQuitting = true; app.quit() } }
  ]))
  tray.on('click', () => setHidden(data.settings.hidden === false))
}

function parseImport(file: string) { return normalizeWords(parseWordFile(readFileSync(file, 'utf8'), file), 'imported') }

app.whenReady().then(() => {
  ipcMain.handle('get-state', () => ({ ...data, shortcutErrors }))
  ipcMain.handle('update-settings', (_event, patch: Partial<Settings>) => {
    if (patch.shortcuts) {
      try { data.settings.shortcuts = hotkeys.replace(patch.shortcuts); shortcutErrors = []; saveData(data); sendState(); return { state: data } }
      catch (error) { return { shortcutError: (error as Error).message, state: data } }
    }
    if (patch.dailyGoal !== undefined) patch.dailyGoal = Math.max(1, Math.min(10000, Math.round(Number(patch.dailyGoal) || 20)))
    if (patch.displayInterval !== undefined) patch.displayInterval = Math.max(0, Math.min(3600, Number(patch.displayInterval) || 0))
    if (patch.clickThrough !== undefined) { setClickThrough(patch.clickThrough); delete patch.clickThrough }
    data.settings = { ...data.settings, ...patch }
    if (mainWindow && (patch.opacity !== undefined)) mainWindow.setOpacity(Math.max(0.35, Math.min(1, patch.opacity)))
    if (patch.hidden !== undefined) setHidden(patch.hidden)
    if (patch.position && mainWindow) mainWindow.setPosition(Math.round(patch.position.x), Math.round(patch.position.y))
    saveData(data); sendState(); return data
  })
  ipcMain.handle('review', (_event, id: string, result: 'known' | 'fuzzy' | 'unknown') => {
    if (!reviewInDeck(data, id, result)) return data
    const date = todayKey()
    data.dailyStats = data.dailyStats?.date === date ? data.dailyStats : { date, reviewed: 0 }
    data.dailyStats.reviewed += 1
    saveData(data); sendState(); return data
  })
  ipcMain.handle('next-word', (_event, currentId?: string) => selectNextWord(data.words, currentId)?.id ?? currentId)
  ipcMain.handle('toggle-hidden', () => { setHidden(!data.settings.hidden); return data })
  ipcMain.handle('toggle-pause', () => { data.settings.paused = !data.settings.paused; saveData(data); sendState(); return data })
  ipcMain.handle('toggle-through', () => { setClickThrough(!data.settings.clickThrough); return data })
  ipcMain.handle('open-dashboard', () => { openDashboard(); return true })
  ipcMain.handle('close-dashboard', () => { dashboardWindow?.hide(); return true })
  ipcMain.handle('select-deck', (_event, deckId: string) => {
    selectDeck(data, deckId); saveData(data); sendState(); return data
  })
  ipcMain.handle('edit-word', (_event, deckId: string, wordId: string, patch: Partial<VocabWord>) => {
    const deck = data.decks.find((item) => item.id === deckId)
    const word = deck?.words.find((item) => item.id === wordId)
    if (!deck || !word || deck.kind === 'builtin') return data
    Object.assign(word, { word: patch.word?.trim() || word.word, phonetic: patch.phonetic ?? word.phonetic, meaning: patch.meaning ?? word.meaning, example: patch.example ?? word.example })
    if (data.settings.selectedDeck === deckId) data.words = deck.words
    saveData(data); sendState(); return data
  })
  ipcMain.handle('remove-word', (_event, deckId: string, wordId: string) => {
    const deck = data.decks.find((item) => item.id === deckId)
    if (!deck || deck.kind === 'builtin') return data
    deck.words = deck.words.filter((word) => word.id !== wordId)
    if (data.settings.selectedDeck === deckId) data.words = deck.words
    saveData(data); sendState(); return data
  })
  ipcMain.handle('import-words', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: '词库', extensions: ['json', 'csv'] }] })
    if (result.canceled || !result.filePaths[0]) return data
    try {
      const imported = parseImport(result.filePaths[0])
      if (imported.length) {
        const sourceName = result.filePaths[0].split(/[\\/]/).pop() ?? '导入词库'
        const baseId = `imported-${Date.now()}`
        const deck: VocabDeck = { id: baseId, name: sourceName.replace(/\.(json|csv)$/i, ''), kind: 'imported', sourcePath: result.filePaths[0], words: imported.map((word, index) => ({ ...word, id: `${baseId}-${index}-${word.word.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` })) }
        data.decks.push(deck); selectDeck(data, deck.id); saveData(data); sendState()
      }
    }
    catch (error) { dialog.showErrorBox('导入失败', error instanceof Error ? error.message : '文件格式无法读取') }
    return data
  })
  ipcMain.handle('quit', () => { isQuitting = true; app.quit() })
  createWindow(); createTray(); if (shortcutErrors.length || process.argv.includes('--dashboard')) openDashboard()
})

app.on('before-quit', () => { isQuitting = true })
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
app.on('will-quit', () => {
  if (positionSaveTimer) { clearTimeout(positionSaveTimer); saveData(data); positionSaveTimer = undefined }
  globalShortcut.unregisterAll()
})

