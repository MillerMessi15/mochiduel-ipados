import type { AIDifficulty } from '../../types'
import { opponent, type Side } from '../board'
import { applyChessMoveUnchecked, chessCoords, legalChessMoves } from './engine'
import type { ChessMove, ChessPieceType, ChessPosition } from './types'

const PIECE_VALUES: Record<ChessPieceType, number> = {
  king: 20000,
  queen: 900,
  rook: 500,
  bishop: 330,
  knight: 320,
  pawn: 100,
}

const PAWN_PST: readonly number[] = [
  0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5,  5, 10, 27, 27, 10,  5,  5,
  0,  0,  0, 24, 24,  0,  0,  0,
  5, -5,-10,  0,  0,-10, -5,  5,
  5, 10, 10,-22,-22, 10, 10,  5,
  0,  0,  0,  0,  0,  0,  0,  0,
]

const KNIGHT_PST: readonly number[] = [
  -50,-40,-30,-30,-30,-30,-40,-50,
  -40,-20,  0,  0,  0,  0,-20,-40,
  -30,  0, 10, 15, 15, 10,  0,-30,
  -30,  5, 15, 20, 20, 15,  5,-30,
  -30,  0, 15, 20, 20, 15,  0,-30,
  -30,  5, 10, 15, 15, 10,  5,-30,
  -40,-20,  0,  5,  5,  0,-20,-40,
  -50,-40,-30,-30,-30,-30,-40,-50,
]

const BISHOP_PST: readonly number[] = [
  -20,-10,-10,-10,-10,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  8, 12, 12,  8,  0,-10,
  -10,  6,  6, 12, 12,  6,  6,-10,
  -10,  0, 12, 12, 12, 12,  0,-10,
  -10, 10, 10, 10, 10, 10, 10,-10,
  -10,  5,  0,  0,  0,  0,  5,-10,
  -20,-10,-10,-10,-10,-10,-10,-20,
]

function pstValue(type: ChessPieceType, side: Side, sq: number): number {
  const [row, col] = chessCoords(sq)
  const idx = (side === 'p1' ? row : 7 - row) * 8 + col
  if (type === 'pawn') return PAWN_PST[idx]
  if (type === 'knight') return KNIGHT_PST[idx]
  if (type === 'bishop') return BISHOP_PST[idx]
  if (type === 'rook') return (side === 'p1' ? row === 1 : row === 6) ? 20 : 0
  if (type === 'queen') return (3 - Math.abs(col - 3.5)) * 3
  return 0
}

function evaluateBoard(pos: ChessPosition, perspective: Side): number {
  if (pos.winner === perspective) return 50000
  if (pos.winner === opponent(perspective)) return -50000
  if (pos.winner === 'draw') return 0

  let score = 0
  for (let i = 0; i < pos.board.length; i++) {
    const p = pos.board[i]
    if (!p) continue
    const val = PIECE_VALUES[p.type] + pstValue(p.type, p.side, i)
    score += p.side === perspective ? val : -val
  }
  if (pos.inCheck) {
    score += pos.turn === perspective ? -30 : 30
  }
  return score
}

function orderMoves(pos: ChessPosition, moves: ChessMove[]): ChessMove[] {
  return [...moves].sort((a, b) => {
    const capA = pos.board[a.to]
    const capB = pos.board[b.to]
    const attA = pos.board[a.from]!
    const attB = pos.board[b.from]!
    const promoA = a.promotion ? PIECE_VALUES[a.promotion] : 0
    const promoB = b.promotion ? PIECE_VALUES[b.promotion] : 0
    const scoreA = (capA ? PIECE_VALUES[capA.type] * 10 - PIECE_VALUES[attA.type] : 0) + promoA
    const scoreB = (capB ? PIECE_VALUES[capB.type] * 10 - PIECE_VALUES[attB.type] : 0) + promoB
    return scoreB - scoreA
  })
}

function quiescence(
  pos: ChessPosition,
  alpha: number,
  beta: number,
  maximizing: boolean,
  perspective: Side,
  depthLeft: number,
  deadline: number,
): number {
  const standPat = evaluateBoard(pos, perspective)
  if (depthLeft <= 0 || pos.winner || Date.now() >= deadline) return standPat

  const captures = orderMoves(
    pos,
    legalChessMoves(pos).filter((m) => pos.board[m.to] !== null || m.promotion !== undefined),
  )

  if (maximizing) {
    let best = Math.max(alpha, standPat)
    if (best >= beta) return best
    for (const move of captures) {
      if (Date.now() >= deadline) break
      const next = applyChessMoveUnchecked(pos, move)
      const val = quiescence(next, best, beta, false, perspective, depthLeft - 1, deadline)
      if (val > best) best = val
      if (best >= beta) break
    }
    return best
  }

  let best = Math.min(beta, standPat)
  if (alpha >= best) return best
  for (const move of captures) {
    if (Date.now() >= deadline) break
    const next = applyChessMoveUnchecked(pos, move)
    const val = quiescence(next, alpha, best, true, perspective, depthLeft - 1, deadline)
    if (val < best) best = val
    if (alpha >= best) break
  }
  return best
}

function alphaBeta(
  pos: ChessPosition,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  perspective: Side,
  useQuiescence: boolean,
  deadline: number,
): number {
  if (pos.winner) {
    if (pos.winner === perspective) return 50000 + depth * 50
    if (pos.winner === opponent(perspective)) return -50000 - depth * 50
    return 0
  }
  if (depth <= 0 || Date.now() >= deadline) {
    return useQuiescence
      ? quiescence(pos, alpha, beta, maximizing, perspective, 2, deadline)
      : evaluateBoard(pos, perspective)
  }

  const moves = orderMoves(pos, legalChessMoves(pos))
  if (!moves.length) return evaluateBoard(pos, perspective)

  if (maximizing) {
    let best = -Infinity
    for (const move of moves) {
      if (Date.now() >= deadline) break
      const next = applyChessMoveUnchecked(pos, move)
      const val = alphaBeta(next, depth - 1, alpha, beta, false, perspective, useQuiescence, deadline)
      if (val > best) best = val
      if (best > alpha) alpha = best
      if (alpha >= beta) break
    }
    return best === -Infinity ? evaluateBoard(pos, perspective) : best
  }

  let best = Infinity
  for (const move of moves) {
    if (Date.now() >= deadline) break
    const next = applyChessMoveUnchecked(pos, move)
    const val = alphaBeta(next, depth - 1, alpha, beta, true, perspective, useQuiescence, deadline)
    if (val < best) best = val
    if (best < beta) beta = best
    if (alpha >= beta) break
  }
  return best === Infinity ? evaluateBoard(pos, perspective) : best
}

export function chooseChessMove(
  position: ChessPosition,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
): ChessMove | null {
  const moves = orderMoves(position, legalChessMoves(position))
  if (!moves.length) return null

  const perspective = position.turn
  if (difficulty === 'easy') {
    const scored = moves.map((move) => {
      const next = applyChessMoveUnchecked(position, move)
      return { move, score: evaluateBoard(next, perspective) + (rng() - 0.5) * 240 }
    })
    scored.sort((a, b) => b.score - a.score)
    const pool = scored.slice(0, Math.min(3, scored.length))
    return pool[Math.floor(rng() * pool.length)]?.move ?? scored[0].move
  }

  const depth = difficulty === 'medium' ? 2 : 3
  const useQuiescence = difficulty === 'hard'
  const deadline = Date.now() + (difficulty === 'medium' ? 240 : 320)

  let bestMove = moves[0]
  let bestScore = -Infinity
  let alpha = -Infinity

  for (const move of moves) {
    const next = applyChessMoveUnchecked(position, move)
    if (next.winner === perspective) return move
    const score = alphaBeta(next, depth - 1, alpha, Infinity, false, perspective, useQuiescence, deadline)
    const tiebreak = score + (rng() - 0.5) * 1e-3
    if (tiebreak > bestScore) {
      bestScore = tiebreak
      bestMove = move
    }
    if (score > alpha) alpha = score
    if (Date.now() >= deadline) break
  }

  return bestMove
}
