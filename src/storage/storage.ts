import {
  aiDifficulties, colorThemeIds, gameIds, mascotIds, matchWinners, playModes, postures,
  type AppSettings, type GameStats, type MatchRecord, type PersistedState, type PlayerProfile, type Players,
} from '../types'

const storageKey = 'mochiduel.v1'
const historyLimit = 20

function emptyStats(): PersistedState['stats'] {
  return Object.fromEntries(gameIds.map((id) => [id, {
    total: 0, p1Wins: 0, p2Wins: 0, draws: 0, aiWins: 0,
  } satisfies GameStats])) as PersistedState['stats']
}

function defaultState(): PersistedState {
  return {
    version: 1,
    players: [
      { nickname: '麻薯一号', mascotId: 'bear', colorThemeId: 'strawberry' },
      { nickname: '麻薯二号', mascotId: 'cat', colorThemeId: 'mint' },
    ],
    settings: { posture: 'face-to-face', muted: false, playMode: 'pvp', aiDifficulty: 'medium', gomokuConfirmPlacement: false },
    stats: emptyStats(),
    history: [],
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isOneOf<T extends string>(value: unknown, values: readonly T[]): value is T {
  return typeof value === 'string' && (values as readonly string[]).includes(value)
}

function isProfile(value: unknown): value is PlayerProfile {
  return object(value) && typeof value.nickname === 'string' && value.nickname.trim().length > 0
    && isOneOf(value.mascotId, mascotIds) && isOneOf(value.colorThemeId, colorThemeIds)
}

function isSettings(value: unknown): value is AppSettings {
  return object(value) && isOneOf(value.posture, postures) && typeof value.muted === 'boolean'
    && isOneOf(value.playMode, playModes) && isOneOf(value.aiDifficulty, aiDifficulties)
    && typeof value.gomokuConfirmPlacement === 'boolean'
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isStats(value: unknown): value is GameStats {
  return object(value) && isCount(value.total) && isCount(value.p1Wins) && isCount(value.p2Wins)
    && isCount(value.draws) && isCount(value.aiWins)
    && value.total === value.p1Wins + value.p2Wins + value.draws + value.aiWins
}

function isMatch(value: unknown): value is MatchRecord {
  return object(value) && typeof value.id === 'string' && value.id.length > 0
    && typeof value.playedAt === 'string' && Number.isFinite(Date.parse(value.playedAt))
    && isOneOf(value.gameId, gameIds) && isOneOf(value.mode, playModes)
    && isOneOf(value.winner, matchWinners) && typeof value.tournament === 'boolean'
    && (value.mode === 'pvp' ? value.winner !== 'ai' : value.winner !== 'p2')
}

function isState(value: unknown): value is PersistedState {
  if (!object(value) || value.version !== 1 || !Array.isArray(value.players) || value.players.length !== 2
    || !isProfile(value.players[0]) || !isProfile(value.players[1]) || !isSettings(value.settings)
    || !object(value.stats) || !Array.isArray(value.history) || !value.history.every(isMatch)) return false
  const stats = value.stats
  return gameIds.every((id) => isStats(stats[id]))
}

function distinctPlayers([first, second]: Players): Players {
  const replacement = colorThemeIds.find((color) => color !== first.colorThemeId) ?? 'mint'
  return [{ ...first }, {
    ...second, colorThemeId: second.colorThemeId === first.colorThemeId ? replacement : second.colorThemeId,
  }]
}

function normalize(state: PersistedState): PersistedState {
  return { ...state, players: distinctPlayers(state.players), history: state.history.slice(0, historyLimit) }
}

let snapshot = defaultState()
let pendingWrite = false

export function loadState(): PersistedState {
  if (!pendingWrite) {
    try {
      const raw = globalThis.localStorage.getItem(storageKey)
      const parsed: unknown = raw === null ? null : JSON.parse(raw)
      snapshot = isState(parsed) ? normalize(parsed) : defaultState()
    } catch (error) {
      if (error instanceof SyntaxError) snapshot = defaultState()
    }
  }
  return JSON.parse(JSON.stringify(snapshot)) as PersistedState
}

export function saveState(state: PersistedState): PersistedState {
  snapshot = isState(state) ? normalize(state) : defaultState()
  try {
    globalThis.localStorage.setItem(storageKey, JSON.stringify(snapshot))
    pendingWrite = false
  } catch {
    pendingWrite = true
  }
  return loadState()
}

export function updatePlayers(players: Players): PersistedState {
  return saveState({ ...loadState(), players })
}

export function updateSettings(settings: Partial<AppSettings>): PersistedState {
  const state = loadState()
  return saveState({ ...state, settings: { ...state.settings, ...settings } })
}

export function recordMatchResult(match: MatchRecord): PersistedState {
  const state = loadState()
  if (!isMatch(match) || state.history.some(({ id }) => id === match.id)) return state
  const totals = state.stats[match.gameId]
  const field = { p1: 'p1Wins', p2: 'p2Wins', draw: 'draws', ai: 'aiWins' } as const
  totals.total++
  totals[field[match.winner]]++
  return saveState({ ...state, history: [match, ...state.history] })
}

export function clearHistory(): PersistedState {
  return saveState({ ...loadState(), stats: emptyStats(), history: [] })
}

export function resetAll(): PersistedState {
  snapshot = defaultState()
  try {
    globalThis.localStorage.removeItem(storageKey)
    pendingWrite = false
  } catch {
    pendingWrite = true
  }
  return loadState()
}
