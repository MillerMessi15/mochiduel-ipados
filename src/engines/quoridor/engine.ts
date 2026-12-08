import type { PlayMode } from '../../types'
import { lastHumanTurn, onBoard, opponent, type Coord, type Side } from '../board'
import type { QuoridorMove, QuoridorPosition, QuoridorSize, QuoridorState, QuoridorWall } from './types'

const ORTHOGONAL: readonly Coord[] = [[-1, 0], [1, 0], [0, -1], [0, 1]]

export function goalRowFor(size: QuoridorSize, side: Side): number {
  return side === 'p1' ? 0 : size - 1
}

export function createQuoridor(size: QuoridorSize = 7): QuoridorState {
  const mid = Math.floor(size / 2)
  const initialWalls = size === 7 ? 6 : 10
  return {
    size,
    pawns: {
      p1: [size - 1, mid],
      p2: [0, mid],
    },
    walls: [],
    wallsLeft: {
      p1: initialWalls,
      p2: initialWalls,
    },
    turn: 'p1',
    moveCount: 0,
    lastMove: null,
    winner: null,
    history: [],
  }
}

function sameCoord(a: Coord, b: Coord): boolean {
  return a[0] === b[0] && a[1] === b[1]
}

export function isStepBlocked(walls: readonly QuoridorWall[], from: Coord, to: Coord): boolean {
  const [r1, c1] = from
  const [r2, c2] = to
  if (r1 === r2 && Math.abs(c1 - c2) === 1) {
    // Horizontal step across vertical edge between minCol and minCol + 1
    const edgeCol = Math.min(c1, c2)
    return walls.some(
      (w) => w.orientation === 'v' && w.col === edgeCol && (w.row === r1 || w.row === r1 - 1),
    )
  }
  if (c1 === c2 && Math.abs(r1 - r2) === 1) {
    // Vertical step across horizontal edge between minRow and minRow + 1
    const edgeRow = Math.min(r1, r2)
    return walls.some(
      (w) => w.orientation === 'h' && w.row === edgeRow && (w.col === c1 || w.col === c1 - 1),
    )
  }
  return true
}

export function shortestPathLength(
  size: QuoridorSize,
  walls: readonly QuoridorWall[],
  start: Coord,
  goalRow: number,
): number | null {
  if (start[0] === goalRow) return 0
  const visited = new Uint8Array(size * size)
  const queue: [number, number, number][] = [[start[0], start[1], 0]]
  visited[start[0] * size + start[1]] = 1

  let head = 0
  while (head < queue.length) {
    const [r, c, dist] = queue[head++]
    for (const [dr, dc] of ORTHOGONAL) {
      const nr = r + dr
      const nc = c + dc
      if (!onBoard(size, [nr, nc])) continue
      const idx = nr * size + nc
      if (visited[idx]) continue
      if (isStepBlocked(walls, [r, c], [nr, nc])) continue
      if (nr === goalRow) return dist + 1
      visited[idx] = 1
      queue.push([nr, nc, dist + 1])
    }
  }
  return null
}

export function legalPawnMoves(position: QuoridorPosition): Coord[] {
  if (position.winner) return []
  const { size, pawns, walls, turn } = position
  const me = pawns[turn]
  const other = pawns[opponent(turn)]
  const moves: Coord[] = []

  const addUnique = (coord: Coord) => {
    if (!moves.some((m) => sameCoord(m, coord))) moves.push(coord)
  }

  for (const [dr, dc] of ORTHOGONAL) {
    const step: Coord = [me[0] + dr, me[1] + dc]
    if (!onBoard(size, step) || isStepBlocked(walls, me, step)) continue
    if (!sameCoord(step, other)) {
      addUnique(step)
      continue
    }
    // Adjacent to opponent: try straight jump first
    const jump: Coord = [other[0] + dr, other[1] + dc]
    if (onBoard(size, jump) && !isStepBlocked(walls, other, jump)) {
      addUnique(jump)
    } else {
      // Blocked behind opponent: diagonal side-steps around opponent
      const sides: readonly Coord[] = dr !== 0 ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]
      for (const [sr, sc] of sides) {
        const diag: Coord = [other[0] + sr, other[1] + sc]
        if (onBoard(size, diag) && !isStepBlocked(walls, other, diag)) {
          addUnique(diag)
        }
      }
    }
  }

  return moves
}

export function canPlaceWall(
  position: QuoridorPosition,
  wall: QuoridorWall,
): { readonly ok: boolean; readonly reason?: 'no-walls' | 'out-of-bounds' | 'overlap' | 'blocks-path' } {
  if (position.winner) return { ok: false, reason: 'out-of-bounds' }
  if (position.wallsLeft[position.turn] <= 0) return { ok: false, reason: 'no-walls' }

  const { size, walls, pawns } = position
  if (
    !Number.isInteger(wall.row) ||
    !Number.isInteger(wall.col) ||
    wall.row < 0 ||
    wall.col < 0 ||
    wall.row > size - 2 ||
    wall.col > size - 2
  ) {
    return { ok: false, reason: 'out-of-bounds' }
  }

  for (const existing of walls) {
    // Crossing at exact same intersection center
    if (existing.row === wall.row && existing.col === wall.col) {
      return { ok: false, reason: 'overlap' }
    }
    // Same orientation overlapping half-segment
    if (existing.orientation === wall.orientation) {
      if (
        wall.orientation === 'h' &&
        existing.row === wall.row &&
        Math.abs(existing.col - wall.col) <= 1
      ) {
        return { ok: false, reason: 'overlap' }
      }
      if (
        wall.orientation === 'v' &&
        existing.col === wall.col &&
        Math.abs(existing.row - wall.row) <= 1
      ) {
        return { ok: false, reason: 'overlap' }
      }
    }
  }

  const nextWalls = [...walls, wall]
  const p1Dist = shortestPathLength(size, nextWalls, pawns.p1, goalRowFor(size, 'p1'))
  if (p1Dist === null) return { ok: false, reason: 'blocks-path' }
  const p2Dist = shortestPathLength(size, nextWalls, pawns.p2, goalRowFor(size, 'p2'))
  if (p2Dist === null) return { ok: false, reason: 'blocks-path' }

  return { ok: true }
}

export function legalWallMoves(position: QuoridorPosition): QuoridorWall[] {
  if (position.winner || position.wallsLeft[position.turn] <= 0) return []
  const result: QuoridorWall[] = []
  for (let row = 0; row <= position.size - 2; row++) {
    for (let col = 0; col <= position.size - 2; col++) {
      for (const orientation of ['h', 'v'] as const) {
        const wall: QuoridorWall = { row, col, orientation }
        if (canPlaceWall(position, wall).ok) result.push(wall)
      }
    }
  }
  return result
}

export function applyQuoridorMoveUnchecked(position: QuoridorPosition, move: QuoridorMove): QuoridorPosition {
  const { turn } = position
  if (move.kind === 'pawn') {
    const pawns = { ...position.pawns, [turn]: move.to }
    const won = move.to[0] === goalRowFor(position.size, turn)
    return {
      ...position,
      pawns,
      turn: won ? turn : opponent(turn),
      moveCount: position.moveCount + 1,
      lastMove: move,
      winner: won ? turn : null,
    }
  }

  return {
    ...position,
    walls: [...position.walls, move.wall],
    wallsLeft: {
      ...position.wallsLeft,
      [turn]: position.wallsLeft[turn] - 1,
    },
    turn: opponent(turn),
    moveCount: position.moveCount + 1,
    lastMove: move,
    winner: null,
  }
}

export function playQuoridor(state: QuoridorState, move: QuoridorMove): QuoridorState {
  if (state.winner) return state
  if (move.kind === 'pawn') {
    const legal = legalPawnMoves(state)
    if (!legal.some((coord) => sameCoord(coord, move.to))) return state
  } else {
    if (!canPlaceWall(state, move.wall).ok) return state
  }
  const { history, ...position } = state
  const next = applyQuoridorMoveUnchecked(position, move)
  return { ...next, history: [...history, position] }
}

export function undoQuoridorTurn(state: QuoridorState, mode: PlayMode): QuoridorState {
  if (!state.history.length) return state
  if (mode === 'pvp') {
    const prev = state.history[state.history.length - 1]
    return { ...prev, history: state.history.slice(0, -1) }
  }
  const idx = lastHumanTurn(state.history)
  if (idx < 0) return state
  return { ...state.history[idx], history: state.history.slice(0, idx) }
}
