import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('vocabApi', {
  getState: () => ipcRenderer.invoke('get-state'),
  updateSettings: (patch: unknown) => ipcRenderer.invoke('update-settings', patch),
  review: (id: string, result: string) => ipcRenderer.invoke('review', id, result),
  nextWord: (currentId?: string) => ipcRenderer.invoke('next-word', currentId),
  toggleHidden: () => ipcRenderer.invoke('toggle-hidden'),
  togglePause: () => ipcRenderer.invoke('toggle-pause'),
  toggleThrough: () => ipcRenderer.invoke('toggle-through'),
  openDashboard: () => ipcRenderer.invoke('open-dashboard'),
  closeDashboard: () => ipcRenderer.invoke('close-dashboard'),
  selectDeck: (deckId: string) => ipcRenderer.invoke('select-deck', deckId),
  editWord: (deckId: string, wordId: string, patch: unknown) => ipcRenderer.invoke('edit-word', deckId, wordId, patch),
  removeWord: (deckId: string, wordId: string) => ipcRenderer.invoke('remove-word', deckId, wordId),
  importWords: () => ipcRenderer.invoke('import-words'),
  quit: () => ipcRenderer.invoke('quit'),
  onState: (callback: (state: unknown) => void) => { const listener = (_event: unknown, state: unknown) => callback(state); ipcRenderer.on('state', listener); return () => ipcRenderer.removeListener('state', listener) },
  onCommand: (callback: (command: string) => void) => { const listener = (_event: unknown, command: string) => callback(command); ipcRenderer.on('command', listener); return () => ipcRenderer.removeListener('command', listener) }
})
