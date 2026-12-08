import type { PlayMode } from '../../types'
import { lastHumanTurn, onBoard, opponent, type Coord, type Side, type Stone } from '../board'
import type { GomokuSize, GomokuState } from './types'

export const lineDirections: readonly Coord[] = [[0, 1], [1, 0], [1, 1], [1, -1]]

export function createGomoku(boardSize: GomokuSize = 15): GomokuState {
  return { boardSize, board: Array<Stone>(boardSize ** 2).fill(null), turn: 'p1',
    lastMove: null, moveCount: 0, winner: null, winningLine: [], history: [] }
}

function walk(board: readonly Stone[], size: number, [row, col]: Coord, player: Side, dr: number, dc: number): Coord[] {
  const line: Coord[] = []
  for (let r = row + dr, c = col + dc; onBoard(size, [r, c]) && board[r * size + c] === player; r += dr, c += dc) {
    line.push([r, c])
  }
  return line
}

function winningLine(board: readonly Stone[], size: number, move: Coord, player: Side): readonly Coord[] {
  for (const [dr, dc] of lineDirections) {
    const before = walk(board, size, move, player, -dr, -dc)
    const after = walk(board, size, move, player, dr, dc)
    if (before.length + 1 + after.length >= 5) return [...before.reverse(), move, ...after]
  }
  return []
}

export function playGomoku(state: GomokuState, move: Coord): GomokuState {
  const { history, ...position } = state
  const { boardSize, turn } = position
  if (position.winner || !onBoard(boardSize, move)) return state
  const [row, col] = move
  const index = row * boardSize + col
  if (position.board[index] !== null) return state
  const board = [...position.board]
  const lastMove: Coord = [row, col]
  board[index] = turn
  const line = winningLine(board, boardSize, lastMove, turn)
  const moveCount = position.moveCount + 1
  const winner = line.length ? turn : moveCount === board.length ? 'draw' : null
  return { ...position, board, moveCount, lastMove, winner, winningLine: line,
    turn: winner ? turn : opponent(turn), history: [...history, position] }
}

export function undoMove(state: GomokuState, steps = 1): GomokuState {
  if (!Number.isInteger(steps) || steps < 1 || !state.history.length) return state
  const index = Math.max(0, state.history.length - steps)
  return { ...state.history[index], history: state.history.slice(0, index) }
}

export function undoGomokuTurn(state: GomokuState, mode: PlayMode): GomokuState {
  if (mode === 'pvp') return undoMove(state)
  const index = lastHumanTurn(state.history)
  return index < 0 ? state : undoMove(state, state.history.length - index)
}
