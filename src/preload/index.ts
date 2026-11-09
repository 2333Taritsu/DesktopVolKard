import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('vocabApi', {
  getState: () => ipcRenderer.invoke('get-state'),
  updateSettings: (patch: unknown) => ipcRenderer.invoke('update-settings', patch),
  review: (id: string, result: string) => ipcRenderer.invoke('review', id, result),
  nextWord: (currentId?: string) => ipcRenderer.invoke('next-word', currentId),
  toggleHidden: () => ipcRenderer.invoke('toggle-hidden'),
  togglePause: () => ipcRenderer.invoke('toggle-pause'),
  toggleThrough: () => ipcRenderer.invoke('toggle-through'),
  importWords: () => ipcRenderer.invoke('import-words'),
  quit: () => ipcRenderer.invoke('quit'),
  onState: (callback: (state: unknown) => void) => { const listener = (_event: unknown, state: unknown) => callback(state); ipcRenderer.on('state', listener); return () => ipcRenderer.removeListener('state', listener) },
  onCommand: (callback: (command: string) => void) => { const listener = (_event: unknown, command: string) => callback(command); ipcRenderer.on('command', listener); return () => ipcRenderer.removeListener('command', listener) }
})
