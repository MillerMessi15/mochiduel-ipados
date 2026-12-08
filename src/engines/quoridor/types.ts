import type { BoardWinner, Coord, Side } from '../board'

export type QuoridorSize = 7 | 9
export type WallOrientation = 'h' | 'v'

export interface QuoridorWall {
  readonly row: number
  readonly col: number
  readonly orientation: WallOrientation
}

export type QuoridorMove =
  | { readonly kind: 'pawn'; readonly to: Coord }
  | { readonly kind: 'wall'; readonly wall: QuoridorWall }

export interface QuoridorPosition {
  readonly size: QuoridorSize
  readonly pawns: {
    readonly p1: Coord
    readonly p2: Coord
  }
  readonly walls: readonly QuoridorWall[]
  readonly wallsLeft: {
    readonly p1: number
    readonly p2: number
  }
  readonly turn: Side
  readonly moveCount: number
  readonly lastMove: QuoridorMove | null
  readonly winner: BoardWinner
}

export interface QuoridorState extends QuoridorPosition {
  readonly history: readonly QuoridorPosition[]
}
