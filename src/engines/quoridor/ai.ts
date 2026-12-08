import type { AIDifficulty } from '../../types'
import { opponent, type Coord, type Side } from '../board'
import {
  applyQuoridorMoveUnchecked,
  canPlaceWall,
  goalRowFor,
  legalPawnMoves,
  shortestPathLength,
} from './engine'
import type { QuoridorMove, QuoridorPosition, QuoridorWall } from './types'

function evaluateQuoridor(pos: QuoridorPosition, perspective: Side): number {
  if (pos.winner === perspective) return 50000
  if (pos.winner === opponent(perspective)) return -50000

  const enemy = opponent(perspective)
  const myDist = shortestPathLength(pos.size, pos.walls, pos.pawns[perspective], goalRowFor(pos.size, perspective)) ?? 99
  const enemyDist = shortestPathLength(pos.size, pos.walls, pos.pawns[enemy], goalRowFor(pos.size, enemy)) ?? 99

  return (enemyDist - myDist) * 100 + (pos.wallsLeft[perspective] - pos.wallsLeft[enemy]) * 16
}

function candidateWalls(pos: QuoridorPosition): QuoridorWall[] {
  if (pos.wallsLeft[pos.turn] <= 0) return []
  const enemy = opponent(pos.turn)
  const [er, ec] = pos.pawns[enemy]
  const [mr, mc] = pos.pawns[pos.turn]
  const candidates: QuoridorWall[] = []
  const seen = new Set<string>()

  const pushIfValid = (row: number, col: number, orientation: 'h' | 'v') => {
    const key = `${row},${col},${orientation}`
    if (seen.has(key)) return
    seen.add(key)
    const wall: QuoridorWall = { row, col, orientation }
    if (canPlaceWall(pos, wall).ok) candidates.push(wall)
  }

  // Focus around enemy & own pawns plus immediate front rows
  for (let dr = -2; dr <= 1; dr++) {
    for (let dc = -2; dc <= 1; dc++) {
      pushIfValid(er + dr, ec + dc, 'h')
      pushIfValid(er + dr, ec + dc, 'v')
      pushIfValid(mr + dr, mc + dc, 'h')
      pushIfValid(mr + dr, mc + dc, 'v')
    }
  }
  return candidates
}

function bestPawnMove(pos: QuoridorPosition, perspective: Side): { move: QuoridorMove; score: number } | null {
  const pawnMoves = legalPawnMoves(pos)
  if (!pawnMoves.length) return null
  let best: Coord = pawnMoves[0]
  let bestScore = -Infinity
  for (const to of pawnMoves) {
    const move: QuoridorMove = { kind: 'pawn', to }
    const next = applyQuoridorMoveUnchecked(pos, move)
    if (next.winner === perspective) return { move, score: 50000 }
    const sc = evaluateQuoridor(next, perspective)
    if (sc > bestScore) {
      bestScore = sc
      best = to
    }
  }
  return { move: { kind: 'pawn', to: best }, score: bestScore }
}

function generateTopMoves(pos: QuoridorPosition, perspective: Side, maxWalls: number): QuoridorMove[] {
  const pawnMoves: QuoridorMove[] = legalPawnMoves(pos).map((to) => ({ kind: 'pawn', to }))
  const walls = candidateWalls(pos).map((wall) => ({ kind: 'wall' as const, wall }))

  const scoredWalls = walls
    .map((move) => ({ move, score: evaluateQuoridor(applyQuoridorMoveUnchecked(pos, move), perspective) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, maxWalls)
    .map((entry) => entry.move)

  const scoredPawns = pawnMoves
    .map((move) => ({ move, score: evaluateQuoridor(applyQuoridorMoveUnchecked(pos, move), perspective) }))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.move)

  return [...scoredPawns, ...scoredWalls]
}

export function chooseQuoridorMove(
  position: QuoridorPosition,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
): QuoridorMove | null {
  const pawnBest = bestPawnMove(position, position.turn)
  if (!pawnBest) return null
  if (pawnBest.score >= 50000) return pawnBest.move

  const perspective = position.turn
  if (difficulty === 'easy') {
    const walls = candidateWalls(position)
    if (walls.length && rng() < 0.22) {
      return { kind: 'wall', wall: walls[Math.floor(rng() * walls.length)] }
    }
    const pawnMoves = legalPawnMoves(position)
    if (pawnMoves.length > 1 && rng() < 0.25) {
      return { kind: 'pawn', to: pawnMoves[Math.floor(rng() * pawnMoves.length)] }
    }
    return pawnBest.move
  }

  if (difficulty === 'medium') {
    const moves = generateTopMoves(position, perspective, 18)
    let bestMove = moves[0]
    let bestScore = -Infinity
    for (const move of moves) {
      const next = applyQuoridorMoveUnchecked(position, move)
      const score = evaluateQuoridor(next, perspective) + (rng() - 0.5) * 2
      if (score > bestScore) {
        bestScore = score
        bestMove = move
      }
    }
    return bestMove
  }

  // Hard: 2-ply search over pruned pawn + top wall moves
  const deadline = Date.now() + 320
  const rootMoves = generateTopMoves(position, perspective, 14)
  let bestMove = rootMoves[0]
  let bestScore = -Infinity
  let alpha = -Infinity

  for (const move of rootMoves) {
    const afterMine = applyQuoridorMoveUnchecked(position, move)
    if (afterMine.winner === perspective) return move

    const replies = generateTopMoves(afterMine, opponent(perspective), 10)
    let worstForMe = Infinity
    for (const reply of replies) {
      if (Date.now() >= deadline) break
      const afterReply = applyQuoridorMoveUnchecked(afterMine, reply)
      const val = evaluateQuoridor(afterReply, perspective)
      if (val < worstForMe) worstForMe = val
      if (worstForMe <= alpha) break
    }
    if (worstForMe === Infinity) worstForMe = evaluateQuoridor(afterMine, perspective)
    const tiebreak = worstForMe + (rng() - 0.5) * 0.5
    if (tiebreak > bestScore) {
      bestScore = tiebreak
      bestMove = move
    }
    if (worstForMe > alpha) alpha = worstForMe
    if (Date.now() >= deadline) break
  }

  return bestMove
}
