import type { AIDifficulty } from '../../types'
import { opponent, type Side } from '../board'
import { GOBBLET_LINES, applyGobbletMoveUnchecked, legalGobbletMoves, topPiece } from './engine'
import type { GobbletMove, GobbletPosition } from './types'

const CELL_WEIGHT: readonly number[] = [10, 4, 10, 4, 18, 4, 10, 4, 10]

function evaluateGobblet(pos: GobbletPosition, perspective: Side): number {
  if (pos.winner === perspective) return 50000
  if (pos.winner === opponent(perspective)) return -50000
  if (pos.winner === 'draw') return 0

  const enemy = opponent(perspective)
  let score = 0

  for (let i = 0; i < 9; i++) {
    const top = topPiece(pos.cells[i])
    if (!top) continue
    const val = top.size * 12 + CELL_WEIGHT[i]
    score += top.side === perspective ? val : -val
  }

  for (const line of GOBBLET_LINES) {
    let mine = 0
    let theirs = 0
    let mySizes = 0
    let theirSizes = 0
    for (const idx of line) {
      const top = topPiece(pos.cells[idx])
      if (!top) continue
      if (top.side === perspective) {
        mine++
        mySizes += top.size
      } else {
        theirs++
        theirSizes += top.size
      }
    }
    if (mine === 2 && theirs === 0) score += 90 + mySizes * 5
    else if (theirs === 2 && mine === 0) score -= 95 + theirSizes * 5
    else if (mine === 2 && theirs === 1) {
      const blocker = line.map((i) => topPiece(pos.cells[i])).find((p) => p?.side === enemy)
      score += blocker && blocker.size < 3 ? 35 : 10
    } else if (theirs === 2 && mine === 1) {
      const blocker = line.map((i) => topPiece(pos.cells[i])).find((p) => p?.side === perspective)
      score -= blocker && blocker.size < 3 ? 40 : 12
    }
  }

  score += (pos.reserves[perspective][3] - pos.reserves[enemy][3]) * 14
  return score
}

function orderMoves(pos: GobbletPosition, moves: GobbletMove[], perspective: Side): GobbletMove[] {
  return [...moves].sort((a, b) => {
    const nextA = applyGobbletMoveUnchecked(pos, a)
    const nextB = applyGobbletMoveUnchecked(pos, b)
    if (nextA.winner === perspective && nextB.winner !== perspective) return -1
    if (nextB.winner === perspective && nextA.winner !== perspective) return 1
    return evaluateGobblet(nextB, perspective) - evaluateGobblet(nextA, perspective)
  })
}

function alphaBeta(
  pos: GobbletPosition,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  perspective: Side,
  deadline: number,
): number {
  if (pos.winner) {
    if (pos.winner === perspective) return 50000 + depth * 100
    if (pos.winner === opponent(perspective)) return -50000 - depth * 100
    return 0
  }
  if (depth <= 0 || Date.now() >= deadline) return evaluateGobblet(pos, perspective)

  const moves = orderMoves(pos, legalGobbletMoves(pos), pos.turn)
  if (!moves.length) return evaluateGobblet(pos, perspective)

  if (maximizing) {
    let best = -Infinity
    for (const move of moves) {
      if (Date.now() >= deadline) break
      const val = alphaBeta(applyGobbletMoveUnchecked(pos, move), depth - 1, alpha, beta, false, perspective, deadline)
      if (val > best) best = val
      if (best > alpha) alpha = best
      if (alpha >= beta) break
    }
    return best === -Infinity ? evaluateGobblet(pos, perspective) : best
  }

  let best = Infinity
  for (const move of moves) {
    if (Date.now() >= deadline) break
    const val = alphaBeta(applyGobbletMoveUnchecked(pos, move), depth - 1, alpha, beta, true, perspective, deadline)
    if (val < best) best = val
    if (best < beta) beta = best
    if (alpha >= beta) break
  }
  return best === Infinity ? evaluateGobblet(pos, perspective) : best
}

export function chooseGobbletMove(
  position: GobbletPosition,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
): GobbletMove | null {
  const rawMoves = legalGobbletMoves(position)
  if (!rawMoves.length) return null

  const perspective = position.turn
  const moves = orderMoves(position, rawMoves, perspective)

  if (difficulty === 'easy') {
    const scored = moves.map((move) => {
      const next = applyGobbletMoveUnchecked(position, move)
      return { move, score: evaluateGobblet(next, perspective) + (rng() - 0.5) * 140 }
    })
    scored.sort((a, b) => b.score - a.score)
    const pool = scored.slice(0, Math.min(4, scored.length))
    return pool[Math.floor(rng() * pool.length)]?.move ?? scored[0].move
  }

  const depth = difficulty === 'medium' ? 2 : 3
  const deadline = Date.now() + (difficulty === 'medium' ? 220 : 320)

  let bestMove = moves[0]
  let bestScore = -Infinity
  let alpha = -Infinity

  for (const move of moves) {
    const next = applyGobbletMoveUnchecked(position, move)
    if (next.winner === perspective) return move
    const score = alphaBeta(next, depth - 1, alpha, Infinity, false, perspective, deadline)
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
