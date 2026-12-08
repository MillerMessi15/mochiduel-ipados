import type { AIDifficulty } from '../../types'
import type { Side } from '../board'
import type { MirrorGridSize, MirrorMemoryState } from './types'

export const MIRROR_COOLDOWN_MS = 400

export function generateMirrorRound(
  round: number,
  rng: () => number = Math.random,
): { readonly gridSize: MirrorGridSize; readonly targets: readonly number[]; readonly revealMs: number } {
  let gridSize: MirrorGridSize = 4
  let starCount = 4
  let revealMs = 1600

  if (round === 2) {
    gridSize = 4
    starCount = 5
    revealMs = 1600
  } else if (round === 3) {
    gridSize = 4
    starCount = 6
    revealMs = 2000
  } else if (round === 4) {
    gridSize = 5
    starCount = 6
    revealMs = 2000
  } else if (round >= 5) {
    gridSize = 5
    starCount = 7
    revealMs = 2000
  }

  const total = gridSize * gridSize
  const pool = Array.from({ length: total }, (_, idx) => idx)
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = pool[i]
    pool[i] = pool[j]
    pool[j] = tmp
  }
  const targets = pool.slice(0, starCount).sort((a, b) => a - b)
  return { gridSize, targets, revealMs }
}

export function createMirrorMemoryState(
  targetWins = 3,
  rng: () => number = Math.random,
): MirrorMemoryState {
  const { gridSize, targets, revealMs } = generateMirrorRound(1, rng)
  return {
    targetWins,
    scores: [0, 0],
    round: 1,
    phase: 'reveal',
    gridSize,
    targets,
    revealMs,
    found: { p1: [], p2: [] },
    cooldownUntil: { p1: 0, p2: 0 },
    wrongCell: { p1: null, p2: null },
    roundWinner: null,
    winner: null,
  }
}

export function startMirrorRecall(state: MirrorMemoryState): MirrorMemoryState {
  if (state.phase !== 'reveal') return state
  return { ...state, phase: 'recall' }
}

export function tapMirrorCell(
  state: MirrorMemoryState,
  side: Side,
  cellIndex: number,
  nowMs: number,
): MirrorMemoryState {
  if (state.phase !== 'recall' || state.winner) return state
  if (nowMs < state.cooldownUntil[side]) return state
  const totalCells = state.gridSize * state.gridSize
  if (cellIndex < 0 || cellIndex >= totalCells) return state
  if (state.found[side].includes(cellIndex)) return state

  if (state.targets.includes(cellIndex)) {
    const nextSideFound = [...state.found[side], cellIndex]
    const completed = nextSideFound.length === state.targets.length
    if (!completed) {
      return {
        ...state,
        found: { ...state.found, [side]: nextSideFound },
        wrongCell: { ...state.wrongCell, [side]: null },
      }
    }
    const p1 = state.scores[0] + (side === 'p1' ? 1 : 0)
    const p2 = state.scores[1] + (side === 'p2' ? 1 : 0)
    const won = p1 >= state.targetWins || p2 >= state.targetWins
    return {
      ...state,
      scores: [p1, p2],
      found: { ...state.found, [side]: nextSideFound },
      wrongCell: { ...state.wrongCell, [side]: null },
      phase: won ? 'finished' : 'between',
      roundWinner: side,
      winner: won ? side : null,
    }
  }

  return {
    ...state,
    cooldownUntil: { ...state.cooldownUntil, [side]: nowMs + MIRROR_COOLDOWN_MS },
    wrongCell: { ...state.wrongCell, [side]: cellIndex },
  }
}

export function advanceMirrorRound(
  state: MirrorMemoryState,
  rng: () => number = Math.random,
): MirrorMemoryState {
  if (state.winner || state.phase !== 'between') return state
  const nextRound = state.round + 1
  const { gridSize, targets, revealMs } = generateMirrorRound(nextRound, rng)
  return {
    ...state,
    round: nextRound,
    phase: 'reveal',
    gridSize,
    targets,
    revealMs,
    found: { p1: [], p2: [] },
    cooldownUntil: { p1: 0, p2: 0 },
    wrongCell: { p1: null, p2: null },
    roundWinner: null,
  }
}

export function planMirrorAiStep(
  state: MirrorMemoryState,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
): { readonly delayMs: number; readonly cellIndex: number } | null {
  if (state.phase !== 'recall' || state.winner) return null
  const remainingTargets = state.targets.filter((idx) => !state.found.p2.includes(idx))
  if (!remainingTargets.length) return null

  const cfg: Record<AIDifficulty, { base: number; jitter: number; err: number }> = {
    easy: { base: 520, jitter: 160, err: 0.2 },
    medium: { base: 360, jitter: 110, err: 0.1 },
    hard: { base: 230, jitter: 70, err: 0.03 },
  }
  const { base, jitter, err } = cfg[difficulty]
  const delayMs = Math.round(base + (rng() - 0.5) * jitter)

  const totalCells = state.gridSize * state.gridSize
  const decoys = Array.from({ length: totalCells }, (_, i) => i).filter(
    (idx) => !state.targets.includes(idx),
  )

  if (decoys.length && rng() < err) {
    return {
      delayMs,
      cellIndex: decoys[Math.floor(rng() * decoys.length)],
    }
  }
  return {
    delayMs,
    cellIndex: remainingTargets[Math.floor(rng() * remainingTargets.length)],
  }
}
