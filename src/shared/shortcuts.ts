export const defaultShortcuts = {
  next: 'Control+Alt+N', reveal: 'Control+Alt+R', known: 'Control+Alt+1',
  fuzzy: 'Control+Alt+2', unknown: 'Control+Alt+3',
  toggleVisibility: 'Control+Alt+H', toggleClickThrough: 'Control+Alt+T',
  togglePause: 'Control+Alt+P', openDashboard: 'Control+Alt+D'
}
export type ShortcutAction = keyof typeof defaultShortcuts
export type Shortcuts = Record<ShortcutAction, string>
export const shortcutLabels: Record<ShortcutAction, string> = {
  next: '下一词 / 确认继续', reveal: '翻面 / 显示释义', known: '认识', fuzzy: '模糊提示', unknown: '不认识',
  toggleVisibility: '显示 / 隐藏卡片', toggleClickThrough: '切换点击穿透', togglePause: '暂停 / 继续', openDashboard: '打开仪表盘'
}

export function validateShortcuts(input: unknown): Shortcuts {
  if (!input || typeof input !== 'object') throw new Error('快捷键配置无效')
  const result = {} as Shortcuts
  const used = new Set<string>()
  for (const action of Object.keys(defaultShortcuts) as ShortcutAction[]) {
    const raw = (input as Record<string, unknown>)[action]
    if (typeof raw !== 'string') throw new Error(`${shortcutLabels[action]}：请输入组合键`)
    if (!raw.trim()) {
      if (action === 'toggleClickThrough') throw new Error('必须保留点击穿透的回切快捷键')
      result[action] = ''; continue
    }
    const parts = raw.trim().replace(/\s/g, '').split('+')
    const key = parts.pop()!
    const aliases: Record<string, string | undefined> = { ctrl: 'Control', control: 'Control', alt: 'Alt', shift: 'Shift', win: 'Super', super: 'Super' }
    const modifiers = parts.map(part => aliases[part.toLowerCase()])
    const keys = ['Space', 'Up', 'Down', 'Left', 'Right', 'Home', 'End', 'PageUp', 'PageDown', 'Insert', 'Delete', 'Backspace', 'Escape']
    const canonicalKey = keys.find(item => item.toLowerCase() === key.toLowerCase()) ?? key.toUpperCase()
    if (!modifiers.length || modifiers.some(part => !part) || new Set(modifiers).size !== modifiers.length || !(/^([A-Z0-9]|F([1-9]|1[0-9]|2[0-4]))$/.test(canonicalKey) || keys.includes(canonicalKey))) throw new Error(`${shortcutLabels[action]}：使用 Ctrl/Alt/Shift/Win + 字母、数字、F 键或方向键`)
    const canonical = [...['Control', 'Alt', 'Shift', 'Super'].filter(part => modifiers.includes(part)), canonicalKey].join('+')
    if (used.has(canonical)) throw new Error(`组合键重复：${canonical}`)
    used.add(canonical); result[action] = canonical
  }
  return result
}
