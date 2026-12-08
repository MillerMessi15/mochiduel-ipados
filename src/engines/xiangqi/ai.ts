import type { AIDifficulty } from '../../types'
import { opponent, type Side } from '../board'
import {
  XIANGQI_COLS,
  XIANGQI_ROWS,
  applyXiangqiMoveUnchecked,
  legalXiangqiMoves,
  xiangqiCoords,
} from './engine'
import type { XiangqiMove, XiangqiPieceType, XiangqiPosition } from './types'

const PIECE_VALUES: Record<XiangqiPieceType, number> = {
  general: 10000,
  chariot: 900,
  cannon: 450,
  horse: 400,
  elephant: 200,
  advisor: 200,
  soldier: 100,
}

function positionBonus(type: XiangqiPieceType, side: Side, row: number, col: number): number {
  const r = side === 'p1' ? row : XIANGQI_ROWS - 1 - row
  const centerDist = Math.abs(col - 4)
  if (type === 'soldier') {
    if (r <= 4) {
      // Crossed river: high value especially near palace
      return 65 + (4 - r) * 12 + (4 - centerDist) * 10
    }
    return (4 - centerDist) * 3
  }
  if (type === 'cannon') {
    return (4 - centerDist) * 8 + (r <= 4 ? 12 : 0)
  }
  if (type === 'horse') {
    return (4 - centerDist) * 6 + (r <= 6 ? 18 : 0)
  }
  if (type === 'chariot') {
    return (4 - centerDist) * 5 + (r <= 4 ? 20 : 0)
  }
  return 0
}

function evaluateBoard(pos: XiangqiPosition, perspective: Side): number {
  if (pos.winner === perspective) return 50000
  if (pos.winner === opponent(perspective)) return -50000
  if (pos.winner === 'draw') return 0

  let score = 0
  for (let i = 0; i < pos.board.length; i++) {
    const piece = pos.board[i]
    if (!piece) continue
    const [r, c] = xiangqiCoords(i)
    const val = PIECE_VALUES[piece.type] + positionBonus(piece.type, piece.side, r, c)
    score += piece.side === perspective ? val : -val
  }
  if (pos.inCheck) {
    score += pos.turn === perspective ? -35 : 35
  }
  return score
}

function orderMoves(pos: XiangqiPosition, moves: XiangqiMove[]): XiangqiMove[] {
  return [...moves].sort((a, b) => {
    const capA = pos.board[a.to]
    const capB = pos.board[b.to]
    const attA = pos.board[a.from]!
    const attB = pos.board[b.from]!
    const scoreA = capA ? PIECE_VALUES[capA.type] * 10 - PIECE_VALUES[attA.type] : 0
    const scoreB = capB ? PIECE_VALUES[capB.type] * 10 - PIECE_VALUES[attB.type] : 0
    return scoreB - scoreA
  })
}

function quiescence(
  pos: XiangqiPosition,
  alpha: number,
  beta: number,
  maximizing: boolean,
  perspective: Side,
  depthLeft: number,
  deadline: number,
): number {
  const standPat = evaluateBoard(pos, perspective)
  if (depthLeft <= 0 || pos.winner || Date.now() >= deadline) return standPat

  if (maximizing) {
    let best = Math.max(alpha, standPat)
    if (best >= beta) return best
    const captures = orderMoves(pos, legalXiangqiMoves(pos).filter((m) => pos.board[m.to] !== null))
    for (const move of captures) {
      if (Date.now() >= deadline) break
      const next = applyXiangqiMoveUnchecked(pos, move)
      const val = quiescence(next, best, beta, false, perspective, depthLeft - 1, deadline)
      if (val > best) best = val
      if (best >= beta) break
    }
    return best
  }

  let best = Math.min(beta, standPat)
  if (alpha >= best) return best
  const captures = orderMoves(pos, legalXiangqiMoves(pos).filter((m) => pos.board[m.to] !== null))
  for (const move of captures) {
    if (Date.now() >= deadline) break
    const next = applyXiangqiMoveUnchecked(pos, move)
    const val = quiescence(next, alpha, best, true, perspective, depthLeft - 1, deadline)
    if (val < best) best = val
    if (alpha >= best) break
  }
  return best
}

function alphaBeta(
  pos: XiangqiPosition,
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

  const moves = orderMoves(pos, legalXiangqiMoves(pos))
  if (!moves.length) return evaluateBoard(pos, perspective)

  if (maximizing) {
    let best = -Infinity
    for (const move of moves) {
      if (Date.now() >= deadline) break
      const next = applyXiangqiMoveUnchecked(pos, move)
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
    const next = applyXiangqiMoveUnchecked(pos, move)
    const val = alphaBeta(next, depth - 1, alpha, beta, true, perspective, useQuiescence, deadline)
    if (val < best) best = val
    if (best < beta) beta = best
    if (alpha >= beta) break
  }
  return best === Infinity ? evaluateBoard(pos, perspective) : best
}

export function chooseXiangqiMove(
  position: XiangqiPosition,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
): XiangqiMove | null {
  const moves = orderMoves(position, legalXiangqiMoves(position))
  if (!moves.length) return null

  const perspective = position.turn
  if (difficulty === 'easy') {
    const scored = moves.map((move) => {
      const next = applyXiangqiMoveUnchecked(position, move)
      return { move, score: evaluateBoard(next, perspective) + (rng() - 0.5) * 260 }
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
    const next = applyXiangqiMoveUnchecked(position, move)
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

export { XIANGQI_COLS }
