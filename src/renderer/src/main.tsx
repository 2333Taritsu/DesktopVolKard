import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { defaultShortcuts, shortcutLabels, type Shortcuts } from '../../shared/shortcuts'
import './styles.css'

type Word = { id: string; word: string; phonetic: string; meaning: string; example: string; reviewCount: number; knownCount: number; mistakeCount: number; lastMistakeAt: number; nextReviewAt: number; mastery: string }
type Settings = { opacity: number; fontSize: number; displayInterval: number; dailyGoal: number; position: { x: number; y: number }; selectedDeck: string; paused: boolean; clickThrough: boolean; hidden: boolean; shortcuts: Shortcuts }
type Deck = { id: string; name: string; kind: 'builtin' | 'imported' | 'mistakes'; sourcePath?: string; words: Word[] }
type State = { words: Word[]; decks: Deck[]; settings: Settings; dailyStats: { date: string; reviewed: number }; shortcutErrors?: string[] }

function App() {
  const [state, setState] = useState<State | null>(null)
  const [currentId, setCurrentId] = useState<string>()
  const busy = useRef(false)
  const rated = useRef(false)
  const [flipped, setFlipped] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [contextOpen, setContextOpen] = useState(false)
  const [feedback, setFeedback] = useState<'unknown' | 'fuzzy' | null>(null)
  const [showHintMeaning, setShowHintMeaning] = useState(false)

  useEffect(() => { window.vocabApi.getState().then((s: State) => setState(s)); return window.vocabApi.onState((s) => setState(s)) }, [])
  useEffect(() => window.vocabApi.onCommand((command) => {
    if (command === 'next') void next()
    if (command === 'settings') void window.vocabApi.openDashboard()
    if (command === 'reveal') { if (feedback === 'fuzzy') setShowHintMeaning(true); else if (!feedback) setFlipped(value => !value) }
    if (command === 'known' || command === 'fuzzy' || command === 'unknown') void review(command)
  }), [state, currentId, feedback])
  const word = state?.words.find(item => item.id === currentId) ?? state?.words[0]
  useEffect(() => {
    setCurrentId(undefined); setFeedback(null); setFlipped(false); setShowHintMeaning(false); rated.current = false
  }, [state?.settings.selectedDeck])
  useEffect(() => {
    if (currentId && state && !state.words.some(item => item.id === currentId)) {
      setCurrentId(undefined); setFeedback(null); setFlipped(false); rated.current = false
    }
  }, [state?.words, currentId])
  const next = async () => {
    if (!state?.words.length || busy.current) return
    busy.current = true
    try {
    const id = await window.vocabApi.nextWord(word?.id)
    setCurrentId(id)
    setFlipped(false)
    setFeedback(null)
    setShowHintMeaning(false)
    rated.current = false
    } finally { busy.current = false }
  }
  const review = async (result: 'known' | 'fuzzy' | 'unknown') => {
    if (!word || busy.current || rated.current) return
    busy.current = true; rated.current = true
    try { await window.vocabApi.review(word.id, result) }
    catch { rated.current = false; return }
    finally { busy.current = false }
    if (result === 'known') { await next(); return }
    setFeedback(result)
    setFlipped(true)
    setShowHintMeaning(false)
  }
  useEffect(() => {
    if (!state || state.settings.paused || feedback || state.settings.displayInterval < 1) return
    const timer = window.setInterval(() => { void next() }, state.settings.displayInterval * 1000)
    return () => window.clearInterval(timer)
  }, [state?.settings.paused, state?.settings.displayInterval, currentId, state?.settings.selectedDeck, state?.words.length, feedback])
  if (!state) return <div className="loading">正在加载词库…</div>
  if (!word) return <main className="app"><header className="dragbar">动态生词本</header><section className="cardContent"><h2>还没有生词</h2><p>选择其他词书开始复习；一次不认识或两次模糊会自动收录。</p><button onClick={() => window.vocabApi.openDashboard()}>打开仪表盘 · 选择词书</button></section></main>

  return <main className={`app ${flipped ? 'flipped' : ''}`} onContextMenu={(event) => { event.preventDefault(); setContextOpen(true) }} onWheel={(event) => { if (!feedback && !settingsOpen && !contextOpen && event.deltaY !== 0) void next() }}>
    <header className="dragbar"><span className="brand">VOCAB</span><span className="status">{state.settings.clickThrough ? `穿透 · ${state.settings.shortcuts.toggleClickThrough.replaceAll('Control', 'Ctrl')} 切回` : state.settings.paused ? '已暂停' : `${state.words.length} 词`}</span><button className="iconButton no-drag" title="学习仪表盘" onClick={() => window.vocabApi.openDashboard()}>▥</button><button className="iconButton no-drag" title="设置" onClick={() => window.vocabApi.openDashboard()}>⚙</button><button className="iconButton no-drag" title="隐藏" onClick={() => window.vocabApi.toggleHidden()}>×</button></header>
    <section className="cardContent" onClick={() => !feedback && setFlipped((value) => !value)}>
      {(feedback || flipped) && <div className="answerWord">{word.word}</div>}
      {!feedback && !flipped ? <><div className="word" style={{ fontSize: state.settings.fontSize }}>{word.word}</div><div className="hint">点击翻面 · 滚轮切换</div></> : feedback === 'fuzzy' ? <><div className="feedbackLabel">记忆提示</div><div className="phonetic">{word.phonetic || '暂无音标'}</div><div className="hintClue">首字母：<strong>{word.word.slice(0, 1).toUpperCase()}</strong> · 共 {word.word.length} 个字母</div>{showHintMeaning ? <div className="meaning">{word.meaning}</div> : <button className="revealHint" onClick={(event) => { event.stopPropagation(); setShowHintMeaning(true) }}>显示释义</button>}<div className="example">{word.example}</div></> : <><div className="feedbackLabel">{feedback === 'unknown' ? '记下这个词' : ''}</div><div className="phonetic">{word.phonetic || '暂无音标'}</div><div className="meaning">{word.meaning || '暂无释义'}</div><div className="example">{word.example}</div></>}
    </section>
    <footer className="actions no-drag">{feedback ? <button className="continueReview" onClick={() => void next()}>知道了，下一词</button> : <><button onClick={() => void review('unknown')}>不认识</button><button onClick={() => void review('fuzzy')}>模糊</button><button className="known" onClick={() => void review('known')}>认识</button><button className="next" title="下一个" onClick={() => void next()}>›</button></>}</footer>
    {contextOpen && <div className="contextBackdrop no-drag" onClick={() => setContextOpen(false)}><nav className="contextMenu" onClick={(e) => e.stopPropagation()}><button onClick={() => { setContextOpen(false); void window.vocabApi.openDashboard() }}>设置</button><button onClick={() => { void window.vocabApi.toggleThrough(); setContextOpen(false) }}>切换点击穿透</button><button onClick={() => { void window.vocabApi.togglePause(); setContextOpen(false) }}>{state.settings.paused ? '继续复习' : '暂停复习'}</button><button onClick={() => { void window.vocabApi.toggleHidden(); setContextOpen(false) }}>隐藏</button><button onClick={() => window.vocabApi.quit()}>退出</button></nav></div>}
    {settingsOpen && <SettingsPanel state={state} close={() => setSettingsOpen(false)} />}
  </main>
}

function Dashboard() {
  const [state, setState] = useState<State | null>(null)
  const [manageMistakes, setManageMistakes] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  useEffect(() => { document.title = '单词桌面卡片 · 学习仪表盘' }, [])
  useEffect(() => { window.vocabApi.getState().then(setState); return window.vocabApi.onState(setState) }, [])
  if (!state) return <div className="dashboardLoading">正在加载学习数据…</div>
  const mastered = state.words.filter((word) => word.mastery === 'known').length
  const fuzzy = state.words.filter((word) => word.mastery === 'fuzzy').length
  const unknown = state.words.filter((word) => word.mastery === 'unknown').length
  const fresh = state.words.filter((word) => word.mastery === 'new').length
  const goal = Math.max(1, state.settings.dailyGoal)
  const localDate = new Date()
  const today = `${localDate.getFullYear()}-${String(localDate.getMonth() + 1).padStart(2, '0')}-${String(localDate.getDate()).padStart(2, '0')}`
  const reviewedToday = state.dailyStats?.date === today ? state.dailyStats.reviewed : 0
  const progress = Math.min(100, Math.round(reviewedToday / goal * 100))
  return <main className="dashboard">
    <header className="dashboardHeader"><div><div className="eyebrow">VOCABULARY DESK</div><h1>学习仪表盘</h1></div><button onClick={() => setSettingsOpen(true)}>设置 / 快捷键</button><button className="closeDashboard" onClick={() => window.vocabApi.closeDashboard()} aria-label="关闭">×</button></header>
    {state.shortcutErrors?.length ? <div className="shortcutError">{state.shortcutErrors.join('；')}。请在设置中更换组合键。托盘菜单可恢复交互。</div> : null}
    <div className="dashboardControls"><button onClick={() => window.vocabApi.updateSettings({ clickThrough: false, hidden: false })}>恢复卡片交互</button><button onClick={() => window.vocabApi.togglePause()}>{state.settings.paused ? '继续复习' : '暂停复习'}</button></div>
    <section className="dashboardTop"><div className="todayProgress"><div className="sectionLabel">今日学习</div><div className="progressNumber">{reviewedToday}<span> / {goal}</span></div><div className="progressTrack"><div style={{ width: `${progress}%` }} /></div><div className="progressCaption">完成目标的 {progress}%</div></div><div className="deckSummary"><div className="sectionLabel">当前词书</div><select value={state.settings.selectedDeck} onChange={(event) => window.vocabApi.selectDeck(event.target.value)}>{state.decks.map((deck) => <option key={deck.id} value={deck.id}>{deck.name}</option>)}</select><div className="totalWords">{state.words.length}<span> 个词条</span></div><button onClick={() => window.vocabApi.importWords()}>导入词书</button></div></section>
    <section className="masterySection"><div className="sectionHeading"><h2>熟练度分布</h2><span>{state.words.length} 个词条</span></div><div className="masteryGrid"><MasteryStat label="未学习" count={fresh} total={state.words.length} tone="fresh" /><MasteryStat label="不认识" count={unknown} total={state.words.length} tone="unknown" /><MasteryStat label="模糊" count={fuzzy} total={state.words.length} tone="fuzzy" /><MasteryStat label="认识" count={mastered} total={state.words.length} tone="known" /></div></section>
    <section className="deckSection"><div className="sectionHeading"><h2>我的词书</h2><span>{state.decks.length} 本</span></div><div className="deckList">{state.decks.map((deck) => {
      const known = deck.words.filter((word) => word.mastery === 'known').length
      return <button className={`deckRow ${deck.id === state.settings.selectedDeck ? 'selected' : ''}`} key={deck.id} onClick={() => window.vocabApi.selectDeck(deck.id)}><span className="deckName">{deck.name}<small>{deck.kind === 'builtin' ? '内置词书' : deck.kind === 'mistakes' ? '按遗忘频率动态整理' : '本地导入'}</small></span><span className="deckCount">{deck.words.length} 词</span><span className="deckKnown">认识 {known}</span></button>
    })}</div></section>
    <section className="deckSection"><div className="sectionHeading"><h2>动态生词本</h2><button className="textButton" onClick={() => setManageMistakes((value) => !value)}>{manageMistakes ? '收起管理' : '编辑词条'}</button></div>{manageMistakes && <MistakeBookEditor deck={state.decks.find((deck) => deck.id === 'mistakes')} />}</section>
    <footer className="dashboardFooter">每日目标统计复习次数（含重复复习），不改变词书总量。一次不认识或累计两次模糊自动收录生词本；移除后再次遗忘会重新收录。</footer>
    {settingsOpen && <SettingsPanel state={state} close={() => setSettingsOpen(false)} />}
  </main>
}

function MistakeBookEditor({ deck }: { deck?: Deck }) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const ranked = [...(deck?.words ?? [])].filter(word => (word.word + word.meaning).toLowerCase().includes(query.toLowerCase())).sort((a, b) => b.mistakeCount - a.mistakeCount || b.lastMistakeAt - a.lastMistakeAt)
  const maxPage = Math.max(0, Math.ceil(ranked.length / 20) - 1), current = Math.min(page, maxPage)
  return <div><input className="bookSearch" placeholder="搜索生词或释义" value={query} onChange={e => { setQuery(e.target.value); setPage(0) }} /><p>按遗忘权重排序：不认识 +1，模糊 +0.5。共 {ranked.length} 词。</p><div className="mistakeEditorList">{ranked.slice(current * 20, (current + 1) * 20).map(word => <MistakeWordEditor key={word.id} deckId={deck!.id} word={word} />)}</div>{!ranked.length && <div className="emptyBook">暂无匹配的生词。一次不认识或两次模糊会自动收录。</div>}<div className="pagination"><button disabled={current === 0} onClick={() => setPage(current - 1)}>上一页</button><span>{current + 1} / {maxPage + 1}</span><button disabled={current === maxPage} onClick={() => setPage(current + 1)}>下一页</button></div></div>
}

function MistakeWordEditor({ deckId, word }: { deckId: string; word: Word }) {
  const [draft, setDraft] = useState({ word: word.word, phonetic: word.phonetic, meaning: word.meaning, example: word.example })
  const [saved, setSaved] = useState(false)
  useEffect(() => setDraft({ word: word.word, phonetic: word.phonetic, meaning: word.meaning, example: word.example }), [word.word, word.phonetic, word.meaning, word.example])
  const save = async () => { await window.vocabApi.editWord(deckId, word.id, draft); setSaved(true); window.setTimeout(() => setSaved(false), 1200) }
  return <div className="mistakeWordEditor"><div className="mistakeEditorTop"><input aria-label="单词" value={draft.word} onChange={(event) => setDraft({ ...draft, word: event.target.value })} /><span>错误权重 {word.mistakeCount}</span><button className="removeMistake" title="从生词本移除" onClick={() => window.vocabApi.removeWord(deckId, word.id)}>移除</button></div><input aria-label="音标" placeholder="音标" value={draft.phonetic} onChange={(event) => setDraft({ ...draft, phonetic: event.target.value })} /><input aria-label="释义" placeholder="释义" value={draft.meaning} onChange={(event) => setDraft({ ...draft, meaning: event.target.value })} /><input aria-label="例句" placeholder="例句" value={draft.example} onChange={(event) => setDraft({ ...draft, example: event.target.value })} /><button className="saveMistake" onClick={() => void save()}>{saved ? '已保存' : '保存修改'}</button></div>
}

function MasteryStat({ label, count, total, tone }: { label: string; count: number; total: number; tone: string }) {
  const percent = total ? Math.round(count / total * 100) : 0
  return <div className={`masteryStat ${tone}`}><div className="masteryLabel">{label}</div><strong>{count}</strong><div className="masteryBar"><span style={{ width: `${percent}%` }} /></div><small>{percent}%</small></div>
}

function SettingsPanel({ state, close }: { state: State; close: () => void }) {
  const [shortcutError, setShortcutError] = useState('')
  const update = (patch: Partial<Settings>) => window.vocabApi.updateSettings(patch)
  const [draft, setDraft] = useState<Shortcuts>({ ...state.settings.shortcuts })
  const [saved, setSaved] = useState(false)
  const saveShortcuts = async () => {
    const response = await window.vocabApi.updateSettings({ shortcuts: draft })
    setShortcutError(response?.shortcutError ?? ''); setSaved(!response?.shortcutError)
    if (!response?.shortcutError) setDraft({ ...response.state.settings.shortcuts })
  }
  return <div className="settingsOverlay no-drag" onClick={close}><div className="settings" onClick={(e) => e.stopPropagation()}><div className="settingsHead"><strong>设置</strong><button className="iconButton" onClick={close}>×</button></div><label>透明度 <input type="range" min="0.35" max="1" step="0.01" value={state.settings.opacity} onChange={(e) => update({ opacity: Number(e.target.value) })} /></label><label>字号 <input type="range" min="24" max="64" value={state.settings.fontSize} onChange={(e) => update({ fontSize: Number(e.target.value) })} /></label><label>自动切换（秒） <input type="number" min="0" max="3600" value={state.settings.displayInterval} onChange={(e) => update({ displayInterval: Number(e.target.value) })} /></label><label>每日复习目标（个） <input type="number" min="1" max="10000" value={state.settings.dailyGoal} onChange={(e) => update({ dailyGoal: Number(e.target.value) })} /></label><label className="deckPicker">词书 <select value={state.settings.selectedDeck} onChange={(e) => window.vocabApi.selectDeck(e.target.value)}>{state.decks.map((deck) => <option key={deck.id} value={deck.id}>{deck.name}（{deck.words.length} 词）</option>)}</select></label><section className="shortcutSettings"><div className="shortcutTitle">快捷键</div>{(Object.keys(shortcutLabels) as Array<keyof Shortcuts>).map((key) => <div className="shortcutRow" key={key}><span>{shortcutLabels[key]}</span><input aria-label={shortcutLabels[key]} value={draft[key]} onChange={e => { setDraft({ ...draft, [key]: e.target.value }); setSaved(false) }} /></div>)}{shortcutError && <div className="shortcutError">{shortcutError}</div>}<p className="shortcuts">输入组合键，如 Ctrl+Shift+F8；空白禁用该操作。点击穿透回切键必须保留。冲突时保留原配置。</p><button onClick={() => void saveShortcuts()}>{saved ? "已保存快捷键" : "保存全部快捷键"}</button><button onClick={() => { setDraft({ ...defaultShortcuts }); setSaved(false) }}>填入默认键位</button></section><div className="settingsButtons"><button onClick={() => window.vocabApi.importWords()}>导入 JSON / CSV</button><button onClick={() => update({ paused: !state.settings.paused })}>{state.settings.paused ? '继续复习' : '暂停复习'}</button><button onClick={() => update({ clickThrough: !state.settings.clickThrough })}>{state.settings.clickThrough ? '切回交互' : '点击穿透'}</button><button onClick={() => window.vocabApi.openDashboard()}>学习仪表盘</button></div><button className="quit" onClick={() => window.vocabApi.quit()}>退出应用</button></div></div>
}

createRoot(document.getElementById('root')!).render(new URLSearchParams(window.location.search).has('dashboard') ? <Dashboard /> : <App />)
