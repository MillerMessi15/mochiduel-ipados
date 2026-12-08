import type { BoardWinner, Coord, Side, Stone } from '../board'

export interface ReversiPosition {
  board: readonly Stone[]
  turn: Side
  scores: readonly [p1: number, p2: number]
  moveCount: number
  lastMove: Coord | null
  lastFlipped: readonly Coord[]
  passedPlayer: Side | null
  winner: BoardWinner
}

export interface ReversiState extends ReversiPosition {
  history: readonly ReversiPosition[]
}
