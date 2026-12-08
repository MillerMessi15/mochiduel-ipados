import type { Side } from '../board'

export type MirrorGridSize = 4 | 5
export type MirrorPhase = 'reveal' | 'recall' | 'between' | 'finished'

export interface MirrorMemoryState {
  readonly targetWins: number
  readonly scores: readonly [number, number]
  readonly round: number
  readonly phase: MirrorPhase
  readonly gridSize: MirrorGridSize
  readonly targets: readonly number[]
  readonly revealMs: number
  readonly found: {
    readonly p1: readonly number[]
    readonly p2: readonly number[]
  }
  readonly cooldownUntil: {
    readonly p1: number
    readonly p2: number
  }
  readonly wrongCell: {
    readonly p1: number | null
    readonly p2: number | null
  }
  readonly roundWinner: Side | null
  readonly winner: Side | null
}
