import { games, gamesById } from '../../data/gamesCatalog'
import type { AIDifficulty, GameId, MatchSetup, PlayMode, TournamentConfig } from '../../types'
import type { BoardWinner } from '../board'
import type { TournamentState } from './types'

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

export function buildTournamentLineup(
  config: TournamentConfig,
  rng: () => number = Math.random,
): readonly GameId[] {
  const count = config.bestOf
  const allIds = games.map((g) => g.id)

  if (config.selection === 'random') {
    const preferred = config.category
      ? games.filter((g) => g.category === config.category).map((g) => g.id)
      : allIds
    const picked = shuffle(preferred, rng).slice(0, count)
    if (picked.length < count) {
      const used = new Set(picked)
      const fallback = shuffle(allIds.filter((id) => !used.has(id)), rng)
      picked.push(...fallback.slice(0, count - picked.length))
    }
    return picked
  }

  const deduped: GameId[] = []
  const seen = new Set<GameId>()
  for (const id of config.lineup) {
    if (id in gamesById && !seen.has(id)) {
      seen.add(id)
      deduped.push(id)
      if (deduped.length === count) break
    }
  }
  if (deduped.length < count) {
    const rest = shuffle(allIds.filter((id) => !seen.has(id)), rng)
    deduped.push(...rest.slice(0, count - deduped.length))
  }
  return deduped
}

export function createTournament(
  config: TournamentConfig,
  rng: () => number = Math.random,
): TournamentState {
  const lineup = buildTournamentLineup(config, rng)
  return {
    bestOf: config.bestOf,
    winsNeeded: config.bestOf === 3 ? 2 : 3,
    lineup,
    currentIndex: 0,
    scores: [0, 0],
    results: [],
    lastMatchWasDraw: false,
    status: 'intermission',
    champion: null,
  }
}

export function startTournamentMatch(state: TournamentState): TournamentState {
  if (state.status !== 'intermission') return state
  return {
    ...state,
    lastMatchWasDraw: false,
    status: 'playing',
  }
}

export function recordTournamentResult(
  state: TournamentState,
  winner: NonNullable<BoardWinner>,
): TournamentState {
  if (state.status === 'champion') return state
  const gameId = state.lineup[state.currentIndex]
  const results = [...state.results, { matchIndex: state.currentIndex, gameId, winner }]

  if (winner === 'draw') {
    return {
      ...state,
      results,
      lastMatchWasDraw: true,
      status: 'intermission',
    }
  }

  const p1 = state.scores[0] + (winner === 'p1' ? 1 : 0)
  const p2 = state.scores[1] + (winner === 'p2' ? 1 : 0)
  const scores: readonly [number, number] = [p1, p2]
  if (p1 >= state.winsNeeded || p2 >= state.winsNeeded) {
    return {
      ...state,
      scores,
      results,
      lastMatchWasDraw: false,
      status: 'champion',
      champion: winner,
    }
  }

  return {
    ...state,
    scores,
    results,
    currentIndex: Math.min(state.lineup.length - 1, state.currentIndex + 1),
    lastMatchWasDraw: false,
    status: 'intermission',
  }
}

export function buildTournamentMatchSetup(
  state: TournamentState,
  mode: PlayMode,
  difficulty: AIDifficulty,
): MatchSetup {
  const game = gamesById[state.lineup[state.currentIndex]]
  const options = Object.fromEntries(game.options.map((opt) => [opt.key, opt.defaultValue]))
  return { game, options, mode, difficulty }
}
