import type { GameId } from '../../types'
import type { BoardWinner, Side } from '../board'

export type TournamentBestOf = 3 | 5

export interface TournamentMatchResult {
  readonly matchIndex: number
  readonly gameId: GameId
  readonly winner: NonNullable<BoardWinner>
}

export interface TournamentState {
  readonly bestOf: TournamentBestOf
  readonly winsNeeded: 2 | 3
  readonly lineup: readonly GameId[]
  readonly currentIndex: number
  readonly scores: readonly [number, number]
  readonly results: readonly TournamentMatchResult[]
  readonly lastMatchWasDraw: boolean
  readonly status: 'intermission' | 'playing' | 'champion'
  readonly champion: Side | null
}
