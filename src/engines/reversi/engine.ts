import type { PlayMode } from '../../types'
import { coords, lastHumanTurn, onBoard, opponent, type Coord, type Stone } from '../board'
import { boardMasks, flipsFor, indices, legalBits, squareBits } from './bitboard'
import type { ReversiPosition, ReversiState } from './types'

export const reversiSize = 8

export function createReversi(): ReversiState {
  const board = Array<Stone>(64).fill(null)
  board[27] = board[36] = 'p2'
  board[28] = board[35] = 'p1'
  return { board, turn: 'p1', scores: [2, 2], moveCount: 0, lastMove: null, lastFlipped: [],
    passedPlayer: null, winner: null, history: [] }
}

export function legalReversiMoves(position: ReversiPosition): Coord[] {
  if (position.winner) return []
  const [first, second] = boardMasks(position.board)
  const available = position.turn === 'p1' ? legalBits(first, second) : legalBits(second, first)
  return indices(available).map((index) => coords(reversiSize, index))
}

export function playReversi(state: ReversiState, move: Coord): ReversiState {
  if (state.winner || !onBoard(reversiSize, move)) return state
  const { history, ...position } = state
  const [row, col] = move
  const index = row * reversiSize + col
  if (position.board[index] !== null) return state
  const firstTurn = position.turn === 'p1'
  const [first, second] = boardMasks(position.board)
  const [player, enemy] = firstTurn ? [first, second] : [second, first]
  const placed = squareBits[index]
  const flipped = flipsFor(placed, player, enemy)
  if (!flipped) return state
  const flippedIndices = indices(flipped)
  const board = [...position.board]
  board[index] = position.turn
  for (const spot of flippedIndices) board[spot] = position.turn

  const n = flippedIndices.length
  const [p1, p2] = position.scores
  const scores = firstTurn ? [p1 + n + 1, p2 - n] as const : [p1 - n, p2 + n + 1] as const
  const ours = player | flipped | placed
  const theirs = enemy ^ flipped
  const enemyCanMove = Boolean(legalBits(theirs, ours))
  const ourExtraTurn = !enemyCanMove && Boolean(legalBits(ours, theirs))
  const winner = enemyCanMove || ourExtraTurn ? null
    : scores[0] === scores[1] ? 'draw' : scores[0] > scores[1] ? 'p1' : 'p2'

  return {
    board, scores, winner, turn: enemyCanMove ? opponent(position.turn) : position.turn,
    lastMove: [row, col], lastFlipped: flippedIndices.map((spot) => coords(reversiSize, spot)),
    passedPlayer: ourExtraTurn ? opponent(position.turn) : null, moveCount: position.moveCount + 1,
    history: [...history, position],
  }
}

export function undoReversi(state: ReversiState, steps = 1): ReversiState {
  if (!Number.isInteger(steps) || steps < 1 || !state.history.length) return state
  const index = Math.max(0, state.history.length - steps)
  return { ...state.history[index], history: state.history.slice(0, index) }
}

export function undoReversiTurn(state: ReversiState, mode: PlayMode): ReversiState {
  if (mode === 'pvp') return undoReversi(state)
  const index = lastHumanTurn(state.history)
  return index < 0 ? state : undoReversi(state, state.history.length - index)
}
