import type { AIDifficulty } from '../../types'
import { coords, opponent, type Coord, type Side, type Stone } from '../board'
import { lineDirections } from './engine'
import type { GomokuPosition } from './types'

const five = 1_000_000
const openFour = 30_000
const closedFour = 3_800
const openThree = 900
const closedThree = 150
const openTwo = 36
const searchWin = 10_000_000
const searchBudget = 230

interface Candidate { index: number; attack: number; defend: number; priority: number }

function linePattern(board: readonly Stone[], size: number, row: number, col: number,
  player: Side, dr: number, dc: number): number {
  // Eight neighbors are sufficient to see all five-cell windows through the proposed stone.
  let pattern = ''
  for (let step = -4; step <= 4; step++) {
    const r = row + step * dr
    const c = col + step * dc
    const stone = r < 0 || c < 0 || r >= size || c >= size ? '#' : board[r * size + c]
    pattern += step === 0 || stone === player ? 'x' : stone === null ? '.' : '#'
  }
  let winningPoints = 0
  let strongest = 0
  for (let start = 0; start <= 4; start++) {
    const segment = pattern.slice(start, start + 5)
    if (segment.includes('#')) continue
    const firstGap = segment.indexOf('.')
    if (firstGap < 0) return five
    const lastGap = segment.lastIndexOf('.')
    if (firstGap === lastGap) winningPoints |= 1 << (start + firstGap)
    else if (segment.split('x').length === 4) strongest = Math.max(strongest, closedThree)
  }
  if (winningPoints) return (winningPoints & (winningPoints - 1)) ? openFour : closedFour
  const shapes = [
    ['.xxx..', '..xxx.', '.xx.x.', '.x.xx.'],
    ['..xx..', '.x.x.', '.x..x.'],
  ] as const
  for (let tier = 0; tier < shapes.length; tier++) {
    for (const shape of shapes[tier]) {
      for (let start = Math.max(0, 4 - shape.length + 1); start <= 4 && start + shape.length <= 9; start++) {
        if (shape[4 - start] === 'x' && pattern.startsWith(shape, start)) return tier === 0 ? openThree : Math.max(strongest, openTwo)
      }
    }
  }
  return strongest
}

function stoneScore(board: readonly Stone[], size: number, row: number, col: number, player: Side): number {
  let score = 0
  let threes = 0
  let fours = 0
  for (const [dr, dc] of lineDirections) {
    const shape = linePattern(board, size, row, col, player, dr, dc)
    if (shape === five) return five
    score += shape
    if (shape >= closedFour) fours++
    if (shape === openThree) threes++
  }
  if (fours >= 2) return score + openFour
  if (fours && threes) return score + 2 * closedFour
  return score + (threes >= 2 ? 2 * openThree : 0)
}

function candidates(board: readonly Stone[], size: number, turn: Side): Candidate[] {
  const nearby = new Uint8Array(board.length)
  board.forEach((stone, index) => {
    if (!stone) return
    const row = Math.floor(index / size)
    const col = index % size
    for (let r = Math.max(0, row - 2); r <= Math.min(size - 1, row + 2); r++) {
      for (let c = Math.max(0, col - 2); c <= Math.min(size - 1, col + 2); c++) nearby[r * size + c] = 1
    }
  })
  const ranked: Candidate[] = []
  const enemy = opponent(turn)
  const center = (size - 1) / 2
  for (let index = 0; index < board.length; index++) {
    if (!nearby[index] || board[index] !== null) continue
    const row = Math.floor(index / size)
    const col = index % size
    const attack = stoneScore(board, size, row, col, turn)
    const defend = stoneScore(board, size, row, col, enemy)
    const proximity = (size - Math.abs(center - row) - Math.abs(center - col)) / size
    ranked.push({ index, attack, defend, priority: Math.max(attack, defend * 0.95) + Math.min(attack, defend) * 0.3 + proximity })
  }
  return ranked.sort((a, b) => b.priority - a.priority || a.index - b.index)
}

function tacticalMoves(ranked: Candidate[]): Candidate[] {
  const wins = ranked.filter(({ attack }) => attack === five)
  if (wins.length) return wins
  const threats = ranked.filter(({ defend }) => defend === five)
  return threats.length ? threats : ranked
}

export function chooseGomokuMove(state: GomokuPosition, difficulty: AIDifficulty,
  rng: () => number = Math.random, now: () => number = Date.now): Coord | null {
  if (state.winner) return null
  const { boardSize: size, turn } = state
  const board = [...state.board]
  if (board.every((stone) => stone === null)) return [Math.floor(size / 2), Math.floor(size / 2)]
  const deadline = now() + searchBudget
  const ranked = tacticalMoves(candidates(board, size, turn))
  const first = ranked[0]
  if (!first) return null
  if (first.attack === five || (first.defend === five && ranked.length === 1 && difficulty !== 'easy')) {
    return coords(size, first.index)
  }
  if (difficulty === 'easy') {
    const leading = ranked.slice(0, 4)
    return coords(size, (rng() < 0.7 ? first : leading[Math.floor(rng() * leading.length)] ?? first).index)
  }

  let outOfTime = false
  function expired(): boolean {
    if (now() >= deadline) outOfTime = true
    return outOfTime
  }

  function search(player: Side, remaining: number, alpha: number, beta: number): number {
    if (expired()) return 0
    const available = tacticalMoves(candidates(board, size, player))
    if (!available.length) return 0
    if (available[0].attack === five) return searchWin + remaining
    if (available.filter(({ defend }) => defend === five).length > 1) return -searchWin - remaining + 1
    if (remaining === 0) {
      return available.reduce((best, move) => Math.max(best, move.attack), 0)
        - available.reduce((best, move) => Math.max(best, move.defend), 0) * 1.08
    }
    let best = -Infinity
    for (const move of available.slice(0, 7)) {
      board[move.index] = player
      const value = -search(opponent(player), remaining - 1, -beta, -alpha)
      board[move.index] = null
      if (outOfTime) return 0
      best = Math.max(best, value)
      alpha = Math.max(alpha, best)
      if (alpha >= beta) break
    }
    return best
  }

  let chosen = first
  const maxDepth = difficulty === 'hard' ? 4 : 2
  for (let depth = 2; depth <= maxDepth; depth++) {
    let best = -Infinity
    let bestMove = chosen
    const ordered = [chosen, ...ranked.filter((move) => move !== chosen)].slice(0, difficulty === 'hard' ? 9 : 12)
    for (const move of ordered) {
      board[move.index] = turn
      const value = -search(opponent(turn), depth - 1, -Infinity, -best)
      board[move.index] = null
      if (outOfTime) return coords(size, chosen.index)
      if (value > best) {
        best = value
        bestMove = move
      }
    }
    chosen = bestMove
    if (Math.abs(best) >= searchWin) break
  }
  return coords(size, chosen.index)
}
