import type { Side } from '../board'

export type TargetSumRounds = 5 | 7

export interface TargetSumState {
  readonly targetRounds: TargetSumRounds
  readonly scores: readonly [number, number]
  readonly round: number
  readonly phase: 'playing' | 'between' | 'finished'
  readonly tiles: readonly number[]
  readonly target: number
  readonly selected: {
    readonly p1: readonly number[]
    readonly p2: readonly number[]
  }
  readonly overshootUntil: {
    readonly p1: number
    readonly p2: number
  }
  readonly roundWinner: Side | null
  readonly winner: Side | null
}
