# 单词桌面卡片

一个面向 Windows 10/11 的轻量 Electron 悬浮单词卡片。应用不联网、不登录，数据保存在本机 Electron `userData/data.json`。

## 技术栈与结构

- Electron + React + TypeScript + Vite（`electron-vite`）
- `src/main/index.ts`：窗口、托盘、全局快捷键、IPC、词库导入
- `src/main/scheduler.ts`：间隔重复调度算法
- `src/main/store.ts`：默认词库与 JSON 持久化
- `src/preload/index.ts`：安全 IPC 桥接
- `src/renderer/src/main.tsx`、`styles.css`：卡片与设置界面

## 安装与运行

```bash
npm install
npm run dev
```

构建生产资源：

```bash
npm run build
```

运行调度算法测试与 TypeScript 类型检查：

```bash
npm test
npm run typecheck
```

`npm run build` 会生成 `out/`，可使用 Electron 启动 `out/main/index.js` 进行本地验证。当前项目未加入安装包打包器，后续可接入 electron-builder。

## 快捷键

- `Ctrl+Alt+N`：下一词
- `Ctrl+Alt+H`：显示 / 隐藏卡片
- `Ctrl+Alt+T`：切换鼠标点击穿透
- `Ctrl+Alt+P`：暂停 / 继续复习

快捷键由主进程注册，即使游戏处于前台也能使用。独占全屏游戏可能无法显示置顶窗口，建议游戏使用窗口化或无边框窗口模式。

## 词库格式

JSON：

```json
[{"word":"abandon","phonetic":"/əˈbændən/","meaning":"放弃；抛弃","example":"He abandoned the plan."}]
```

CSV 第一行使用 `word,phonetic,meaning,example` 表头，后续每行一个单词。设置面板中的“导入 JSON / CSV”会替换当前词库，并立即持久化。

## 复习规则

“不认识”在 1 分钟后重现，“模糊”在 10 分钟后重现；“认识”按 1、3、7、14 天递增。到期单词优先，没有到期单词时按复习时间和次数选择。

## 已知限制

当前 CSV 解析针对常规逗号分隔文本，复杂引号转义场景建议使用 JSON；没有安装包签名和自动更新；Windows 独占全屏覆盖受系统限制。
