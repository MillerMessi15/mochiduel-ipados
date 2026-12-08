import type { BoardWinner, Coord, Side, Stone } from '../board'

export type GomokuSize = 13 | 15

export interface GomokuPosition {
  boardSize: GomokuSize
  board: readonly Stone[]
  turn: Side
  moveCount: number
  lastMove: Coord | null
  winner: BoardWinner
  winningLine: readonly Coord[]
}

export interface GomokuState extends GomokuPosition {
  history: readonly GomokuPosition[]
}
