import type { Side } from '../board'

export type StroopColor = 'red' | 'blue' | 'green' | 'yellow'
export type StroopRule = 'meaning' | 'ink'
export type StroopTargetScore = 7 | 10 | 15

export interface StroopQuestion {
  readonly word: StroopColor
  readonly ink: StroopColor
  readonly rule: StroopRule
  readonly answer: StroopColor
  readonly ruleSwitched: boolean
}

export interface StroopState {
  readonly targetScore: StroopTargetScore
  readonly scores: readonly [number, number]
  readonly round: number
  readonly phase: 'playing' | 'between' | 'finished'
  readonly question: StroopQuestion
  readonly frozenUntil: {
    readonly p1: number
    readonly p2: number
  }
  readonly roundWinner: Side | null
  readonly winner: Side | null
}
