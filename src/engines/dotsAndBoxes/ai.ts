import type { AIDifficulty } from '../../types'
import {
  adjacentBoxesForEdge,
  applyDotsMoveUnchecked,
  boxEdgeCount,
  boxIndex,
  legalDotsMoves,
} from './engine'
import type { DotsMove, DotsPosition } from './types'

function maxAdjacentEdges(pos: DotsPosition, move: DotsMove): number {
  let max = 0
  for (const [br, bc] of adjacentBoxesForEdge(pos.boxSize, move)) {
    const c = boxEdgeCount(pos, br, bc)
    if (c > max) max = c
  }
  return max
}

function createsCaptureForEnemy(pos: DotsPosition, move: DotsMove): boolean {
  return adjacentBoxesForEdge(pos.boxSize, move).some(([br, bc]) => boxEdgeCount(pos, br, bc) === 2)
}

/** Estimate how many boxes opponent can greedily chain-capture right after `move`. */
function estimateSacrificeChain(pos: DotsPosition, move: DotsMove): number {
  let sim = applyDotsMoveUnchecked(pos, move)
  if (sim.turn === pos.turn) return 0
  let gained = 0
  for (let step = 0; step < pos.boxSize * pos.boxSize; step++) {
    const capture = legalDotsMoves(sim).find((m) => maxAdjacentEdges(sim, m) === 3)
    if (!capture) break
    const before = sim.scores[0] + sim.scores[1]
    sim = applyDotsMoveUnchecked(sim, capture)
    const after = sim.scores[0] + sim.scores[1]
    gained += after - before
    if (sim.winner) break
  }
  return gained
}

/** Follow forced chain captures starting from `captureMove` to measure chain length. */
function measureOwnChain(pos: DotsPosition, captureMove: DotsMove): { length: number; moves: DotsMove[] } {
  const moves: DotsMove[] = [captureMove]
  let sim = applyDotsMoveUnchecked(pos, captureMove)
  let gained = sim.lastClosedBoxes.length
  while (!sim.winner) {
    const nextCap = legalDotsMoves(sim).find((m) => maxAdjacentEdges(sim, m) === 3)
    if (!nextCap) break
    moves.push(nextCap)
    sim = applyDotsMoveUnchecked(sim, nextCap)
    gained += sim.lastClosedBoxes.length
  }
  return { length: gained, moves }
}

export function chooseDotsMove(
  position: DotsPosition,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
): DotsMove | null {
  const moves = legalDotsMoves(position)
  if (!moves.length) return null

  const captures = moves.filter((m) => maxAdjacentEdges(position, m) === 3)
  const safeMoves = moves.filter((m) => !createsCaptureForEnemy(position, m) && maxAdjacentEdges(position, m) < 3)

  if (difficulty === 'easy') {
    if (captures.length && rng() < 0.85) {
      return captures[Math.floor(rng() * captures.length)]
    }
    return moves[Math.floor(rng() * moves.length)]
  }

  if (difficulty === 'medium') {
    if (captures.length) {
      // Prefer double-box closure first
      captures.sort((a, b) => {
        const aGain = applyDotsMoveUnchecked(position, a).lastClosedBoxes.length
        const bGain = applyDotsMoveUnchecked(position, b).lastClosedBoxes.length
        return bGain - aGain
      })
      return captures[0]
    }
    if (safeMoves.length) {
      return safeMoves[Math.floor(rng() * safeMoves.length)]
    }
    // Minimize chain sacrificed to opponent
    let best = moves[0]
    let minSac = Infinity
    for (const m of moves) {
      const sac = estimateSacrificeChain(position, m)
      if (sac < minSac) {
        minSac = sac
        best = m
      }
    }
    return best
  }

  // Hard: safe-edge discipline + Double-Cross tactic when safe moves are exhausted
  if (captures.length) {
    // Check if there are NO safe moves left and we can take a long chain (>=3 boxes) while keeping control via double-cross
    if (safeMoves.length === 0) {
      const bestCapture = [...captures].sort((a, b) => {
        const aGain = applyDotsMoveUnchecked(position, a).lastClosedBoxes.length
        const bGain = applyDotsMoveUnchecked(position, b).lastClosedBoxes.length
        return bGain - aGain
      })[0]
      const chain = measureOwnChain(position, bestCapture)
      // Simulate taking the full chain: if after taking the full chain we are forced to give away another bigger chain,
      // consider sacrificing the last 2 boxes of a >= 3-box chain (Double-Cross)!
      let afterChain = position
      for (const m of chain.moves) afterChain = applyDotsMoveUnchecked(afterChain, m)
      const remainingMoves = legalDotsMoves(afterChain)
      const nextTurnIsUs = afterChain.turn === position.turn
      if (
        !afterChain.winner &&
        nextTurnIsUs &&
        chain.length >= 3 &&
        remainingMoves.length > 0 &&
        remainingMoves.every((m) => createsCaptureForEnemy(afterChain, m))
      ) {
        let minEnemyNext = Infinity
        for (const rm of remainingMoves) {
          const s = estimateSacrificeChain(afterChain, rm)
          if (s < minEnemyNext) minEnemyNext = s
        }
        if (minEnemyNext >= 3 && chain.moves.length >= 2) {
          // Stop 2 steps before end of chain? Walk up to the point where 2 boxes remain in this chain and play the safe-sacrifice dividing edge
          let preDoubleCross = position
          for (let i = 0; i < chain.moves.length - 2; i++) {
            preDoubleCross = applyDotsMoveUnchecked(preDoubleCross, chain.moves[i])
          }
          // Find the move that gives opponent the final 2 boxes of this chain without completing them ourselves
          const lastTwo = chain.moves.slice(-2)
          const sacrificeEdge = lastTwo[1]
          if (legalDotsMoves(preDoubleCross).some((m) => m.kind === sacrificeEdge.kind && m.row === sacrificeEdge.row && m.col === sacrificeEdge.col)) {
            if (preDoubleCross === position) return sacrificeEdge
          }
        }
      }
    }
    captures.sort((a, b) => {
      const aGain = applyDotsMoveUnchecked(position, a).lastClosedBoxes.length
      const bGain = applyDotsMoveUnchecked(position, b).lastClosedBoxes.length
      return bGain - aGain
    })
    return captures[0]
  }

  if (safeMoves.length) {
    // Prefer edges adjacent to 0-edge boxes before 1-edge boxes
    safeMoves.sort((a, b) => maxAdjacentEdges(position, a) - maxAdjacentEdges(position, b))
    const bestTier = maxAdjacentEdges(position, safeMoves[0])
    const pool = safeMoves.filter((m) => maxAdjacentEdges(position, m) === bestTier)
    return pool[Math.floor(rng() * pool.length)]
  }

  // No safe moves and no captures: pick edge sacrificing the shortest chain
  let best = moves[0]
  let minSac = Infinity
  for (const m of moves) {
    const sac = estimateSacrificeChain(position, m)
    if (sac < minSac) {
      minSac = sac
      best = m
    }
  }
  return best
}

export { boxIndex }
