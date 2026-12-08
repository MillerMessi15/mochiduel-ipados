import type { PlayMode } from '../../types'
import { lastHumanTurn, opponent, type Side } from '../board'
import type { XiangqiMove, XiangqiPiece, XiangqiPieceType, XiangqiPosition, XiangqiState } from './types'

export const XIANGQI_COLS = 9
export const XIANGQI_ROWS = 10
export const XIANGQI_SQUARES = XIANGQI_COLS * XIANGQI_ROWS

const ORTHOGONAL: readonly [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const DIAGONAL: readonly [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
const HORSE_STEPS: readonly { dr: number; dc: number; legR: number; legC: number }[] = [
  { dr: -2, dc: -1, legR: -1, legC: 0 },
  { dr: -2, dc: 1, legR: -1, legC: 0 },
  { dr: 2, dc: -1, legR: 1, legC: 0 },
  { dr: 2, dc: 1, legR: 1, legC: 0 },
  { dr: -1, dc: -2, legR: 0, legC: -1 },
  { dr: 1, dc: -2, legR: 0, legC: -1 },
  { dr: -1, dc: 2, legR: 0, legC: 1 },
  { dr: 1, dc: 2, legR: 0, legC: 1 },
]

export function onXiangqiBoard(row: number, col: number): boolean {
  return row >= 0 && row < XIANGQI_ROWS && col >= 0 && col < XIANGQI_COLS
}

export function xiangqiIndex(row: number, col: number): number {
  return row * XIANGQI_COLS + col
}

export function xiangqiCoords(index: number): readonly [number, number] {
  return [Math.floor(index / XIANGQI_COLS), index % XIANGQI_COLS]
}

function inPalace(side: Side, row: number, col: number): boolean {
  if (col < 3 || col > 5) return false
  return side === 'p1' ? row >= 7 && row <= 9 : row >= 0 && row <= 2
}

function onOwnHalf(side: Side, row: number): boolean {
  return side === 'p1' ? row >= 5 : row <= 4
}

export function createXiangqi(): XiangqiState {
  const board = Array<XiangqiPiece | null>(XIANGQI_SQUARES).fill(null)
  const backRank: readonly XiangqiPieceType[] = [
    'chariot', 'horse', 'elephant', 'advisor', 'general', 'advisor', 'elephant', 'horse', 'chariot',
  ]
  for (let col = 0; col < XIANGQI_COLS; col++) {
    board[xiangqiIndex(0, col)] = { side: 'p2', type: backRank[col] }
    board[xiangqiIndex(9, col)] = { side: 'p1', type: backRank[col] }
  }
  board[xiangqiIndex(2, 1)] = { side: 'p2', type: 'cannon' }
  board[xiangqiIndex(2, 7)] = { side: 'p2', type: 'cannon' }
  board[xiangqiIndex(7, 1)] = { side: 'p1', type: 'cannon' }
  board[xiangqiIndex(7, 7)] = { side: 'p1', type: 'cannon' }
  for (const col of [0, 2, 4, 6, 8]) {
    board[xiangqiIndex(3, col)] = { side: 'p2', type: 'soldier' }
    board[xiangqiIndex(6, col)] = { side: 'p1', type: 'soldier' }
  }
  return {
    board,
    turn: 'p1',
    moveCount: 0,
    lastMove: null,
    inCheck: false,
    winner: null,
    endReason: null,
    captured: { p1: [], p2: [] },
    history: [],
  }
}

function findGeneral(board: readonly (XiangqiPiece | null)[], side: Side): number {
  for (let i = 0; i < board.length; i++) {
    const piece = board[i]
    if (piece && piece.side === side && piece.type === 'general') return i
  }
  return -1
}

export function areGeneralsFacing(board: readonly (XiangqiPiece | null)[]): boolean {
  const g1 = findGeneral(board, 'p1')
  const g2 = findGeneral(board, 'p2')
  if (g1 < 0 || g2 < 0) return false
  const [r1, c1] = xiangqiCoords(g1)
  const [r2, c2] = xiangqiCoords(g2)
  if (c1 !== c2) return false
  const start = Math.min(r1, r2) + 1
  const end = Math.max(r1, r2)
  for (let r = start; r < end; r++) {
    if (board[xiangqiIndex(r, c1)] !== null) return false
  }
  return true
}

function pseudoMovesFrom(board: readonly (XiangqiPiece | null)[], from: number): XiangqiMove[] {
  const piece = board[from]
  if (!piece) return []
  const [row, col] = xiangqiCoords(from)
  const { side, type } = piece
  const moves: XiangqiMove[] = []

  const pushIfValid = (toRow: number, toCol: number) => {
    if (!onXiangqiBoard(toRow, toCol)) return
    const to = xiangqiIndex(toRow, toCol)
    const target = board[to]
    if (!target || target.side !== side) moves.push({ from, to })
  }

  switch (type) {
    case 'general': {
      for (const [dr, dc] of ORTHOGONAL) {
        const nr = row + dr
        const nc = col + dc
        if (inPalace(side, nr, nc)) pushIfValid(nr, nc)
      }
      break
    }
    case 'advisor': {
      for (const [dr, dc] of DIAGONAL) {
        const nr = row + dr
        const nc = col + dc
        if (inPalace(side, nr, nc)) pushIfValid(nr, nc)
      }
      break
    }
    case 'elephant': {
      for (const [dr, dc] of DIAGONAL) {
        const nr = row + dr * 2
        const nc = col + dc * 2
        if (!onXiangqiBoard(nr, nc) || !onOwnHalf(side, nr)) continue
        const eye = xiangqiIndex(row + dr, col + dc)
        if (board[eye] === null) pushIfValid(nr, nc)
      }
      break
    }
    case 'horse': {
      for (const { dr, dc, legR, legC } of HORSE_STEPS) {
        const nr = row + dr
        const nc = col + dc
        if (!onXiangqiBoard(nr, nc)) continue
        if (board[xiangqiIndex(row + legR, col + legC)] === null) pushIfValid(nr, nc)
      }
      break
    }
    case 'chariot': {
      for (const [dr, dc] of ORTHOGONAL) {
        for (let nr = row + dr, nc = col + dc; onXiangqiBoard(nr, nc); nr += dr, nc += dc) {
          const to = xiangqiIndex(nr, nc)
          const target = board[to]
          if (!target) {
            moves.push({ from, to })
          } else {
            if (target.side !== side) moves.push({ from, to })
            break
          }
        }
      }
      break
    }
    case 'cannon': {
      for (const [dr, dc] of ORTHOGONAL) {
        let jumped = false
        for (let nr = row + dr, nc = col + dc; onXiangqiBoard(nr, nc); nr += dr, nc += dc) {
          const to = xiangqiIndex(nr, nc)
          const target = board[to]
          if (!jumped) {
            if (!target) moves.push({ from, to })
            else jumped = true
          } else if (target) {
            if (target.side !== side) moves.push({ from, to })
            break
          }
        }
      }
      break
    }
    case 'soldier': {
      const forward = side === 'p1' ? -1 : 1
      pushIfValid(row + forward, col)
      if (!onOwnHalf(side, row)) {
        pushIfValid(row, col - 1)
        pushIfValid(row, col + 1)
      }
      break
    }
  }
  return moves
}

export function isXiangqiInCheck(board: readonly (XiangqiPiece | null)[], side: Side): boolean {
  if (areGeneralsFacing(board)) return true
  const generalSq = findGeneral(board, side)
  if (generalSq < 0) return false
  const enemy = opponent(side)
  for (let i = 0; i < board.length; i++) {
    const piece = board[i]
    if (!piece || piece.side !== enemy) continue
    const moves = pseudoMovesFrom(board, i)
    if (moves.some((m) => m.to === generalSq)) return true
  }
  return false
}

export function legalXiangqiMoves(position: XiangqiPosition, from?: number): XiangqiMove[] {
  if (position.winner) return []
  const legal: XiangqiMove[] = []
  const start = from ?? 0
  const end = from !== undefined ? from + 1 : XIANGQI_SQUARES

  for (let sq = start; sq < end; sq++) {
    const piece = position.board[sq]
    if (!piece || piece.side !== position.turn) continue
    for (const move of pseudoMovesFrom(position.board, sq)) {
      const nextBoard = [...position.board]
      nextBoard[move.to] = piece
      nextBoard[move.from] = null
      if (!isXiangqiInCheck(nextBoard, position.turn)) {
        legal.push(move)
      }
    }
  }
  return legal
}

export function applyXiangqiMoveUnchecked(position: XiangqiPosition, move: XiangqiMove): XiangqiPosition {
  const piece = position.board[move.from]
  if (!piece) return position
  const capturedPiece = position.board[move.to]
  const board = [...position.board]
  board[move.to] = piece
  board[move.from] = null

  const captured = capturedPiece
    ? {
        p1: position.turn === 'p1' ? [...position.captured.p1, capturedPiece.type] : position.captured.p1,
        p2: position.turn === 'p2' ? [...position.captured.p2, capturedPiece.type] : position.captured.p2,
      }
    : position.captured

  const nextTurn = opponent(position.turn)
  const inCheck = isXiangqiInCheck(board, nextTurn)
  const nextPos: XiangqiPosition = {
    board,
    turn: nextTurn,
    moveCount: position.moveCount + 1,
    lastMove: move,
    inCheck,
    winner: null,
    endReason: null,
    captured,
  }
  const hasReply = hasAnyLegalMove(nextPos)
  if (!hasReply) {
    return {
      ...nextPos,
      winner: position.turn,
      endReason: inCheck ? 'checkmate' : 'stalemate',
    }
  }
  return nextPos
}

function hasAnyLegalMove(position: XiangqiPosition): boolean {
  for (let sq = 0; sq < XIANGQI_SQUARES; sq++) {
    const piece = position.board[sq]
    if (!piece || piece.side !== position.turn) continue
    for (const move of pseudoMovesFrom(position.board, sq)) {
      const nextBoard = [...position.board]
      nextBoard[move.to] = piece
      nextBoard[move.from] = null
      if (!isXiangqiInCheck(nextBoard, position.turn)) return true
    }
  }
  return false
}

export function playXiangqi(state: XiangqiState, move: XiangqiMove): XiangqiState {
  if (state.winner) return state
  const legal = legalXiangqiMoves(state, move.from)
  if (!legal.some((m) => m.to === move.to)) return state
  const { history, ...position } = state
  const next = applyXiangqiMoveUnchecked(position, move)
  return { ...next, history: [...history, position] }
}

export function agreeXiangqiDraw(state: XiangqiState): XiangqiState {
  if (state.winner) return state
  const { history, ...position } = state
  return { ...position, winner: 'draw', endReason: 'agreement', history: [...history, position] }
}

export function undoXiangqiTurn(state: XiangqiState, mode: PlayMode): XiangqiState {
  if (!state.history.length) return state
  if (mode === 'pvp') {
    const prev = state.history[state.history.length - 1]
    return { ...prev, history: state.history.slice(0, -1) }
  }
  const idx = lastHumanTurn(state.history)
  if (idx < 0) return state
  return { ...state.history[idx], history: state.history.slice(0, idx) }
}
