import type { PlayMode } from '../../types'
import { lastHumanTurn, opponent, type Side } from '../board'
import type { DotsBoxSize, DotsMove, DotsPosition, DotsState } from './types'

export function hEdgeIndex(boxSize: DotsBoxSize, row: number, col: number): number {
  return row * boxSize + col
}

export function vEdgeIndex(boxSize: DotsBoxSize, row: number, col: number): number {
  return row * (boxSize + 1) + col
}

export function boxIndex(boxSize: DotsBoxSize, row: number, col: number): number {
  return row * boxSize + col
}

export function createDotsAndBoxes(boxSize: DotsBoxSize = 4): DotsState {
  return {
    boxSize,
    hEdges: Array<Side | null>((boxSize + 1) * boxSize).fill(null),
    vEdges: Array<Side | null>(boxSize * (boxSize + 1)).fill(null),
    boxes: Array<Side | null>(boxSize * boxSize).fill(null),
    scores: [0, 0],
    turn: 'p1',
    moveCount: 0,
    lastMove: null,
    lastClosedBoxes: [],
    winner: null,
    history: [],
  }
}

export function boxEdgeCount(position: DotsPosition, row: number, col: number): number {
  const { boxSize, hEdges, vEdges } = position
  let count = 0
  if (hEdges[hEdgeIndex(boxSize, row, col)] !== null) count++
  if (hEdges[hEdgeIndex(boxSize, row + 1, col)] !== null) count++
  if (vEdges[vEdgeIndex(boxSize, row, col)] !== null) count++
  if (vEdges[vEdgeIndex(boxSize, row, col + 1)] !== null) count++
  return count
}

export function legalDotsMoves(position: DotsPosition): DotsMove[] {
  if (position.winner) return []
  const { boxSize, hEdges, vEdges } = position
  const moves: DotsMove[] = []

  for (let row = 0; row <= boxSize; row++) {
    for (let col = 0; col < boxSize; col++) {
      if (hEdges[hEdgeIndex(boxSize, row, col)] === null) {
        moves.push({ kind: 'h', row, col })
      }
    }
  }
  for (let row = 0; row < boxSize; row++) {
    for (let col = 0; col <= boxSize; col++) {
      if (vEdges[vEdgeIndex(boxSize, row, col)] === null) {
        moves.push({ kind: 'v', row, col })
      }
    }
  }
  return moves
}

export function adjacentBoxesForEdge(boxSize: DotsBoxSize, move: DotsMove): readonly [number, number][] {
  const adj: [number, number][] = []
  if (move.kind === 'h') {
    if (move.row > 0) adj.push([move.row - 1, move.col])
    if (move.row < boxSize) adj.push([move.row, move.col])
  } else {
    if (move.col > 0) adj.push([move.row, move.col - 1])
    if (move.col < boxSize) adj.push([move.row, move.col])
  }
  return adj
}

export function isValidDotsMove(position: DotsPosition, move: DotsMove): boolean {
  if (position.winner) return false
  const { boxSize } = position
  if (move.kind === 'h') {
    if (move.row < 0 || move.row > boxSize || move.col < 0 || move.col >= boxSize) return false
    return position.hEdges[hEdgeIndex(boxSize, move.row, move.col)] === null
  }
  if (move.row < 0 || move.row >= boxSize || move.col < 0 || move.col > boxSize) return false
  return position.vEdges[vEdgeIndex(boxSize, move.row, move.col)] === null
}

export function applyDotsMoveUnchecked(position: DotsPosition, move: DotsMove): DotsPosition {
  const { boxSize, turn } = position
  const hEdges = [...position.hEdges]
  const vEdges = [...position.vEdges]
  const boxes = [...position.boxes]

  if (move.kind === 'h') hEdges[hEdgeIndex(boxSize, move.row, move.col)] = turn
  else vEdges[vEdgeIndex(boxSize, move.row, move.col)] = turn

  const tempPos: DotsPosition = { ...position, hEdges, vEdges }
  const closed: number[] = []
  for (const [br, bc] of adjacentBoxesForEdge(boxSize, move)) {
    const bIdx = boxIndex(boxSize, br, bc)
    if (boxes[bIdx] === null && boxEdgeCount(tempPos, br, bc) === 4) {
      boxes[bIdx] = turn
      closed.push(bIdx)
    }
  }

  const p1Score = position.scores[0] + (turn === 'p1' ? closed.length : 0)
  const p2Score = position.scores[1] + (turn === 'p2' ? closed.length : 0)
  const totalBoxes = boxSize * boxSize
  const finished = p1Score + p2Score === totalBoxes
  const winner: DotsPosition['winner'] = !finished
    ? null
    : p1Score === p2Score
      ? 'draw'
      : p1Score > p2Score
        ? 'p1'
        : 'p2'

  return {
    boxSize,
    hEdges,
    vEdges,
    boxes,
    scores: [p1Score, p2Score],
    turn: winner ? turn : closed.length > 0 ? turn : opponent(turn),
    moveCount: position.moveCount + 1,
    lastMove: move,
    lastClosedBoxes: closed,
    winner,
  }
}

export function playDotsAndBoxes(state: DotsState, move: DotsMove): DotsState {
  if (!isValidDotsMove(state, move)) return state
  const { history, ...position } = state
  const next = applyDotsMoveUnchecked(position, move)
  return { ...next, history: [...history, position] }
}

export function undoDotsTurn(state: DotsState, mode: PlayMode): DotsState {
  if (!state.history.length) return state
  if (mode === 'pvp') {
    const prev = state.history[state.history.length - 1]
    return { ...prev, history: state.history.slice(0, -1) }
  }
  const idx = lastHumanTurn(state.history)
  if (idx < 0) return state
  return { ...state.history[idx], history: state.history.slice(0, idx) }
}
