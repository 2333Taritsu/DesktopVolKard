import { validateShortcuts, type Shortcuts, type ShortcutAction } from '../shared/shortcuts'
type Adapter = { register: (key: string, callback: () => void) => boolean; unregister: (key: string) => void }

export class Hotkeys {
  private active = new Map<string, ShortcutAction>()
  constructor(private adapter: Adapter, private dispatch: (action: ShortcutAction) => void) {}
  has(action: ShortcutAction) { return [...this.active.values()].includes(action) }
  private register(key: string) {
    try { return this.adapter.register(key, () => { const action = this.active.get(key); if (action) this.dispatch(action) }) } catch { return false }
  }
  start(config: Shortcuts): string[] {
    const errors: string[] = []
    for (const [action, key] of Object.entries(config)) if (key) {
      if (this.register(key)) this.active.set(key, action as ShortcutAction)
      else errors.push(`快捷键被占用：${key}`)
    }
    return errors
  }
  replace(input: unknown): Shortcuts {
    const config = validateShortcuts(input)
    const next = new Map(Object.entries(config).filter(([, key]) => key).map(([action, key]) => [key, action as ShortcutAction]))
    const acquired: string[] = []
    for (const key of next.keys()) if (!this.active.has(key)) {
      if (!this.register(key)) {
        acquired.forEach(item => this.adapter.unregister(item))
        throw new Error(`快捷键被系统或其他应用占用：${key}。原配置已保留。`)
      }
      acquired.push(key)
    }
    for (const key of this.active.keys()) if (!next.has(key)) this.adapter.unregister(key)
    this.active = next
    return config
  }
}
