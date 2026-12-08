import type { AIDifficulty } from '../../types'
import type { Side } from '../board'
import type { TargetSumRounds, TargetSumState } from './types'

export const TARGET_OVERSHOOT_MS = 350

export function findTargetSumSolution(
  tiles: readonly number[],
  target: number,
): readonly number[] | null {
  const n = tiles.length
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (tiles[i] + tiles[j] === target) return [i, j]
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        if (tiles[i] + tiles[j] + tiles[k] === target) return [i, j, k]
      }
    }
  }
  return null
}

export function generateTargetSumPuzzle(
  rng: () => number = Math.random,
): { readonly tiles: readonly number[]; readonly target: number } {
  for (let attempt = 0; attempt < 20; attempt++) {
    const tiles = Array.from({ length: 16 }, () => 1 + Math.floor(rng() * 12))
    const pool = Array.from({ length: 16 }, (_, i) => i)
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      const tmp = pool[i]
      pool[i] = pool[j]
      pool[j] = tmp
    }
    const count = rng() < 0.45 ? 2 : 3
    const chosen = pool.slice(0, count)
    const sum = chosen.reduce((acc, idx) => acc + tiles[idx], 0)
    if (sum >= 13) return { tiles, target: sum }
  }
  // Deterministic fallback guaranteed solvable and >= 13
  const fallback = [3, 5, 7, 9, 4, 6, 8, 11, 2, 10, 12, 1, 5, 7, 8, 6]
  return { tiles: fallback, target: 19 }
}

export function createTargetSumState(
  targetRounds: TargetSumRounds = 5,
  rng: () => number = Math.random,
): TargetSumState {
  const { tiles, target } = generateTargetSumPuzzle(rng)
  return {
    targetRounds,
    scores: [0, 0],
    round: 1,
    phase: 'playing',
    tiles,
    target,
    selected: { p1: [], p2: [] },
    overshootUntil: { p1: 0, p2: 0 },
    roundWinner: null,
    winner: null,
  }
}

export function toggleTargetTile(
  state: TargetSumState,
  side: Side,
  tileIndex: number,
  nowMs: number,
): TargetSumState {
  if (state.phase !== 'playing' || state.winner) return state
  if (nowMs < state.overshootUntil[side]) return state
  if (tileIndex < 0 || tileIndex >= state.tiles.length) return state

  const prev = state.selected[side]
  if (prev.includes(tileIndex)) {
    return {
      ...state,
      selected: { ...state.selected, [side]: prev.filter((i) => i !== tileIndex) },
    }
  }

  const nextSelected = [...prev, tileIndex]
  const sum = nextSelected.reduce((acc, idx) => acc + state.tiles[idx], 0)

  if (sum === state.target && nextSelected.length >= 2) {
    const p1 = state.scores[0] + (side === 'p1' ? 1 : 0)
    const p2 = state.scores[1] + (side === 'p2' ? 1 : 0)
    const won = p1 >= state.targetRounds || p2 >= state.targetRounds
    return {
      ...state,
      scores: [p1, p2],
      selected: { ...state.selected, [side]: nextSelected },
      phase: won ? 'finished' : 'between',
      roundWinner: side,
      winner: won ? side : null,
      overshootUntil: { p1: 0, p2: 0 },
    }
  }

  // Overshoot if sum exceeds target OR already picked 3 tiles without matching
  if (sum > state.target || nextSelected.length >= 3) {
    return {
      ...state,
      selected: { ...state.selected, [side]: nextSelected },
      overshootUntil: { ...state.overshootUntil, [side]: nowMs + TARGET_OVERSHOOT_MS },
    }
  }

  return {
    ...state,
    selected: { ...state.selected, [side]: nextSelected },
  }
}

export function clearTargetOvershoot(state: TargetSumState, side: Side): TargetSumState {
  if (state.overshootUntil[side] === 0 && state.selected[side].length === 0) return state
  return {
    ...state,
    selected: { ...state.selected, [side]: [] },
    overshootUntil: { ...state.overshootUntil, [side]: 0 },
  }
}

export function advanceTargetSumRound(
  state: TargetSumState,
  rng: () => number = Math.random,
): TargetSumState {
  if (state.winner || state.phase !== 'between') return state
  const { tiles, target } = generateTargetSumPuzzle(rng)
  return {
    ...state,
    round: state.round + 1,
    phase: 'playing',
    tiles,
    target,
    selected: { p1: [], p2: [] },
    overshootUntil: { p1: 0, p2: 0 },
    roundWinner: null,
  }
}

export function planTargetSumAi(
  tiles: readonly number[],
  target: number,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
): { readonly thinkMs: number; readonly stepMs: number; readonly solution: readonly number[] } | null {
  const solution = findTargetSumSolution(tiles, target)
  if (!solution) return null
  const cfg: Record<AIDifficulty, { think: number; step: number }> = {
    easy: { think: 1200, step: 550 },
    medium: { think: 750, step: 380 },
    hard: { think: 450, step: 240 },
  }
  const { think, step } = cfg[difficulty]
  const jitter = Math.round((rng() - 0.5) * 140)
  return {
    thinkMs: Math.max(200, think + jitter),
    stepMs: step,
    solution,
  }
}
