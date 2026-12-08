import type { Stone } from '../board'

const allSquares = (1n << 64n) - 1n
const exceptLeft = 0xfefefefefefefefen
const exceptRight = 0x7f7f7f7f7f7f7f7fn
const shift = [
  (bits: bigint) => (bits & exceptLeft) >> 9n,
  (bits: bigint) => bits >> 8n,
  (bits: bigint) => (bits & exceptRight) >> 7n,
  (bits: bigint) => (bits & exceptLeft) >> 1n,
  (bits: bigint) => (bits & exceptRight) << 1n,
  (bits: bigint) => (bits & exceptLeft) << 7n,
  (bits: bigint) => bits << 8n,
  (bits: bigint) => (bits & exceptRight) << 9n,
]

export const squareBits = Array.from({ length: 64 }, (_, index) => 1n << BigInt(index))
const indexByBit = new Map(squareBits.map((bit, index) => [bit, index]))
export const cornerBits = squareBits[0] | squareBits[7] | squareBits[56] | squareBits[63]

export function boardMasks(board: readonly Stone[]): readonly [bigint, bigint] {
  let first = 0n
  let second = 0n
  board.forEach((stone, index) => {
    if (stone === 'p1') first |= squareBits[index]
    if (stone === 'p2') second |= squareBits[index]
  })
  return [first, second]
}

export function indices(mask: bigint): number[] {
  const result: number[] = []
  while (mask) {
    const first = mask & -mask
    result.push(indexByBit.get(first)!)
    mask ^= first
  }
  return result
}

export function bitCount(mask: bigint): number {
  let count = 0
  while (mask) {
    mask &= mask - 1n
    count++
  }
  return count
}

export function legalBits(player: bigint, enemy: bigint): bigint {
  const empty = allSquares ^ (player | enemy)
  if (!empty) return 0n
  let moves = 0n
  for (const step of shift) {
    let line = step(player) & enemy
    for (let n = 0; n < 5; n++) {
      const extended = line | (step(line) & enemy)
      if (extended === line) break
      line = extended
    }
    moves |= step(line) & empty
  }
  return moves
}

export function flipsFor(move: bigint, player: bigint, enemy: bigint): bigint {
  let flipped = 0n
  for (const step of shift) {
    let line = 0n
    let next = step(move)
    while (next & enemy) {
      line |= next
      next = step(next)
    }
    if (next & player) flipped |= line
  }
  return flipped
}
