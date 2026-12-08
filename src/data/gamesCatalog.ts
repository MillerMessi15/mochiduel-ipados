import type { GameCategory, GameId, GameMeta, GameOptionSchema } from '../types'

export const categories: Record<GameCategory, string> = {
  classic: '传统棋艺',
  strategy: '趣味策略',
  realtime: '实时脑力',
}

function option(key: string, label: string, defaultValue: string, choices: Record<string, string>): GameOptionSchema {
  return { key, label, defaultValue, choices: Object.entries(choices).map(([value, label]) => ({ value, label })) }
}

export const gamesById = {
  gomoku: {
    id: 'gomoku', category: 'classic', name: '五子棋', subtitle: '连起五颗棋子，守住自己的路。',
    duration: '约 5–12 分钟', tags: ['回合制', '支持悔棋'],
    options: [option('boardSize', '棋盘', '15', { 13: '13×13 快速盘', 15: '15×15 标准盘' })],
    ruleCard: {
      rules: ['P1 执深色子先行，双方轮流在空交叉点落子。', '自由五子棋没有禁手，横、竖、斜都可连线。', '默认直接落子，可启用二次确认；双人悔一步，人机悔两步。'],
      tip: '留意最后一手和两头都能延伸的空位。',
      victory: '先连成 5 枚或以上同色棋子即胜；盘满无人连五则和棋。',
    },
  },
  xiangqi: {
    id: 'xiangqi', category: 'classic', name: '中国象棋', subtitle: '越过楚河，阵前走一手妙棋。',
    duration: '约 10–25 分钟', tags: ['回合制', '支持悔棋', '支持提和'], options: [],
    ruleCard: {
      rules: ['将帅在九宫直走一格，仕士在九宫斜走一格；相象走田、不过河、不能塞象眼。', '车直走，马走日且不能蹩腿；炮平走像车，吃子须恰隔一子；兵卒向前一格，过河可横走。', '将帅不能照面，走完也不能让己方将帅受攻。'],
      tip: '将军要先应将；被吃棋子会收纳在玩家旁，可悔棋或双方同意提和。',
      victory: '让对方无合法走法就获胜，无论是绝杀还是困毙。',
    },
  },
  reversi: {
    id: 'reversi', category: 'classic', name: '黑白棋', subtitle: '翻个面，整排棋子换阵营。',
    duration: '约 5–12 分钟', tags: ['回合制', '支持悔棋'], options: [],
    ruleCard: {
      rules: ['8×8 棋盘中央交叉摆 4 子，双方轮流落子。', '横、竖或斜向必须夹住至少一枚对方棋子，将所有被夹的棋子翻为己色。', '没有合法落点时自动跳过回合。'],
      tip: '圆点提示合法落点，角上的棋子无法被翻走。',
      victory: '盘满或双方均不能走时结算，棋子多者胜，相等则平局。',
    },
  },
  chess: {
    id: 'chess', category: 'classic', name: '国际象棋', subtitle: '调动六种棋子，围住对手的王。',
    duration: '约 15–35 分钟', tags: ['回合制', '支持悔棋', '支持提和'], options: [],
    ruleCard: {
      rules: ['白方先行，双方轮流按王、后、车、象、马、兵各自走法行动，走完己王必须安全。', '王车未动且中间无子时可易位，王不能在被将军时易位，也不能经过或抵达受攻格。', '邻兵走两格后可立即斜吃过路兵；兵到对侧底线升变为后、车、象或马。'],
      tip: '选中棋子可查看合法落点，被将军时须先解围。',
      victory: '将死获胜；逼和、子力不足、三次重复局面、连续 50 步无吃子且无兵移动均可判和，也可双方提和。',
    },
  },
  gobblet: {
    id: 'gobblet', category: 'strategy', name: '套娃井字棋', subtitle: '小麻薯藏进大麻薯，三连随时反转。',
    duration: '约 3–8 分钟', tags: ['回合制', '覆盖反转'], options: [],
    ruleCard: {
      rules: ['3×3 棋盘，每人大小中三种棋子各 2 枚。', '从待命区放一枚，或移动自己场上最上层的棋子；移动不能放回原位。', '可落在空格，或罩住严格更小的棋子，无论敌我。'],
      tip: '挪走上层棋子会露出下方。若露出对手三连且己方落点也成三连，移动方胜；否则对手胜。',
      victory: '先将 3 枚可见己方棋子连成一线即胜；棋盘栈与行棋方相同的状态出现 3 次判和。',
    },
  },
  quoridor: {
    id: 'quoridor', category: 'strategy', name: '步步为营', subtitle: '摆下一块墙，从缝隙里找到近路。',
    duration: '约 3–6 分钟', tags: ['回合制', '挡板博弈'],
    options: [option('boardSize', '棋盘', '7', { 7: '7×7 · 每人 6 墙', 9: '9×9 · 每人 10 墙' })],
    ruleCard: {
      rules: ['双方从各自底边中央出发，每回合择一走棋或放墙。', '上下左右走一格，不可穿墙；正面对贴可跳过对手，背后有墙或到边界时可向未受阻的一侧斜跳。', '墙跨两条格边，不可越界、重叠、十字交叉或封死任一方通路。'],
      tip: '7×7 每人 6 块墙，9×9 每人 10 块墙。',
      victory: '先到达对方起始底边的任意一格即胜。',
    },
  },
  'dots-and-boxes': {
    id: 'dots-and-boxes', category: 'strategy', name: '点格棋', subtitle: '补上最后一条边，把方格盖上章。',
    duration: '约 3–10 分钟', tags: ['回合制', '连击得分'],
    options: [option('boardSize', '棋盘', '4', { 4: '4×4 方格', 5: '5×5 方格' })],
    ruleCard: {
      rules: ['轮流连接相邻两点之间的一条空边。', '封住一个 1×1 方格就盖上萌宠印章并得 1 分，一条边封两格得 2 分。', '封格后继续连一条边，直到未封出新格再换人。'],
      tip: '补第三条边前，看看会不会把封格机会送给对手。',
      victory: '所有边连完后分高者胜，分数相同则平局。',
    },
  },
  stroop: {
    id: 'stroop', category: 'realtime', name: '色字迷局', subtitle: '看清指令，分辨字义和墨色。',
    duration: '约 2–5 分钟', tags: ['多点竞速', '反应挑战'],
    options: [option('targetScore', '目标分', '10', { 7: '7 分', 10: '10 分', 15: '15 分' })],
    ruleCard: {
      rules: ['双方看同一张字义与墨色冲突的字卡，按「点字义」或「点字色」选择红蓝绿黄。', '先答对的一方得 1 分，0.4 秒后进入下一题。', '答错者冻结 800ms，对手仍可继续抢答。'],
      tip: '蓝墨写「红」，点字义选红，点字色选蓝。留意每 3–5 题的切换提醒。',
      victory: '先达到所选目标分即胜，默认 10 分，可选 7、10 或 15 分。',
    },
  },
  'mirror-memory': {
    id: 'mirror-memory', category: 'realtime', name: '星阵记忆复刻', subtitle: '星光熄灭后，把记住的星星点亮。',
    duration: '约 2–5 分钟', tags: ['多点竞速', '记忆挑战'], options: [],
    ruleCard: {
      rules: ['先看同一片星阵：前两轮 4×4、4–5 星、1.6 秒；后续 4×4 亮 6 星或 5×5 亮 6–7 星，观察 2 秒。', '星阵熄灭后，在各自网格点击复刻刚才亮过的星格。', '点错触发 400ms 冷却，率先 100% 无误复刻者赢得该轮 1 分。'],
      tip: '试着记住星星排成的轮廓。',
      victory: '五局三胜，先拿到 3 分即胜。',
    },
  },
  'target-sum': {
    id: 'target-sum', category: 'realtime', name: '目标凑数对决', subtitle: '挑两三块数字曲奇，凑出刚好的和。',
    duration: '约 3–7 分钟', tags: ['多点竞速', '心算挑战'],
    options: [option('targetRounds', '目标胜轮', '5', { 5: '5 轮', 7: '7 轮' })],
    ruleCard: {
      rules: ['双方看同一目标和 4×4 曲奇盘，数字为 1–12，每盘至少有一组合法解。', '选择 2–3 枚曲奇凑目标，再点已选曲奇可取消。', '恰好凑齐立刻赢本轮；超过目标时 350ms 后清空所选。'],
      tip: '先算差值，再找能补足差值的曲奇。',
      victory: '先赢到所选轮数的一方获胜，默认 5 轮，可选 5 或 7 轮。',
    },
  },
} satisfies Record<GameId, GameMeta>

export const games: readonly GameMeta[] = Object.values(gamesById)
