import type { AIDifficulty } from '../../types'
import type { Side } from '../board'
import type { StroopColor, StroopQuestion, StroopRule, StroopState, StroopTargetScore } from './types'

export const STROOP_COLORS: readonly StroopColor[] = ['red', 'blue', 'green', 'yellow']
export const STROOP_FREEZE_MS = 800
export const STROOP_ROUND_DELAY_MS = 420

export function generateStroopQuestion(
  round: number,
  prevRule: StroopRule | null,
  rng: () => number = Math.random,
): StroopQuestion {
  const word = STROOP_COLORS[Math.floor(rng() * STROOP_COLORS.length)]
  const inkPool = STROOP_COLORS.filter((c) => c !== word)
  const ink = inkPool[Math.floor(rng() * inkPool.length)]

  // Switch rule reliably every 3-5 rounds or randomly with ~35% chance
  const shouldSwitch =
    prevRule === null
      ? false
      : round % 4 === 1 || rng() < 0.35
  const rule: StroopRule =
    prevRule === null
      ? rng() < 0.5
        ? 'meaning'
        : 'ink'
      : shouldSwitch
        ? prevRule === 'meaning'
          ? 'ink'
          : 'meaning'
        : prevRule

  const answer = rule === 'meaning' ? word : ink
  return {
    word,
    ink,
    rule,
    answer,
    ruleSwitched: prevRule !== null && rule !== prevRule,
  }
}

export function createStroopState(
  targetScore: StroopTargetScore = 10,
  rng: () => number = Math.random,
): StroopState {
  return {
    targetScore,
    scores: [0, 0],
    round: 1,
    phase: 'playing',
    question: generateStroopQuestion(1, null, rng),
    frozenUntil: { p1: 0, p2: 0 },
    roundWinner: null,
    winner: null,
  }
}

export function submitStroopAnswer(
  state: StroopState,
  side: Side,
  color: StroopColor,
  nowMs: number,
): StroopState {
  if (state.phase !== 'playing' || state.winner) return state
  if (nowMs < state.frozenUntil[side]) return state

  if (color === state.question.answer) {
    const p1 = state.scores[0] + (side === 'p1' ? 1 : 0)
    const p2 = state.scores[1] + (side === 'p2' ? 1 : 0)
    const won = p1 >= state.targetScore || p2 >= state.targetScore
    return {
      ...state,
      scores: [p1, p2],
      phase: won ? 'finished' : 'between',
      roundWinner: side,
      winner: won ? side : null,
      frozenUntil: { p1: 0, p2: 0 },
    }
  }

  return {
    ...state,
    frozenUntil: {
      ...state.frozenUntil,
      [side]: nowMs + STROOP_FREEZE_MS,
    },
  }
}

export function advanceStroopRound(
  state: StroopState,
  rng: () => number = Math.random,
): StroopState {
  if (state.winner || state.phase !== 'between') return state
  const nextRound = state.round + 1
  return {
    ...state,
    round: nextRound,
    phase: 'playing',
    question: generateStroopQuestion(nextRound, state.question.rule, rng),
    frozenUntil: { p1: 0, p2: 0 },
    roundWinner: null,
  }
}

export function planStroopAiAttempt(
  question: StroopQuestion,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
): { readonly delayMs: number; readonly color: StroopColor } {
  const ranges: Record<AIDifficulty, { min: number; max: number; err: number }> = {
    easy: { min: 1350, max: 2100, err: 0.18 },
    medium: { min: 850, max: 1350, err: 0.09 },
    hard: { min: 500, max: 820, err: 0.03 },
  }
  const cfg = ranges[difficulty]
  const delayMs = Math.round(cfg.min + rng() * (cfg.max - cfg.min))
  const wrongPool = STROOP_COLORS.filter((c) => c !== question.answer)
  const isWrong = rng() < cfg.err
  const color = isWrong
    ? wrongPool[Math.floor(rng() * wrongPool.length)]
    : question.answer
  return { delayMs, color }
}
