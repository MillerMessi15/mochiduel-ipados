# Codex 执行任务：Phase 1 — 麻薯双人桌（MochiDuel）工程骨架、马卡龙设计系统、双姿势壳层与大厅

你现在是高级全栈前端与游戏架构工程师。请在当前工作区 `d:\Gemini\Antigravity_projects\sry\entertain` 中从零构建 **麻薯双人桌（MochiDuel）** 的 **Phase 1（工程基础与全局交互壳层）**。

> **唯一事实来源**：开始编写任何代码前，必须先完整阅读 `docs/DESIGN_SPEC.md`，并严格遵守其中的视觉 Token、双姿势规范、音效目录、目录结构、技术约束与 Phase 1 边界。

---

## 一、Phase 1 交付范围（必须全部完成）

### 1. 工程初始化与 iPad Pro 12.9 寸 PWA 配置
- 使用 **Vite + React + TypeScript（开启 `"strict": true`）+ Tailwind CSS + Vitest** 初始化项目。
- `package.json` 必须包含清晰脚本：`dev`、`build`（建议包含 `tsc -b` 或独立 `typecheck`）、`test`（`vitest run`）。
- **iPad Safari PWA 专项配置**：
  - `index.html`：设置简体中文 `<html lang="zh-CN">`，标题 `麻薯双人桌 · MochiDuel`，配置 `viewport-fit=cover`、`maximum-scale=1.0`、`user-scalable=no`、`apple-mobile-web-app-capable="yes"`、`apple-mobile-web-app-status-bar-style="black-translucent"`、内联/静态 SVG 图标与 `manifest.webmanifest` 引用。
  - `public/manifest.webmanifest`：中文名 `麻薯双人桌`，`display: "standalone"`，背景色 `#FFFBF2`，主题色 `#FF7AA2`，使用轻量 SVG 图标（`public/icon.svg`，可爱手绘麻薯风格，无外部位图依赖）。
  - `public/sw.js` 与 `src/main.tsx` 注册逻辑：构建后在浏览器中可离线缓存静态资源，开发/测试环境不报错。
  - 配置 Vitest（建议 `jsdom` 环境，确保无浏览器环境下也能流畅跑单元测试）。

### 2. 全局类型与 10 款游戏目录（`src/types/index.ts` & `src/data/gamesCatalog.ts`）
- 定义完整且强类型的领域模型：
  - `GameId`（10 款）：`'gomoku' | 'xiangqi' | 'reversi' | 'chess' | 'gobblet' | 'quoridor' | 'dots-and-boxes' | 'stroop' | 'mirror-memory' | 'target-sum'`
  - `GameCategory`：`'classic' | 'strategy' | 'realtime'`（对应「传统棋艺」「趣味策略」「实时脑力」）
  - `LayoutPosture`：`'face-to-face' | 'side-by-side'`
  - `PlayMode`：`'pvp' | 'ai'`
  - `AIDifficulty`：`'easy' | 'medium' | 'hard'`（界面展示：萌新 / 进阶 / 高手）
  - `MascotId`（6 位）：`'bear' | 'cat' | 'rabbit' | 'shiba' | 'chick' | 'cloud'`
  - `ColorThemeId`（5 套）：`'strawberry' | 'mint' | 'peach' | 'taro' | 'lemon'`
  - `PlayerProfile`、`GameOptionSchema`、`RuleCardContent`、`GameMeta`、`GameStats`、`MatchRecord`、`AppSettings`、`PersistedState`、`TournamentConfig` 等。
- `src/data/gamesCatalog.ts` 必须完整定义 **10 款游戏** 的元数据：
  - 所属分类（传统棋艺 4 款、趣味策略 3 款、实时脑力 3 款）
  - 简体中文名称、副标题、预计时长、标签（如「回合制」「多点竞速」「支持悔棋」）
  - 每款游戏的可选开局参数定义（如五子棋 `15×15 / 13×13`、步步为营 `7×7 / 9×9`、点格棋 `4×4 / 5×5`、色字迷局 `7 / 10 / 15 分`、目标凑数 `5 / 7 轮` 等）
  - **完整的 10 秒规则卡内容**（3 条核心规则 + 关键贴士 + 胜负条件），与 `docs/DESIGN_SPEC.md` 保持 100% 一致。

### 3. 版本化本地持久化层（`src/storage/storage.ts`）
- 使用键名 `mochiduel.v1` 读写 `localStorage`。
- 提供安全方法：`loadState()`、`saveState()`、`updatePlayers()`、`updateSettings()`、`recordMatchResult()`、`clearHistory()`、`resetAll()`。
- **健壮性要求**：
  - 当 `localStorage` 不可用、JSON 损坏、字段缺失或版本不匹配时，优雅回退默认状态（P1 默认「麻薯一号」草莓粉+软糖熊，P2 默认「麻薯二号」薄荷蓝+麻薯猫），绝不抛出未捕获异常。
  - 若写入数据时发现 P1 与 P2 颜色相同，自动修正避免冲突。
  - 历史记录最多保留最近 20 条，且正确累加对应游戏 `GameStats`。
- **单元测试（`src/storage/__tests__/storage.test.ts`）**：覆盖默认值加载、正常读写、损坏 JSON 回退、P1/P2 颜色防撞、战绩累加与 20 条上限裁剪。

### 4. 纯 Web Audio API 俏皮合成音效引擎（`src/audio/soundEngine.ts`）
- 零外部音频文件，纯靠 Web Audio API 合成俏皮音色。
- 实现 `SoundId` 全套音效：`tap`、`place`、`eat`、`wall`、`box`、`flip`、`capture`、`check`、`correct`、`wrong`、`turn`、`countdown`、`win`。
- 实现 `unlock()`、`play(id)`、`setMuted(muted)`、`isMuted()`。
- **健壮性要求**：
  - 惰性初始化 `AudioContext`，仅在首次用户交互（或显式 `unlock`/`play`）时创建并在 `suspended` 时 `resume()`。
  - 静音状态下调用 `play()` 不创建音频节点也不报错。
  - 在没有 `AudioContext` 的测试/无头环境中安全降级不崩溃。
- **单元测试（`src/audio/__tests__/soundEngine.test.ts`）**：使用 Mock `AudioContext` 验证惰性解锁、静音拦截、各音效调度不抛错、无 `AudioContext` 环境优雅降级。

### 5. 手绘马卡龙设计系统与通用 UI 组件库
- `src/styles/theme.css`：
  - 定义 `docs/DESIGN_SPEC.md` 第 2.1 与 2.2 节全部 CSS 变量、手绘描边类、实体按压阴影类、Q 弹动效、`100dvh` 全屏防滚动与 `touch-action: none` / `user-select: none` 触控防护。
- `src/components/ui/`：
  - `MacaronButton.tsx`：手绘描边 + Q 弹按压 + ≥48px 触控热区 + 可选自动播放 `tap` 音效。
  - `SketchCard.tsx`：糖霜白/奶油米卡片容器，柔和手绘边框。
  - `MascotAvatar.tsx`：精细手绘风内联 SVG，完整绘制全部 **6 位萌宠**（软糖熊、麻薯猫、奶盖兔、柴犬团子、布丁鸡、草莓云），支持主题色光环与尺寸参数。
  - `RuleModal.tsx`：10 秒规则卡弹窗，根据传入 `GameMeta` 展示编号步骤、提示气泡与胜负条件；支持传入旋转角度以适配面对面查看。
  - `PlayerConfigModal.tsx`：双人玩家配置弹窗，支持修改 P1 / P2 昵称、挑选 6 种萌宠头像、挑选 5 套马卡龙主题色（含互斥防撞提示与「一键互换」按钮）。
  - `StatsDrawer.tsx`：本地战绩面板，展示总对局数、10 款游戏分项胜负统计、最近对战记录，支持清空记录（带二次确认）。
  - `DualLayoutShell.tsx`（**核心壳层组件**）：
    - 接收 `posture`（`'face-to-face' | 'side-by-side'`）、`players`、`activePlayer`（可选）、`playMode`、`gameMeta`、居中安全工具栏回调（返回大厅、切换姿势、切换静音、重开、打开规则卡、可选悔棋/提和插槽）以及 `children`（或分屏渲染插槽 `renderPlayerZone`）。
    - **`face-to-face` 模式**：上方 P2 HUD（含头像/昵称/图形符号/得分或状态插槽）整体 `rotate(180deg)`；下方 P1 HUD `0deg` 正向；安全工具栏放在边缘不挡视线与手指的位置（如右侧或左侧中线悬浮胶囊）。
    - **`side-by-side` 模式**：横屏同向，左侧 P1 HUD、右侧 P2 HUD，全界面 `0deg` 正向。
    - 适配 `100dvh` + `safe-area-inset`，在 1024×768 / 1366×1024（12.9 寸 iPad Pro 逻辑分辨率）下严禁出现整体页面滚动条。

### 6. 大厅页（`HomeLobby.tsx`）与对战占位壳层（`GameArena.tsx`）
- `src/pages/HomeLobby.tsx`：
  - **顶部双人铭牌与全局控制区**：展示 P1 vs P2（点击即可打开 `PlayerConfigModal`）、切换「双人对战（2P）/ 单人练手（1P vs AI + 难度选择）」、全局切换「面对面 ⇅ 并排同向」、静音按钮、本地战绩按钮、以及「锦标赛模式（Phase 6 敬请期待）」入口卡片或按钮（点击给出友好提示，不崩溃）。
  - **三分类标签栏**：`全部 (10)` / `传统棋艺 (4)` / `趣味策略 (3)` / `实时脑力 (3)`，切换顺滑有音效。
  - **10 张游戏卡片网格**：按 4:3 大屏优雅排版（如 2~3 列自适应），展示手绘图标、名称、分类徽章、一句话简介、支持标签（如 15×15 / 棋艺 / 竞速）、历史胜场小标、规则 `?` 快捷按钮，点击「开始对局」前可微调该游戏的开局选项（如五子棋棋盘大小、步步为营 7×7/9×9 等）。
- `src/pages/GameArena.tsx`：
  - 使用 `DualLayoutShell` 包裹当前选中的游戏与开局配置。
  - 在 Phase 1 阶段，舞台中央显示美观的手绘风格「游戏引擎待接入（Phase 2~5 即将上线）」占位面板，并展示当前所选游戏名称、开局参数、对局模式（2P 或 1P-AI 难度）以及**实时响应姿势切换（可直观看到 P2 区域在面对面模式下倒转 180°）**、工具栏中的 `?` 规则卡、静音开关、返回大厅均**真实可用**！

---

## 二、Phase 1 明确边界（Do NOT Do）

- **禁止提前实现** 10 款游戏中的任何棋盘逻辑、规则引擎或 AI 代码（留待 Phase 2 ~ Phase 5 逐批精雕细琢）。
- **禁止提前实现** 锦标赛引擎与流程页（留待 Phase 6）。
- 不要引入大型外部图片、音频或字体文件，保持 100% 轻量离线与零网络依赖。
- 不要绕过或削弱测试用例。

---

## 三、开发与验证要求

> **Windows 环境提示**：若在 PowerShell 中遇到 `npm.ps1` 被系统策略禁止执行，请改用 `npm.cmd` 和 `npx.cmd`（例如 `npm.cmd install`、`npx.cmd tsc --noEmit`、`npx.cmd vitest run`、`npm.cmd run build`）。

在交卷前，你必须亲自执行以下全部命令并确保 **0 错误、0 跳过、全部通过**：
1. `npx tsc --noEmit`（或 `npx.cmd tsc --noEmit`）
2. `npx vitest run`（或 `npx.cmd vitest run`）
3. `npm run build`（或 `npm.cmd run build`）

---

## 四、完成后的汇报格式（供审核）

完成后请按如下结构向我输出报告，以便我做严格审核并决定是否进入 Phase 2：
1. **新增与修改文件清单**（按目录分组简述职责）
2. **核心实现自查**：
   - iPad PWA 与 `touch-action: none` / `100dvh` 适配情况
   - 10 款游戏元数据与规则卡覆盖情况
   - `DualLayoutShell` 双姿势（180° 对向 / 同向并排）及 6 个萌宠 / 5 套色盘实现情况
3. **验证命令原始输出摘要**：粘贴 `tsc --noEmit`、`vitest run`、`build` 的真实执行结果与通过用例数
4. **已知限制或待后续阶段完善项**
