export {}
declare global {
  interface Window {
    vocabApi: {
      getState: () => Promise<any>; updateSettings: (patch: any) => Promise<any>; review: (id: string, result: string) => Promise<any>; nextWord: (currentId?: string) => Promise<string>; toggleHidden: () => Promise<any>; togglePause: () => Promise<any>; toggleThrough: () => Promise<any>; openDashboard: () => Promise<void>; closeDashboard: () => Promise<void>; selectDeck: (deckId: string) => Promise<any>; editWord: (deckId: string, wordId: string, patch: any) => Promise<any>; removeWord: (deckId: string, wordId: string) => Promise<any>; importWords: () => Promise<any>; quit: () => Promise<void>; onState: (cb: (state: any) => void) => () => void; onCommand: (cb: (command: string) => void) => () => void
    }
  }
}
