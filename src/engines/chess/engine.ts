import type { PlayMode } from '../../types'
import { lastHumanTurn, opponent, type Side } from '../board'
import type {
  CastlingRights,
  ChessMove,
  ChessPiece,
  ChessPieceType,
  ChessPosition,
  ChessState,
  PromotionPiece,
} from './types'

export const CHESS_SIZE = 8
export const CHESS_SQUARES = 64

const PROMOTIONS: readonly PromotionPiece[] = ['queen', 'rook', 'bishop', 'knight']
const KNIGHT_DELTAS: readonly [number, number][] = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1],
]
const KING_DELTAS: readonly [number, number][] = [
  [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1],
]
const BISHOP_DIRS: readonly [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
const ROOK_DIRS: readonly [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]]

export function chessIndex(row: number, col: number): number {
  return row * CHESS_SIZE + col
}

export function chessCoords(index: number): readonly [number, number] {
  return [Math.floor(index / CHESS_SIZE), index % CHESS_SIZE]
}

function onChessBoard(row: number, col: number): boolean {
  return row >= 0 && row < CHESS_SIZE && col >= 0 && col < CHESS_SIZE
}

export function chessPositionKey(
  board: readonly (ChessPiece | null)[],
  turn: Side,
  castling: CastlingRights,
  enPassant: number | null,
): string {
  const pieces = board
    .map((p) => (p ? `${p.side === 'p1' ? 'W' : 'B'}${p.type[0]}` : '.'))
    .join('')
  const castleKey = `${castling.p1K ? 'K' : ''}${castling.p1Q ? 'Q' : ''}${castling.p2K ? 'k' : ''}${castling.p2Q ? 'q' : ''}`
  return `${pieces}|${turn}|${castleKey}|${enPassant ?? '-'}`
}

export function createChess(): ChessState {
  const board = Array<ChessPiece | null>(CHESS_SQUARES).fill(null)
  const backRank: readonly ChessPieceType[] = [
    'rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook',
  ]
  for (let col = 0; col < CHESS_SIZE; col++) {
    board[chessIndex(0, col)] = { side: 'p2', type: backRank[col] }
    board[chessIndex(1, col)] = { side: 'p2', type: 'pawn' }
    board[chessIndex(6, col)] = { side: 'p1', type: 'pawn' }
    board[chessIndex(7, col)] = { side: 'p1', type: backRank[col] }
  }
  const castling: CastlingRights = { p1K: true, p1Q: true, p2K: true, p2Q: true }
  const key = chessPositionKey(board, 'p1', castling, null)
  return {
    board,
    turn: 'p1',
    castling,
    enPassant: null,
    halfMoveClock: 0,
    moveCount: 0,
    lastMove: null,
    inCheck: false,
    winner: null,
    endReason: null,
    captured: { p1: [], p2: [] },
    positionCounts: { [key]: 1 },
    history: [],
  }
}

function findKing(board: readonly (ChessPiece | null)[], side: Side): number {
  for (let i = 0; i < board.length; i++) {
    const p = board[i]
    if (p && p.side === side && p.type === 'king') return i
  }
  return -1
}

export function isChessSquareAttacked(
  board: readonly (ChessPiece | null)[],
  sq: number,
  bySide: Side,
): boolean {
  const [row, col] = chessCoords(sq)

  // Pawn attacks: a pawn on bySide attacks forward in its own direction
  const pawnSourceRow = bySide === 'p1' ? row + 1 : row - 1
  for (const dc of [-1, 1]) {
    const pc = col + dc
    if (onChessBoard(pawnSourceRow, pc)) {
      const p = board[chessIndex(pawnSourceRow, pc)]
      if (p && p.side === bySide && p.type === 'pawn') return true
    }
  }

  // Knights
  for (const [dr, dc] of KNIGHT_DELTAS) {
    const nr = row + dr
    const nc = col + dc
    if (onChessBoard(nr, nc)) {
      const p = board[chessIndex(nr, nc)]
      if (p && p.side === bySide && p.type === 'knight') return true
    }
  }

  // King
  for (const [dr, dc] of KING_DELTAS) {
    const nr = row + dr
    const nc = col + dc
    if (onChessBoard(nr, nc)) {
      const p = board[chessIndex(nr, nc)]
      if (p && p.side === bySide && p.type === 'king') return true
    }
  }

  // Diagonal rays (bishop / queen)
  for (const [dr, dc] of BISHOP_DIRS) {
    for (let nr = row + dr, nc = col + dc; onChessBoard(nr, nc); nr += dr, nc += dc) {
      const p = board[chessIndex(nr, nc)]
      if (p) {
        if (p.side === bySide && (p.type === 'bishop' || p.type === 'queen')) return true
        break
      }
    }
  }

  // Orthogonal rays (rook / queen)
  for (const [dr, dc] of ROOK_DIRS) {
    for (let nr = row + dr, nc = col + dc; onChessBoard(nr, nc); nr += dr, nc += dc) {
      const p = board[chessIndex(nr, nc)]
      if (p) {
        if (p.side === bySide && (p.type === 'rook' || p.type === 'queen')) return true
        break
      }
    }
  }

  return false
}

export function isChessInCheck(board: readonly (ChessPiece | null)[], side: Side): boolean {
  const kingSq = findKing(board, side)
  if (kingSq < 0) return false
  return isChessSquareAttacked(board, kingSq, opponent(side))
}

export function isInsufficientMaterial(board: readonly (ChessPiece | null)[]): boolean {
  const minorOrMajor: { side: Side; type: ChessPieceType; color: number }[] = []
  for (let i = 0; i < board.length; i++) {
    const p = board[i]
    if (!p || p.type === 'king') continue
    if (p.type === 'pawn' || p.type === 'rook' || p.type === 'queen') return false
    const [r, c] = chessCoords(i)
    minorOrMajor.push({ side: p.side, type: p.type, color: (r + c) % 2 })
  }
  if (minorOrMajor.length === 0) return true
  if (minorOrMajor.length === 1) return true // K+B vs K or K+N vs K
  if (
    minorOrMajor.length === 2 &&
    minorOrMajor[0].type === 'bishop' &&
    minorOrMajor[1].type === 'bishop' &&
    minorOrMajor[0].side !== minorOrMajor[1].side &&
    minorOrMajor[0].color === minorOrMajor[1].color
  ) {
    return true
  }
  return false
}

function pseudoMovesFrom(position: ChessPosition, from: number): ChessMove[] {
  const piece = position.board[from]
  if (!piece || piece.side !== position.turn) return []
  const [row, col] = chessCoords(from)
  const { side, type } = piece
  const enemy = opponent(side)
  const moves: ChessMove[] = []

  const addRay = (dirs: readonly [number, number][]) => {
    for (const [dr, dc] of dirs) {
      for (let nr = row + dr, nc = col + dc; onChessBoard(nr, nc); nr += dr, nc += dc) {
        const to = chessIndex(nr, nc)
        const target = position.board[to]
        if (!target) {
          moves.push({ from, to })
        } else {
          if (target.side === enemy) moves.push({ from, to })
          break
        }
      }
    }
  }

  switch (type) {
    case 'pawn': {
      const dir = side === 'p1' ? -1 : 1
      const startRow = side === 'p1' ? 6 : 1
      const promoRow = side === 'p1' ? 0 : 7
      const oneRow = row + dir

      if (onChessBoard(oneRow, col) && position.board[chessIndex(oneRow, col)] === null) {
        const to = chessIndex(oneRow, col)
        if (oneRow === promoRow) {
          for (const promotion of PROMOTIONS) moves.push({ from, to, promotion })
        } else {
          moves.push({ from, to })
          const twoRow = row + dir * 2
          if (row === startRow && position.board[chessIndex(twoRow, col)] === null) {
            moves.push({ from, to: chessIndex(twoRow, col) })
          }
        }
      }

      for (const dc of [-1, 1]) {
        const nc = col + dc
        if (!onChessBoard(oneRow, nc)) continue
        const to = chessIndex(oneRow, nc)
        const target = position.board[to]
        if ((target && target.side === enemy) || position.enPassant === to) {
          if (oneRow === promoRow && target) {
            for (const promotion of PROMOTIONS) moves.push({ from, to, promotion })
          } else {
            moves.push({ from, to })
          }
        }
      }
      break
    }
    case 'knight': {
      for (const [dr, dc] of KNIGHT_DELTAS) {
        const nr = row + dr
        const nc = col + dc
        if (!onChessBoard(nr, nc)) continue
        const to = chessIndex(nr, nc)
        const target = position.board[to]
        if (!target || target.side === enemy) moves.push({ from, to })
      }
      break
    }
    case 'bishop':
      addRay(BISHOP_DIRS)
      break
    case 'rook':
      addRay(ROOK_DIRS)
      break
    case 'queen':
      addRay([...ROOK_DIRS, ...BISHOP_DIRS])
      break
    case 'king': {
      for (const [dr, dc] of KING_DELTAS) {
        const nr = row + dr
        const nc = col + dc
        if (!onChessBoard(nr, nc)) continue
        const to = chessIndex(nr, nc)
        const target = position.board[to]
        if (!target || target.side === enemy) moves.push({ from, to })
      }
      // Castling
      const homeRow = side === 'p1' ? 7 : 0
      if (row === homeRow && col === 4 && !isChessSquareAttacked(position.board, from, enemy)) {
        const canK = side === 'p1' ? position.castling.p1K : position.castling.p2K
        if (
          canK &&
          position.board[chessIndex(homeRow, 5)] === null &&
          position.board[chessIndex(homeRow, 6)] === null &&
          position.board[chessIndex(homeRow, 7)]?.side === side &&
          position.board[chessIndex(homeRow, 7)]?.type === 'rook' &&
          !isChessSquareAttacked(position.board, chessIndex(homeRow, 5), enemy) &&
          !isChessSquareAttacked(position.board, chessIndex(homeRow, 6), enemy)
        ) {
          moves.push({ from, to: chessIndex(homeRow, 6) })
        }
        const canQ = side === 'p1' ? position.castling.p1Q : position.castling.p2Q
        if (
          canQ &&
          position.board[chessIndex(homeRow, 3)] === null &&
          position.board[chessIndex(homeRow, 2)] === null &&
          position.board[chessIndex(homeRow, 1)] === null &&
          position.board[chessIndex(homeRow, 0)]?.side === side &&
          position.board[chessIndex(homeRow, 0)]?.type === 'rook' &&
          !isChessSquareAttacked(position.board, chessIndex(homeRow, 3), enemy) &&
          !isChessSquareAttacked(position.board, chessIndex(homeRow, 2), enemy)
        ) {
          moves.push({ from, to: chessIndex(homeRow, 2) })
        }
      }
      break
    }
  }

  return moves
}

function simulateBoardMove(position: ChessPosition, move: ChessMove): (ChessPiece | null)[] {
  const board = [...position.board]
  const piece = board[move.from]!
  const [fromRow, fromCol] = chessCoords(move.from)
  const [toRow, toCol] = chessCoords(move.to)

  // En passant capture
  if (piece.type === 'pawn' && move.to === position.enPassant && !board[move.to]) {
    board[chessIndex(fromRow, toCol)] = null
  }

  // Castling rook move
  if (piece.type === 'king' && Math.abs(toCol - fromCol) === 2) {
    if (toCol === 6) {
      board[chessIndex(fromRow, 5)] = board[chessIndex(fromRow, 7)]
      board[chessIndex(fromRow, 7)] = null
    } else if (toCol === 2) {
      board[chessIndex(fromRow, 3)] = board[chessIndex(fromRow, 0)]
      board[chessIndex(fromRow, 0)] = null
    }
  }

  board[move.to] = move.promotion ? { side: piece.side, type: move.promotion } : piece
  board[move.from] = null
  return board
}

export function legalChessMoves(position: ChessPosition, from?: number): ChessMove[] {
  if (position.winner) return []
  const legal: ChessMove[] = []
  const start = from ?? 0
  const end = from !== undefined ? from + 1 : CHESS_SQUARES

  for (let sq = start; sq < end; sq++) {
    const piece = position.board[sq]
    if (!piece || piece.side !== position.turn) continue
    for (const move of pseudoMovesFrom(position, sq)) {
      const nextBoard = simulateBoardMove(position, move)
      if (!isChessInCheck(nextBoard, position.turn)) {
        legal.push(move)
      }
    }
  }
  return legal
}

function hasAnyLegalMove(position: ChessPosition): boolean {
  for (let sq = 0; sq < CHESS_SQUARES; sq++) {
    const piece = position.board[sq]
    if (!piece || piece.side !== position.turn) continue
    for (const move of pseudoMovesFrom(position, sq)) {
      const nextBoard = simulateBoardMove(position, move)
      if (!isChessInCheck(nextBoard, position.turn)) return true
    }
  }
  return false
}

export function applyChessMoveUnchecked(position: ChessPosition, move: ChessMove): ChessPosition {
  const piece = position.board[move.from]!
  const [fromRow, fromCol] = chessCoords(move.from)
  const [toRow, toCol] = chessCoords(move.to)
  const isEnPassant = piece.type === 'pawn' && move.to === position.enPassant && !position.board[move.to]
  const directTarget = position.board[move.to]
  const capturedType: ChessPieceType | null = isEnPassant ? 'pawn' : directTarget ? directTarget.type : null

  const board = simulateBoardMove(position, move)

  // Update castling rights
  let { p1K, p1Q, p2K, p2Q } = position.castling
  if (piece.type === 'king') {
    if (piece.side === 'p1') { p1K = false; p1Q = false }
    else { p2K = false; p2Q = false }
  }
  if (move.from === 63 || move.to === 63) p1K = false
  if (move.from === 56 || move.to === 56) p1Q = false
  if (move.from === 7 || move.to === 7) p2K = false
  if (move.from === 0 || move.to === 0) p2Q = false
  const castling: CastlingRights = { p1K, p1Q, p2K, p2Q }

  // En passant target square
  const nextEnPassant =
    piece.type === 'pawn' && Math.abs(toRow - fromRow) === 2
      ? chessIndex((fromRow + toRow) / 2, fromCol)
      : null

  const captured = capturedType
    ? {
        p1: position.turn === 'p1' ? [...position.captured.p1, capturedType] : position.captured.p1,
        p2: position.turn === 'p2' ? [...position.captured.p2, capturedType] : position.captured.p2,
      }
    : position.captured

  const halfMoveClock = piece.type === 'pawn' || capturedType !== null ? 0 : position.halfMoveClock + 1
  const nextTurn = opponent(position.turn)
  const inCheck = isChessInCheck(board, nextTurn)

  const key = chessPositionKey(board, nextTurn, castling, nextEnPassant)
  const count = (position.positionCounts[key] ?? 0) + 1
  const positionCounts = { ...position.positionCounts, [key]: count }

  const nextPos: ChessPosition = {
    board,
    turn: nextTurn,
    castling,
    enPassant: nextEnPassant,
    halfMoveClock,
    moveCount: position.moveCount + 1,
    lastMove: move,
    inCheck,
    winner: null,
    endReason: null,
    captured,
    positionCounts,
  }

  if (!hasAnyLegalMove(nextPos)) {
    return {
      ...nextPos,
      winner: inCheck ? position.turn : 'draw',
      endReason: inCheck ? 'checkmate' : 'stalemate',
    }
  }
  if (isInsufficientMaterial(board)) {
    return { ...nextPos, winner: 'draw', endReason: 'insufficient' }
  }
  if (count >= 3) {
    return { ...nextPos, winner: 'draw', endReason: 'repetition' }
  }
  if (halfMoveClock >= 100) {
    return { ...nextPos, winner: 'draw', endReason: 'fifty-move' }
  }
  return nextPos
}

export function playChess(state: ChessState, move: ChessMove): ChessState {
  if (state.winner) return state
  const legal = legalChessMoves(state, move.from)
  const matched = legal.find((m) => m.to === move.to && m.promotion === move.promotion)
  if (!matched) return state
  const { history, ...position } = state
  const next = applyChessMoveUnchecked(position, matched)
  return { ...next, history: [...history, position] }
}

export function agreeChessDraw(state: ChessState): ChessState {
  if (state.winner) return state
  const { history, ...position } = state
  return { ...position, winner: 'draw', endReason: 'agreement', history: [...history, position] }
}

export function undoChessTurn(state: ChessState, mode: PlayMode): ChessState {
  if (!state.history.length) return state
  if (mode === 'pvp') {
    const prev = state.history[state.history.length - 1]
    return { ...prev, history: state.history.slice(0, -1) }
  }
  const idx = lastHumanTurn(state.history)
  if (idx < 0) return state
  return { ...state.history[idx], history: state.history.slice(0, idx) }
}
