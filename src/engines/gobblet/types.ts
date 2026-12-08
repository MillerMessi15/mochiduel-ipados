import type { BoardWinner, Side } from '../board'

export type GobbletSize = 1 | 2 | 3

export interface GobbletPiece {
  readonly side: Side
  readonly size: GobbletSize
}

export type GobbletReserve = {
  readonly 1: number
  readonly 2: number
  readonly 3: number
}

export type GobbletMove =
  | { readonly kind: 'place'; readonly size: GobbletSize; readonly to: number }
  | { readonly kind: 'move'; readonly from: number; readonly to: number }

export type GobbletEndReason = 'three-in-a-row' | 'uncover-loss' | 'repetition' | null

export interface GobbletPosition {
  readonly cells: readonly (readonly GobbletPiece[])[]
  readonly reserves: {
    readonly p1: GobbletReserve
    readonly p2: GobbletReserve
  }
  readonly turn: Side
  readonly moveCount: number
  readonly lastMove: GobbletMove | null
  readonly winner: BoardWinner
  readonly winningLine: readonly number[]
  readonly endReason: GobbletEndReason
  readonly positionCounts: Readonly<Record<string, number>>
}

export interface GobbletState extends GobbletPosition {
  readonly history: readonly GobbletPosition[]
}
