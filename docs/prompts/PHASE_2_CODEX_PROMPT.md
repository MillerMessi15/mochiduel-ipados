# Codex 执行任务：Phase 2 — 麻薯双人桌（MochiDuel）壳层升级 + 传统棋艺（上：五子棋 & 黑白棋）

你现在是高级全栈前端与游戏架构工程师。请在工作区 `d:\Gemini\Antigravity_projects\sry\entertain` 中完成 **麻薯双人桌（MochiDuel）** 的 **Phase 2**：包含 Phase 1 审核收口优化、通用赛后弹窗与战绩打通，以及 **五子棋（Gomoku）** 与 **黑白棋（Reversi）** 的完整引擎、三档 AI、手绘马卡龙交互棋盘和单元测试。

> **唯一事实来源**：动手前请复核 `d:\Gemini\Antigravity_projects\sry\entertain\docs\DESIGN_SPEC.md` 第 1、2、3、4.1、4.3 节及第 5、6 节，严格遵守零 DOM 纯 TS 引擎约束、12.9 寸 iPad Pro 4:3 单屏无滚动（`100dvh`）和双姿势（面对面 `180°` / 并排同向）规范。  
> **安全边界**：严禁修改或删除 `d:\Gemini\Antigravity_projects\sry\entertain\docs\` 下的已有设计文档与提示词文件。

---

## 一、Phase 1 审核小优化与对战壳层升级

1. **默认音效开关修正（对齐规格书第 2.4 节“默认开启”）**：
   - 修改 `d:\Gemini\Antigravity_projects\sry\entertain\src\storage\storage.ts` 中 `defaultState().settings.muted` 为 `false`。
   - 修改 `d:\Gemini\Antigravity_projects\sry\entertain\src\audio\soundEngine.ts` 中 `muted` 初始值为 `false`（依然保持仅在用户首次点击 `unlock()` 后才创建并唤醒 `AudioContext`，兼容 iOS Safari）。
   - 同步更新 `d:\Gemini\Antigravity_projects\sry\entertain\src\storage\__tests__\storage.test.ts` 与 `d:\Gemini\Antigravity_projects\sry\entertain\src\audio\__tests__\soundEngine.test.ts` 中的对应断言。

2. **升级双姿势壳层 `d:\Gemini\Antigravity_projects\sry\entertain\src\components\ui\DualLayoutShell.tsx`**：
   - 扩展 Props（向后兼容）：
     - `scores?: readonly [number | string, number | string]`（分别传给 P1 和 P2 的 `PlayerBadge`）
     - `activePlayer?: 'p1' | 'p2' | null`（当前执子方 HUD 呈现明显手绘光环/指示器，例如「轮到你啦」小徽标，P2 倒转 `180°` 后仍正向可读）
     - `p1Extra?: ReactNode`、`p2Extra?: ReactNode`（用于棋子颜色标志、落子确认按钮、Pass 提示等）
     - `banner?: ReactNode`（用于在棋盘上方/安全区显示「AI 思考中…」「黑方无子可下，自动跳过」等轻提示，不影响棋盘高度稳定性）

3. **新增通用赛后庆祝弹窗 `d:\Gemini\Antigravity_projects\sry\entertain\src\components\ui\GameResultOverlay.tsx`**：
   - 展示胜者萌宠头像（平局时并排展示双人头像）、主题色卡、清晰胜负文案（区分 `2P` 胜者昵称 vs `1P` 玩家/AI 胜负 vs 平局）、比分/回合数摘要、轻量纯 CSS/SVG 彩带点缀。
   - 提供「再来一局」与「返回大厅」两个大热区 `MacaronButton`；面对面模式下弹窗保持居中可读或可旋转查看。

4. **打通战绩持久化与真实游戏路由**：
   - 在 `d:\Gemini\Antigravity_projects\sry\entertain\src\main.tsx` 中向 `GameArena` 传入 `onRecordMatch: (record: MatchRecord) => void`，内部调用 `recordMatchResult(record)` 并同步更新 `App` 的 `state`，使大厅卡片胜场与 `StatsDrawer` 实时更新。
   - 在 `d:\Gemini\Antigravity_projects\sry\entertain\src\pages\GameArena.tsx` 中：
     - 按 `setup.game.id` 将 `'gomoku'` 路由到 `<GomokuGame />`、将 `'reversi'` 路由到 `<ReversiGame />`，其余 8 款游戏继续保留 Phase 1 的占位面板。
     - 每次终局生成唯一 `matchId`（同一盘棋只记一次账，重开后生成新 `matchId`），防止 React StrictMode 或重复渲染导致重复记分。
     - 将顶部工具栏的「重开」「悔棋（通过 `extras` 传给 `DualLayoutShell`）」与当前活动游戏实例打通。

---

## 二、五子棋（Gomoku）完整实现

### 1. 纯 TS 无 DOM 引擎：`d:\Gemini\Antigravity_projects\sry\entertain\src\engines\gomoku\`
创建以下模块（严禁引用 `window`、`document`、`AudioContext` 等浏览器全局对象）：
- `d:\Gemini\Antigravity_projects\sry\entertain\src\engines\gomoku\types.ts`
- `d:\Gemini\Antigravity_projects\sry\entertain\src\engines\gomoku\engine.ts`
- `d:\Gemini\Antigravity_projects\sry\entertain\src\engines\gomoku\ai.ts`
- `d:\Gemini\Antigravity_projects\sry\entertain\src\engines\gomoku\__tests__\gomoku.test.ts`

**规则与功能要求**：
- 支持 `boardSize: 13 | 15`（默认 `15`）。
- 自由无禁手五子棋：P1（`'p1'`）先行，P2/AI（`'p2'`）后行，不可在已有棋子或越界位置落子。
- **胜负与平局**：落子后检查横、竖、主斜、副斜 4 个方向，连续 `>= 5` 枚同色棋子即判定获胜，并返回 `winner` 及 `winningLine`（连成线的坐标数组，便于 UI 连线高亮）；棋盘落满无人连五判 `'draw'`。
- **历史栈与悔棋**：每次落子记录历史快照或移动栈，支持 `undoMove(state, steps)`（2P 退 1 步；1P 模式回退到上一次人类回合，即通常退 2 步，若 AI 尚未落子/已结束边界需安全处理）。
- **三档 AI（`chooseGomokuMove(state, difficulty, rng?)`）**：
  - 支持可选注入随机函数 `rng = Math.random`，便于确定性单元测试。
  - `easy`（萌新）：围绕已有棋子 2 格内候选点评分，能识别明显连五，但允许一定随机次优选择，容易漏掉双三/四三。
  - `medium`（进阶）：局部候选剪枝（距离已有棋子切比雪夫/曼哈顿距离 ≤ 2）+ 完整棋型评估（连五、活四、冲四、活三、眠三、活二）+ 2 层极小极大搜索；**有必赢连五必走，对方冲四/活四必堵**。
  - `hard`（高手）：候选排序剪枝 + 3~4 层 Alpha-Beta 搜索 + 单步时间预算保护（`<= 350ms`），攻防兼备且不卡主线程。

**五子棋单元测试要求**：
- 覆盖 `13×13` 与 `15×15` 初始化、横/竖/正斜/反斜 4 个方向连五胜利、6 子长连同样判胜。
- 覆盖非法落子（越界、重复落子、终局后落子）拦截。
- 覆盖满盘和棋、2P 悔棋与 1P 悔棋边界。
- 覆盖 AI：空盘首手合法性（近天元）、必杀连五必下、对手活四/冲四必堵、`hard` 难度单步耗时在合理阈值内。

### 2. React 交互棋盘：`d:\Gemini\Antigravity_projects\sry\entertain\src\games\gomoku\GomokuGame.tsx`
- 使用 `DualLayoutShell` 包裹，严禁出现整页滚动条，在 `1024×1366` 与 `1366×1024` 视口下棋盘正方形最大化居中且边缘留白舒适。
- **手绘奶油木纹棋盘**：采用精确对齐的 SVG/CSS 交叉点网格，绘制天元与星位圆点；每个交叉点触控热区合理放大、防邻格误触。
- **马卡龙棋子与反馈**：使用玩家所选主题色与冗余形状标识渲染软萌立体的马卡龙棋子；高亮**最后一手**标记；获胜时高亮 `winningLine` 连线动画。
- **二次确认落子**：读取开局参数 `confirmPlacement`（并允许在局内 HUD 或工具栏便捷切换开关）；开启时点击空点先显示半透明虚影预览，再次点击该预览点（或点击确认按钮）才正式落子，点击其他空点则改选位置。
- 接入工具栏「悔棋」（无子可悔时禁用）、「重开」、音效（`place` / `tap` / `win`）与 `GameResultOverlay`。
- **AI 回合控制**：使用带短暂拟人延时（约 `250ms`）的 `setTimeout` 触发 AI 计算，并在组件卸载、重开或悔棋时正确清理定时器防止状态竞态。

---

## 三、黑白棋（Reversi / Othello）完整实现

### 1. 纯 TS 无 DOM 引擎：`d:\Gemini\Antigravity_projects\sry\entertain\src\engines\reversi\`
创建以下模块（100% 零 DOM）：
- `d:\Gemini\Antigravity_projects\sry\entertain\src\engines\reversi\types.ts`
- `d:\Gemini\Antigravity_projects\sry\entertain\src\engines\reversi\engine.ts`
- `d:\Gemini\Antigravity_projects\sry\entertain\src\engines\reversi\ai.ts`
- `d:\Gemini\Antigravity_projects\sry\entertain\src\engines\reversi\__tests__\reversi.test.ts`

**规则与功能要求**：
- 标准 `8 × 8` 棋盘，初始中央 4 子（`(3,3)=p2, (3,4)=p1, (4,3)=p1, (4,4)=p2`，P1 先行）。
- 严格校验 8 个方向夹吃规则：必须至少翻转 1 枚对方棋子才合法；落子后同步更新 `scores: [p1Count, p2Count]`、`lastMove` 与 `lastFlipped`（被翻转的坐标列表，供 UI 播放翻转动画）。
- **自动跳过（Auto-Pass）与终局**：
  - 落子后检查下一位玩家是否有合法步；若无，检查原玩家是否也无合法步：
    - 若双方均无合法步（或棋盘已满），立即终局，按棋子多者判胜（相等判 `'draw'`）。
    - 若仅下一位无合法步，则自动跳过该玩家，保留当前回合给有子可下的一方，并在状态中记录 `passedPlayer`（用于 UI 展示「无子可下，自动跳过」提示）。
- **悔棋**：支持保存完整历史快照，2P 退 1 步；1P 模式智能回退至上一个**属于人类玩家的回合**（即使中间发生过 AI 因玩家无子可下而连走多步）。
- **三档 AI（`chooseReversiMove(state, difficulty, rng?)`）**：
  - `easy`（萌新）：从合法步中以较高概率随机或贪心选吃子数，不考虑角位与危险 X/C 位。
  - `medium`（进阶）：使用经典 `8×8` 位置权重表（四角 `+100`、紧邻角的危险 X/C 位负分、边格正分）+ 2 层极小极大搜索。
  - `hard`（高手）：4 层 Alpha-Beta 剪枝，融合**角边稳定性 + 双方行动力（合法步数量差）+ 残局阶段（剩余空格 ≤ 12）直接转为精确子数差最大化**，单步耗时 `<= 350ms`。

**黑白棋单元测试要求**：
- 覆盖标准初始 4 子与 P1 开局恰有 4 个合法落点。
- 覆盖单方向及多方向同时夹吃翻转、非法格（未夹吃、已有子）拦截。
- 覆盖一方无子可下自动 Pass、双方均无合法步提前终局、棋子数相等判平局。
- 覆盖 2P 悔棋与 1P 连走后智能悔棋恢复。
- 覆盖 AI：`medium`/`hard` 在合法角位可用时优先占角、三档在合法集内返回有效步且耗时达标。

### 2. React 交互棋盘：`d:\Gemini\Antigravity_projects\sry\entertain\src\games\reversi\ReversiGame.tsx`
- 使用 `DualLayoutShell` 包裹，实时将双方当前子数传给 `scores`，当前执子方传入 `activePlayer`。
- 手绘马卡龙 `8 × 8` 方格棋盘：
  - 合法落点显示柔和的当前玩家主题色呼吸圆点（AI 回合隐藏提示点）。
  - 棋子呈现正反双色马卡龙圆饼质感（叠加冗余图形标志），被翻转棋子（`lastFlipped`）播放 Q 弹翻转/缩放动效。
  - 出现自动跳过时通过 `banner` 展示明显友好的「XX 无子可下，跳过回合」提示。
- 接入工具栏「悔棋」「重开」、音效（`flip` / `turn` / `win`）、`GameResultOverlay` 与安全清理 AI 定时器。

---

## 四、Phase 2 明确边界（Do NOT Do）

- **禁止提前实现**：中国象棋、国际象棋（Phase 3）、套娃井字棋/步步为营/点格棋（Phase 4）、色字迷局/星阵记忆/目标凑数（Phase 5）、锦标赛系统（Phase 6）。
- 保持 `src\engines\gomoku\` 与 `src\engines\reversi\` 100% 零 DOM 依赖，不引入外部图片、字体或音频文件。
- 不要绕过或削弱现有及新增的任何测试用例。

---

## 五、开发与验证要求

> **Windows 环境提示**：请使用 `npm.cmd` 和 `npx.cmd` 执行命令。

交卷前必须在 `d:\Gemini\Antigravity_projects\sry\entertain` 亲自执行以下全部命令并确保 **0 错误、0 跳过、全部通过**：
1. `npx.cmd tsc --noEmit`
2. `npx.cmd vitest run`
3. `npm.cmd run build`

---

## 六、完成后的汇报格式（供审核）

完成后请按如下结构汇报，以便做代码审核并推进至 Phase 3：
1. **新增与修改文件清单**（含路径与职责说明）
2. **核心实现自查**：
   - Phase 1 收口优化（默认 `muted: false`、`DualLayoutShell` 升级、赛后弹窗与 `recordMatchResult` 幂等记账）完成情况
   - 五子棋与黑白棋纯 TS 引擎边界规则、3 档 AI 与交互细节说明
   - `1024×1366` / `1366×1024` 双姿势页面截图/布局验证情况
3. **验证命令原始输出摘要**：粘贴 `tsc --noEmit`、`vitest run`、`build` 的真实输出与总通过用例数
4. **已知限制或待后续阶段完善项**
