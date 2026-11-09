import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

type Word = { id: string; word: string; phonetic: string; meaning: string; example: string; reviewCount: number; nextReviewAt: number; mastery: string }
type Settings = { opacity: number; fontSize: number; displayInterval: number; dailyGoal: number; position: { x: number; y: number }; selectedDeck: string; paused: boolean; clickThrough: boolean; hidden: boolean }
type State = { words: Word[]; settings: Settings }

function App() {
  const [state, setState] = useState<State | null>(null)
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [contextOpen, setContextOpen] = useState(false)

  useEffect(() => { window.vocabApi.getState().then((s: State) => setState(s)); return window.vocabApi.onState((s) => setState(s)) }, [])
  useEffect(() => window.vocabApi.onCommand((command) => {
    if (command === 'next') void next(); if (command === 'settings') setSettingsOpen(true)
  }), [state, index])
  const word = useMemo(() => state?.words[index % (state.words.length || 1)], [state, index])
  const next = async () => {
    if (!state?.words.length) return
    const id = await window.vocabApi.nextWord(word?.id)
    const nextIndex = state.words.findIndex((item) => item.id === id)
    if (nextIndex >= 0) setIndex(nextIndex)
    setFlipped(false)
  }
  const review = async (result: string) => { if (!word) return; await window.vocabApi.review(word.id, result); next() }
  useEffect(() => {
    if (!state || state.settings.paused || state.settings.displayInterval < 1) return
    const timer = window.setInterval(() => { void next() }, state.settings.displayInterval * 1000)
    return () => window.clearInterval(timer)
  }, [state?.settings.paused, state?.settings.displayInterval, index, state?.words.length])
  if (!state || !word) return <div className="loading">正在加载词库…</div>

  return <main className={`app ${flipped ? 'flipped' : ''}`} style={{ opacity: state.settings.opacity }} onContextMenu={(event) => { event.preventDefault(); setContextOpen(true) }} onWheel={(event) => { if (event.deltaY !== 0) void next() }}>
    <header className="dragbar"><span className="brand">VOCAB</span><span className="status">{state.settings.paused ? '已暂停' : `${state.words.length} 词`}</span><button className="iconButton no-drag" title="设置" onClick={() => setSettingsOpen(true)}>⚙</button><button className="iconButton no-drag" title="隐藏" onClick={() => window.vocabApi.toggleHidden()}>×</button></header>
    <section className="cardContent" onClick={() => setFlipped((value) => !value)}>
      {!flipped ? <><div className="word" style={{ fontSize: state.settings.fontSize }}>{word.word}</div><div className="hint">点击翻面 · 滚轮切换</div></> : <><div className="phonetic">{word.phonetic || '暂无音标'}</div><div className="meaning">{word.meaning}</div><div className="example">{word.example}</div></>}
    </section>
    <footer className="actions no-drag"><button onClick={() => review('unknown')}>不认识</button><button onClick={() => review('fuzzy')}>模糊</button><button className="known" onClick={() => review('known')}>认识</button><button className="next" title="下一个" onClick={() => void next()}>›</button></footer>
    {contextOpen && <div className="contextBackdrop no-drag" onClick={() => setContextOpen(false)}><nav className="contextMenu" onClick={(e) => e.stopPropagation()}><button onClick={() => { setContextOpen(false); setSettingsOpen(true) }}>设置</button><button onClick={() => { void window.vocabApi.toggleThrough(); setContextOpen(false) }}>切换点击穿透</button><button onClick={() => { void window.vocabApi.togglePause(); setContextOpen(false) }}>{state.settings.paused ? '继续复习' : '暂停复习'}</button><button onClick={() => { void window.vocabApi.toggleHidden(); setContextOpen(false) }}>隐藏</button><button onClick={() => window.vocabApi.quit()}>退出</button></nav></div>}
    {settingsOpen && <SettingsPanel state={state} close={() => setSettingsOpen(false)} />}
  </main>
}

function SettingsPanel({ state, close }: { state: State; close: () => void }) {
  const update = (patch: Partial<Settings>) => window.vocabApi.updateSettings(patch)
  return <div className="settingsOverlay no-drag" onClick={close}><div className="settings" onClick={(e) => e.stopPropagation()}><div className="settingsHead"><strong>设置</strong><button className="iconButton" onClick={close}>×</button></div><label>透明度 <input type="range" min="0.35" max="1" step="0.01" value={state.settings.opacity} onChange={(e) => update({ opacity: Number(e.target.value) })} /></label><label>字号 <input type="range" min="24" max="64" value={state.settings.fontSize} onChange={(e) => update({ fontSize: Number(e.target.value) })} /></label><label>自动切换（秒） <input type="number" min="15" max="3600" value={state.settings.displayInterval} onChange={(e) => update({ displayInterval: Number(e.target.value) })} /></label><label>每日目标 <input type="number" min="1" max="200" value={state.settings.dailyGoal} onChange={(e) => update({ dailyGoal: Number(e.target.value) })} /></label><div className="deck">词库：{state.settings.selectedDeck}（{state.words.length} 词）</div><div className="settingsButtons"><button onClick={() => window.vocabApi.importWords()}>导入 JSON / CSV</button><button onClick={() => update({ paused: !state.settings.paused })}>{state.settings.paused ? '继续复习' : '暂停复习'}</button><button onClick={() => update({ clickThrough: !state.settings.clickThrough })}>{state.settings.clickThrough ? '切回交互' : '点击穿透'}</button></div><p className="shortcuts">快捷键：Ctrl+Alt+N 下一词 · Ctrl+Alt+H 显示/隐藏 · Ctrl+Alt+T 点击穿透 · Ctrl+Alt+P 暂停</p><button className="quit" onClick={() => window.vocabApi.quit()}>退出应用</button></div></div>
}

createRoot(document.getElementById('root')!).render(<App />)
