import type { BoardWinner, Side } from '../board'

export type XiangqiPieceType =
  | 'general'
  | 'advisor'
  | 'elephant'
  | 'horse'
  | 'chariot'
  | 'cannon'
  | 'soldier'

export interface XiangqiPiece {
  readonly side: Side
  readonly type: XiangqiPieceType
}

export interface XiangqiMove {
  readonly from: number
  readonly to: number
}

export type XiangqiEndReason = 'checkmate' | 'stalemate' | 'agreement' | null

export interface XiangqiPosition {
  readonly board: readonly (XiangqiPiece | null)[]
  readonly turn: Side
  readonly moveCount: number
  readonly lastMove: XiangqiMove | null
  readonly inCheck: boolean
  readonly winner: BoardWinner
  readonly endReason: XiangqiEndReason
  readonly captured: {
    readonly p1: readonly XiangqiPieceType[]
    readonly p2: readonly XiangqiPieceType[]
  }
}

export interface XiangqiState extends XiangqiPosition {
  readonly history: readonly XiangqiPosition[]
}
