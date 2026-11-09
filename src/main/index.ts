import { app, BrowserWindow, dialog, globalShortcut, ipcMain, Menu, nativeImage, screen, Tray } from 'electron'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { loadData, saveData, type PersistedData, type Settings } from './store'
import { applyReview, makeId, selectNextWord, type VocabWord } from './scheduler'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let data: PersistedData
let isQuitting = false

function sendState() {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('state', data)
}

function setClickThrough(value: boolean) {
  data.settings.clickThrough = value
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setIgnoreMouseEvents(value, { forward: true })
    mainWindow.setFocusable(!value)
  }
  saveData(data); sendState()
}

function setHidden(value: boolean) {
  data.settings.hidden = value
  if (mainWindow) value ? mainWindow.hide() : mainWindow.showInactive()
  saveData(data); sendState()
}

function registerShortcuts() {
  globalShortcut.unregisterAll()
  globalShortcut.register('Control+Alt+N', () => mainWindow?.webContents.send('command', 'next'))
  globalShortcut.register('Control+Alt+H', () => setHidden(!(data.settings.hidden)))
  globalShortcut.register('Control+Alt+T', () => setClickThrough(!data.settings.clickThrough))
  globalShortcut.register('Control+Alt+P', () => {
    data.settings.paused = !data.settings.paused; saveData(data); sendState()
  })
}

function createWindow() {
  data = loadData()
  mainWindow = new BrowserWindow({
    width: 390, height: 300, minWidth: 320, minHeight: 240, frame: false, transparent: true,
    resizable: true, alwaysOnTop: true, skipTaskbar: false, show: false,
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
    const [x, y] = mainWindow.getPosition(); data.settings.position = { x, y }; saveData(data)
  })
  mainWindow.on('close', (event) => {
    if (!isQuitting) { event.preventDefault(); mainWindow?.hide(); data.settings.hidden = true; saveData(data) }
  })
  mainWindow.on('closed', () => { mainWindow = null })
  mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL ?? join(__dirname, '../renderer/index.html'))
  mainWindow.webContents.on('did-finish-load', () => {
    setClickThrough(data.settings.clickThrough)
    if (data.settings.hidden) mainWindow?.hide(); else mainWindow?.showInactive()
    sendState()
  })
}

function createTray() {
  tray = new Tray(nativeImage.createEmpty())
  tray.setToolTip('单词桌面卡片')
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: '显示卡片', click: () => setHidden(false) },
    { label: '隐藏卡片', click: () => setHidden(true) },
    { label: '暂停 / 继续', click: () => { data.settings.paused = !data.settings.paused; saveData(data); sendState() } },
    { type: 'separator' },
    { label: '设置', click: () => { mainWindow?.showInactive(); mainWindow?.webContents.send('command', 'settings') } },
    { label: '退出', click: () => { isQuitting = true; app.quit() } }
  ]))
  tray.on('click', () => setHidden(data.settings.hidden === false))
}

function parseImport(file: string): VocabWord[] {
  const raw = readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
  if (file.toLowerCase().endsWith('.json')) {
    const parsed = JSON.parse(raw) as Array<Partial<VocabWord> & { word: string }>
    return parsed.filter((x) => x.word).map((x, i) => ({ id: makeId(x.word, i), word: x.word, phonetic: x.phonetic ?? '', meaning: x.meaning ?? '', example: x.example ?? '', reviewCount: 0, nextReviewAt: 0, mastery: 'new' }))
  }
  const lines = raw.split(/\r?\n/).filter(Boolean)
  const headers = lines.shift()?.split(',').map((x) => x.trim().toLowerCase()) ?? []
  return lines.map((line, i) => {
    const values = line.split(',').map((x) => x.trim().replace(/^"|"$/g, ''))
    const get = (name: string) => values[headers.indexOf(name)] ?? ''
    return { id: makeId(get('word'), i), word: get('word'), phonetic: get('phonetic'), meaning: get('meaning'), example: get('example'), reviewCount: 0, nextReviewAt: 0, mastery: 'new' as const }
  }).filter((x) => x.word)
}

app.whenReady().then(() => {
  ipcMain.handle('get-state', () => data)
  ipcMain.handle('update-settings', (_event, patch: Partial<Settings>) => {
    data.settings = { ...data.settings, ...patch }
    if (mainWindow && (patch.opacity !== undefined)) mainWindow.setOpacity(Math.max(0.35, Math.min(1, patch.opacity)))
    if (patch.clickThrough !== undefined) setClickThrough(patch.clickThrough)
    saveData(data); sendState(); return data
  })
  ipcMain.handle('review', (_event, id: string, result: 'known' | 'fuzzy' | 'unknown') => {
    const index = data.words.findIndex((word) => word.id === id)
    if (index >= 0) data.words[index] = applyReview(data.words[index], result)
    saveData(data); return data
  })
  ipcMain.handle('next-word', (_event, currentId?: string) => selectNextWord(data.words, currentId)?.id ?? currentId)
  ipcMain.handle('toggle-hidden', () => { setHidden(!data.settings.hidden); return data })
  ipcMain.handle('toggle-pause', () => { data.settings.paused = !data.settings.paused; saveData(data); sendState(); return data })
  ipcMain.handle('toggle-through', () => { setClickThrough(!data.settings.clickThrough); return data })
  ipcMain.handle('import-words', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: '词库', extensions: ['json', 'csv'] }] })
    if (result.canceled || !result.filePaths[0]) return data
    try { const imported = parseImport(result.filePaths[0]); if (imported.length) { data.words = imported; data.settings.selectedDeck = result.filePaths[0].split(/[\\/]/).pop() ?? '导入词库'; saveData(data); sendState() } }
    catch (error) { dialog.showErrorBox('导入失败', error instanceof Error ? error.message : '文件格式无法读取') }
    return data
  })
  ipcMain.handle('quit', () => { isQuitting = true; app.quit() })
  createWindow(); createTray(); registerShortcuts()
})

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
app.on('will-quit', () => globalShortcut.unregisterAll())

