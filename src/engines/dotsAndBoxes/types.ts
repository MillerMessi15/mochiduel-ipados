import type { BoardWinner, Side } from '../board'

export type DotsBoxSize = 4 | 5
export type EdgeKind = 'h' | 'v'

export interface DotsMove {
  readonly kind: EdgeKind
  readonly row: number
  readonly col: number
}

export interface DotsPosition {
  readonly boxSize: DotsBoxSize
  readonly hEdges: readonly (Side | null)[]
  readonly vEdges: readonly (Side | null)[]
  readonly boxes: readonly (Side | null)[]
  readonly scores: readonly [number, number]
  readonly turn: Side
  readonly moveCount: number
  readonly lastMove: DotsMove | null
  readonly lastClosedBoxes: readonly number[]
  readonly winner: BoardWinner
}

export interface DotsState extends DotsPosition {
  readonly history: readonly DotsPosition[]
}
