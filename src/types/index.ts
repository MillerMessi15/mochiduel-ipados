export const gameIds = [
  'gomoku', 'xiangqi', 'reversi', 'chess', 'gobblet', 'quoridor',
  'dots-and-boxes', 'stroop', 'mirror-memory', 'target-sum',
] as const

export const mascotIds = ['bear', 'cat', 'rabbit', 'shiba', 'chick', 'cloud'] as const
export const colorThemeIds = ['strawberry', 'mint', 'peach', 'taro', 'lemon'] as const
export const postures = ['face-to-face', 'side-by-side'] as const
export const playModes = ['pvp', 'ai'] as const
export const aiDifficulties = ['easy', 'medium', 'hard'] as const
export const matchWinners = ['p1', 'p2', 'draw', 'ai'] as const

export type GameId = typeof gameIds[number]
export type GameCategory = 'classic' | 'strategy' | 'realtime'
export type LayoutPosture = typeof postures[number]
export type PlayMode = typeof playModes[number]
export type AIDifficulty = typeof aiDifficulties[number]
export type MascotId = typeof mascotIds[number]
export type ColorThemeId = typeof colorThemeIds[number]
export type MatchWinner = typeof matchWinners[number]

export interface PlayerProfile {
  nickname: string
  mascotId: MascotId
  colorThemeId: ColorThemeId
}
export type Players = readonly [PlayerProfile, PlayerProfile]

export interface GameOptionSchema {
  key: string
  label: string
  defaultValue: string
  choices: readonly { value: string; label: string }[]
}
export interface RuleCardContent {
  rules: readonly [string, string, string]
  tip: string
  victory: string
}
export interface GameMeta {
  id: GameId
  category: GameCategory
  name: string
  subtitle: string
  duration: string
  tags: readonly string[]
  options: readonly GameOptionSchema[]
  ruleCard: RuleCardContent
}
export interface GameStats {
  total: number
  p1Wins: number
  p2Wins: number
  draws: number
  aiWins: number
}
export interface MatchRecord {
  id: string
  playedAt: string
  gameId: GameId
  mode: PlayMode
  winner: MatchWinner
  tournament: boolean
}
export interface AppSettings {
  posture: LayoutPosture
  muted: boolean
  playMode: PlayMode
  aiDifficulty: AIDifficulty
  gomokuConfirmPlacement: boolean
}
export interface PersistedState {
  version: 1
  players: Players
  settings: AppSettings
  stats: Record<GameId, GameStats>
  history: MatchRecord[]
}
export interface MatchSetup {
  game: GameMeta
  options: Readonly<Record<string, string>>
  mode: PlayMode
  difficulty: AIDifficulty
}
export type TournamentConfig = { bestOf: 3 | 5 } & (
  | { selection: 'random'; category?: GameCategory }
  | { selection: 'custom'; lineup: readonly GameId[] }
)
