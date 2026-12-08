import type { BoardWinner, Side } from '../board'

export type ChessPieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn'
export type PromotionPiece = 'queen' | 'rook' | 'bishop' | 'knight'

export interface ChessPiece {
  readonly side: Side
  readonly type: ChessPieceType
}

export interface ChessMove {
  readonly from: number
  readonly to: number
  readonly promotion?: PromotionPiece
}

export interface CastlingRights {
  readonly p1K: boolean
  readonly p1Q: boolean
  readonly p2K: boolean
  readonly p2Q: boolean
}

export type ChessEndReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient'
  | 'fifty-move'
  | 'repetition'
  | 'agreement'
  | null

export interface ChessPosition {
  readonly board: readonly (ChessPiece | null)[]
  readonly turn: Side
  readonly castling: CastlingRights
  readonly enPassant: number | null
  readonly halfMoveClock: number
  readonly moveCount: number
  readonly lastMove: ChessMove | null
  readonly inCheck: boolean
  readonly winner: BoardWinner
  readonly endReason: ChessEndReason
  readonly captured: {
    readonly p1: readonly ChessPieceType[]
    readonly p2: readonly ChessPieceType[]
  }
  readonly positionCounts: Readonly<Record<string, number>>
}

export interface ChessState extends ChessPosition {
  readonly history: readonly ChessPosition[]
}
