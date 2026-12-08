import type { PlayMode } from '../../types'
import { lastHumanTurn, opponent, type Side } from '../board'
import type { GobbletMove, GobbletPiece, GobbletPosition, GobbletSize, GobbletState } from './types'

export const GOBBLET_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

export function topPiece(stack: readonly GobbletPiece[]): GobbletPiece | null {
  return stack.length ? stack[stack.length - 1] : null
}

export function gobbletPositionKey(cells: readonly (readonly GobbletPiece[])[], turn: Side): string {
  const stacks = cells
    .map((stack) => stack.map((p) => `${p.side === 'p1' ? 'A' : 'B'}${p.size}`).join(''))
    .join(',')
  return `${stacks}|${turn}`
}

export function createGobblet(): GobbletState {
  const cells = Array.from({ length: 9 }, () => [] as readonly GobbletPiece[])
  const key = gobbletPositionKey(cells, 'p1')
  return {
    cells,
    reserves: {
      p1: { 1: 2, 2: 2, 3: 2 },
      p2: { 1: 2, 2: 2, 3: 2 },
    },
    turn: 'p1',
    moveCount: 0,
    lastMove: null,
    winner: null,
    winningLine: [],
    endReason: null,
    positionCounts: { [key]: 1 },
    history: [],
  }
}

export function findWinningLine(cells: readonly (readonly GobbletPiece[])[], side: Side): readonly number[] {
  for (const line of GOBBLET_LINES) {
    if (line.every((idx) => topPiece(cells[idx])?.side === side)) return line
  }
  return []
}

export function legalGobbletMoves(position: GobbletPosition): GobbletMove[] {
  if (position.winner) return []
  const moves: GobbletMove[] = []
  const reserve = position.reserves[position.turn]

  for (const size of [1, 2, 3] as const satisfies readonly GobbletSize[]) {
    if (reserve[size] <= 0) continue
    for (let to = 0; to < 9; to++) {
      const top = topPiece(position.cells[to])
      if (!top || top.size < size) {
        moves.push({ kind: 'place', size, to })
      }
    }
  }

  for (let from = 0; from < 9; from++) {
    const piece = topPiece(position.cells[from])
    if (!piece || piece.side !== position.turn) continue
    for (let to = 0; to < 9; to++) {
      if (to === from) continue
      const destTop = topPiece(position.cells[to])
      if (!destTop || destTop.size < piece.size) {
        moves.push({ kind: 'move', from, to })
      }
    }
  }

  return moves
}

export function isValidGobbletMove(position: GobbletPosition, move: GobbletMove): boolean {
  if (position.winner) return false
  if (move.to < 0 || move.to >= 9) return false
  const destTop = topPiece(position.cells[move.to])
  if (move.kind === 'place') {
    if (position.reserves[position.turn][move.size] <= 0) return false
    return !destTop || destTop.size < move.size
  }
  if (move.from < 0 || move.from >= 9 || move.from === move.to) return false
  const srcTop = topPiece(position.cells[move.from])
  if (!srcTop || srcTop.side !== position.turn) return false
  return !destTop || destTop.size < srcTop.size
}

export function applyGobbletMoveUnchecked(position: GobbletPosition, move: GobbletMove): GobbletPosition {
  const cells = position.cells.map((stack) => [...stack])
  let reserves = position.reserves

  if (move.kind === 'place') {
    const prevRes = position.reserves[position.turn]
    reserves = {
      ...position.reserves,
      [position.turn]: { ...prevRes, [move.size]: prevRes[move.size] - 1 },
    }
    cells[move.to].push({ side: position.turn, size: move.size })
  } else {
    const moved = cells[move.from].pop()!
    cells[move.to].push(moved)
  }

  const moverLine = findWinningLine(cells, position.turn)
  const enemy = opponent(position.turn)
  const enemyLine = findWinningLine(cells, enemy)
  const nextTurn = enemy
  const key = gobbletPositionKey(cells, nextTurn)
  const count = (position.positionCounts[key] ?? 0) + 1
  const positionCounts = { ...position.positionCounts, [key]: count }

  let winner: GobbletPosition['winner'] = null
  let winningLine: readonly number[] = []
  let endReason: GobbletPosition['endReason'] = null

  // Per DESIGN_SPEC 4.5: if mover forms a line, mover wins even if enemy line was uncovered;
  // if only enemy line was uncovered, enemy wins immediately.
  if (moverLine.length) {
    winner = position.turn
    winningLine = moverLine
    endReason = 'three-in-a-row'
  } else if (enemyLine.length) {
    winner = enemy
    winningLine = enemyLine
    endReason = 'uncover-loss'
  } else if (count >= 3) {
    winner = 'draw'
    endReason = 'repetition'
  }

  return {
    cells,
    reserves,
    turn: winner ? position.turn : nextTurn,
    moveCount: position.moveCount + 1,
    lastMove: move,
    winner,
    winningLine,
    endReason,
    positionCounts,
  }
}

export function playGobblet(state: GobbletState, move: GobbletMove): GobbletState {
  if (!isValidGobbletMove(state, move)) return state
  const { history, ...position } = state
  const next = applyGobbletMoveUnchecked(position, move)
  return { ...next, history: [...history, position] }
}

export function undoGobbletTurn(state: GobbletState, mode: PlayMode): GobbletState {
  if (!state.history.length) return state
  if (mode === 'pvp') {
    const prev = state.history[state.history.length - 1]
    return { ...prev, history: state.history.slice(0, -1) }
  }
  const idx = lastHumanTurn(state.history)
  if (idx < 0) return state
  return { ...state.history[idx], history: state.history.slice(0, idx) }
}
