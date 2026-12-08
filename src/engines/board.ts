export type Side = 'p1' | 'p2'
export type Stone = Side | null
export type Coord = readonly [row: number, col: number]
export type BoardWinner = Side | 'draw' | null

export function opponent(side: Side): Side {
  return side === 'p1' ? 'p2' : 'p1'
}

export function onBoard(size: number, [row, col]: Coord): boolean {
  return Number.isInteger(row) && Number.isInteger(col) && row >= 0 && col >= 0 && row < size && col < size
}

export function coords(size: number, index: number): Coord {
  return [Math.floor(index / size), index % size]
}

/** Each snapshot is the position immediately before a committed move. */
export function lastHumanTurn(history: readonly { turn: Side }[]): number {
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].turn === 'p1') return i
  }
  return -1
}
