import type { AIDifficulty } from '../../types'
import { coords, type Coord } from '../board'
import { bitCount, boardMasks, cornerBits, flipsFor, indices, legalBits, squareBits } from './bitboard'
import type { ReversiPosition } from './types'

const weights = [
  100, -24, 12, 7, 7, 12, -24, 100,
  -24, -45, -4, -3, -3, -4, -45, -24,
  12, -4, 7, 3, 3, 7, -4, 12,
  7, -3, 3, 1, 1, 3, -3, 7,
  7, -3, 3, 1, 1, 3, -3, 7,
  12, -4, 7, 3, 3, 7, -4, 12,
  -24, -45, -4, -3, -3, -4, -45, -24,
  100, -24, 12, 7, 7, 12, -24, 100,
]
const edgesFromCorner = [
  [0, 1, 8], [7, -1, 8], [56, 1, -8], [63, -1, -8],
] as const
const searchBudget = 306

interface Choice {
  index: number
  flipped: bigint
}
interface SearchEntry {
  depth: number
  value: number
  bound: 'exact' | 'lower' | 'upper'
}

function weighted(mask: bigint): number {
  return indices(mask).reduce((sum, index) => sum + weights[index], 0)
}

function stableEdges(mask: bigint): number {
  let stable = mask & cornerBits
  for (const [corner, horizontal, vertical] of edgesFromCorner) {
    if (!(mask & squareBits[corner])) continue
    for (const step of [horizontal, vertical]) {
      for (let offset = 1; offset < 8; offset++) {
        const bit = squareBits[corner + step * offset]
        if (!(mask & bit)) break
        stable |= bit
      }
    }
  }
  return bitCount(stable)
}

function orderMoves(moves: bigint, player: bigint, enemy: bigint): Choice[] {
  return indices(moves).map((index) => {
    const flipped = flipsFor(squareBits[index], player, enemy)
    return { index, flipped, score: weights[index] }
  }).sort((a, b) => b.score - a.score || a.index - b.index)
}

function orderedEnding(moves: bigint, player: bigint, enemy: bigint) {
  return indices(moves).map((index) => {
    const placed = squareBits[index]
    const flipped = flipsFor(placed, player, enemy)
    const replies = legalBits(enemy ^ flipped, player | flipped | placed)
    const score = weights[index] / 3 - 9 * bitCount(replies) - 16 * bitCount(replies & cornerBits)
    return { index, flipped, replies, score }
  }).sort((a, b) => b.score - a.score || a.index - b.index)
}

export function chooseReversiMove(state: ReversiPosition, difficulty: AIDifficulty,
  rng: () => number = Math.random, now: () => number = Date.now): Coord | null {
  if (state.winner) return null
  const deadline = now() + searchBudget
  const [first, second] = boardMasks(state.board)
  const [ours, theirs] = state.turn === 'p1' ? [first, second] : [second, first]
  const moves = legalBits(ours, theirs)
  if (!moves) return null

  const empty = 64 - bitCount(ours | theirs)
  const solveEnding = difficulty === 'hard' && empty <= 12
  const priorityMoves = difficulty !== 'easy' && !solveEnding && (moves & cornerBits)
  const choices = orderMoves(priorityMoves || moves, ours, theirs)
  if (choices.length === 1) return coords(8, choices[0].index)
  if (difficulty === 'easy') {
    const pick = rng() < 0.65 ? choices[Math.floor(rng() * choices.length)] ?? choices[0]
      : choices.reduce((best, move) => bitCount(move.flipped) > bitCount(best.flipped) ? move : best)
    return coords(8, pick.index)
  }

  // Solve terminal disc margin directly when the remaining tree is small.
  if (solveEnding) {
    const empties = ((1n << 64n) - 1n) ^ (ours | theirs)
    const memo = new Map<bigint, SearchEntry>()
    let visited = 0
    let expired = false

    function finalMargin(player: bigint, enemy: bigint, vacant: bigint, margin: number): number {
      const flipped = flipsFor(vacant, player, enemy)
      if (flipped) return margin + 1 + 2 * bitCount(flipped)
      const enemyFlips = flipsFor(vacant, enemy, player)
      return enemyFlips ? margin - 1 - 2 * bitCount(enemyFlips) : margin
    }

    function lastTwo(player: bigint, enemy: bigint, vacancies: bigint, margin: number, canPass = true): number {
      const first = vacancies & -vacancies
      const second = vacancies ^ first
      const firstFlips = flipsFor(first, player, enemy)
      const secondFlips = flipsFor(second, player, enemy)
      if (!firstFlips && !secondFlips) return canPass ? -lastTwo(enemy, player, vacancies, -margin, false) : margin
      const firstValue = firstFlips
        ? -finalMargin(enemy ^ firstFlips, player | firstFlips | first, second, -margin - 1 - 2 * bitCount(firstFlips)) : -65
      const secondValue = secondFlips
        ? -finalMargin(enemy ^ secondFlips, player | secondFlips | second, first, -margin - 1 - 2 * bitCount(secondFlips)) : -65
      return Math.max(firstValue, secondValue)
    }

    function solve(player: bigint, enemy: bigint, vacancies: bigint, remaining: number,
      margin: number, alpha: number, beta: number, knownMoves?: bigint): number {
      if ((++visited & 63) === 0 && now() >= deadline) expired = true
      if (expired || !remaining) return margin
      if (remaining === 1) return finalMargin(player, enemy, vacancies, margin)
      if (remaining === 2) return lastTwo(player, enemy, vacancies, margin)

      const available = knownMoves ?? legalBits(player, enemy)
      if (!available) {
        const replies = legalBits(enemy, player)
        return replies ? -solve(enemy, player, vacancies, remaining, -margin, -beta, -alpha, replies) : margin
      }

      const useMemo = remaining >= 4
      const key = useMemo ? (player << 64n) | enemy : 0n
      const hit = useMemo ? memo.get(key) : undefined
      if (hit?.bound === 'exact' || (hit?.bound === 'lower' && hit.value >= beta)
        || (hit?.bound === 'upper' && hit.value <= alpha)) return hit.value

      const initialAlpha = alpha
      let best = -65
      const order = remaining >= 6 ? orderedEnding(available, player, enemy)
        : indices(available).map((index) => ({ index, flipped: flipsFor(squareBits[index], player, enemy), replies: undefined }))
      for (const { index, flipped, replies } of order) {
        const bit = squareBits[index]
        const value = -solve(enemy ^ flipped, player | flipped | bit, vacancies ^ bit, remaining - 1,
          -margin - 1 - 2 * bitCount(flipped), -beta, -alpha, replies)
        if (expired) return 0
        best = Math.max(best, value)
        alpha = Math.max(alpha, value)
        if (alpha >= beta) break
      }
      if (useMemo) memo.set(key, { depth: remaining, value: best, bound: best <= initialAlpha ? 'upper' : best >= beta ? 'lower' : 'exact' })
      return best
    }

    let selected = choices[0].index
    let best = -65
    const margin = bitCount(ours) - bitCount(theirs)
    for (const { index, flipped, replies } of orderedEnding(moves, ours, theirs)) {
      const bit = squareBits[index]
      const value = -solve(theirs ^ flipped, ours | flipped | bit, empties ^ bit, empty - 1,
        -margin - 1 - 2 * bitCount(flipped), -65, -best, replies)
      if (expired) break
      if (value > best) {
        best = value
        selected = index
      }
    }
    return coords(8, selected)
  }


  let outOfTime = false
  let nodes = 0
  const table = new Map<bigint, SearchEntry>()
  const hard = difficulty === 'hard'

  function search(player: bigint, enemy: bigint, depth: number, alpha: number, beta: number): number {
    if ((++nodes & 15) === 0 && now() >= deadline) outOfTime = true
    if (outOfTime) return 0
    const key = (player << 64n) | enemy
    const previous = table.get(key)
    if (previous && previous.depth >= depth) {
      if (previous.bound === 'exact') return previous.value
      if (previous.bound === 'lower' && previous.value >= beta) return previous.value
      if (previous.bound === 'upper' && previous.value <= alpha) return previous.value
    }
    const available = legalBits(player, enemy)
    if (!available) {
      if (legalBits(enemy, player)) return -search(enemy, player, depth, -beta, -alpha)
      const margin = bitCount(player) - bitCount(enemy)
      return margin + Math.sign(margin) * 10_000
    }
    if (depth === 0) {
      const positional = weighted(player) - weighted(enemy)
      if (!hard) return positional
      const mobility = bitCount(available) - bitCount(legalBits(enemy, player))
      return positional + 9 * mobility + 16 * (stableEdges(player) - stableEdges(enemy))
    }

    const initialAlpha = alpha
    let value = -Infinity
    for (const { index, flipped } of orderMoves(available, player, enemy)) {
      const score = -search(enemy ^ flipped, player | flipped | squareBits[index], depth - 1, -beta, -alpha)
      if (outOfTime) return 0
      value = Math.max(value, score)
      alpha = Math.max(alpha, value)
      if (alpha >= beta) break
    }
    table.set(key, { value, depth, bound: value <= initialAlpha ? 'upper' : value >= beta ? 'lower' : 'exact' })
    return value
  }

  let best = choices[0]
  function chooseAtDepth(depth: number): void {
    let value = -Infinity
    let pick = best
    for (const choice of [best, ...choices.filter((candidate) => candidate !== best)]) {
      const { index, flipped } = choice
      if (now() >= deadline) outOfTime = true
      if (outOfTime) return
      const score = -search(theirs ^ flipped, ours | flipped | squareBits[index], depth - 1, -Infinity, -value)
      if (outOfTime) return
      if (score > value) {
        value = score
        pick = choice
      }
    }
    best = pick
  }

  chooseAtDepth(2)
  if (hard) chooseAtDepth(4)
  return coords(8, best.index)
}
