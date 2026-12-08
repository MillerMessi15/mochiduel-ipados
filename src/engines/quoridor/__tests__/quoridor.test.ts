import { describe, expect, it } from 'vitest'
import { chooseQuoridorMove } from '../ai'
import {
  canPlaceWall,
  createQuoridor,
  legalPawnMoves,
  playQuoridor,
  shortestPathLength,
  undoQuoridorTurn,
} from '../engine'

describe('quoridor engine', () => {
  it('initializes 7x7 (6 walls) and 9x9 (10 walls) boards with centered pawns', () => {
    const s7 = createQuoridor(7)
    expect(s7.pawns.p1).toEqual([6, 3])
    expect(s7.pawns.p2).toEqual([0, 3])
    expect(s7.wallsLeft).toEqual({ p1: 6, p2: 6 })
    expect(shortestPathLength(7, [], s7.pawns.p1, 0)).toBe(6)

    const s9 = createQuoridor(9)
    expect(s9.pawns.p1).toEqual([8, 4])
    expect(s9.pawns.p2).toEqual([0, 4])
    expect(s9.wallsLeft).toEqual({ p1: 10, p2: 10 })
  })

  it('supports straight jump over adjacent opponent and diagonal side-step when backed by wall', () => {
    const base = createQuoridor(7)
    const faceToFace = {
      ...base,
      pawns: { p1: [3, 3] as const, p2: [2, 3] as const },
    }
    const straightMoves = legalPawnMoves(faceToFace)
    expect(straightMoves).toContainEqual([1, 3])
    expect(straightMoves).not.toContainEqual([2, 2])

    // Place horizontal wall directly behind p2 at row 1, col 3 (blocks [2,3] -> [1,3])
    const backedByWall = {
      ...faceToFace,
      walls: [{ row: 1, col: 3, orientation: 'h' as const }],
    }
    const diagMoves = legalPawnMoves(backedByWall)
    expect(diagMoves).not.toContainEqual([1, 3])
    expect(diagMoves).toContainEqual([2, 2])
    expect(diagMoves).toContainEqual([2, 4])
  })

  it('rejects overlapping, crossing walls and walls that seal either player path (BFS)', () => {
    let s = createQuoridor(7)
    s = playQuoridor(s, { kind: 'wall', wall: { row: 1, col: 0, orientation: 'h' } })
    // Crossing at exact same anchor (1,0) must fail
    expect(canPlaceWall(s, { row: 1, col: 0, orientation: 'v' })).toEqual({ ok: false, reason: 'overlap' })
    // Half-segment overlap (1,1) horizontal must fail
    expect(canPlaceWall(s, { row: 1, col: 1, orientation: 'h' })).toEqual({ ok: false, reason: 'overlap' })

    // Build an almost sealed barrier across row 1: cols 0..1, 2..3, 4..5
    s = playQuoridor(s, { kind: 'wall', wall: { row: 1, col: 2, orientation: 'h' } })
    s = playQuoridor(s, { kind: 'wall', wall: { row: 1, col: 4, orientation: 'h' } })
    // Only gap left is col 6 (between row 1 and row 2). Closing col 6 with vertical wall + cap seals p2!
    s = playQuoridor(s, { kind: 'wall', wall: { row: 0, col: 5, orientation: 'v' } })
    // Wait: (0,5)v blocks between col 5 and 6 at rows 0 and 1, AND (1,4)h blocks rows 1..2 at cols 4..5!
    // What if we block (0, 6)? Can't place col 6, max col is 5! So placing (1,5)h is overlap; try closing (1,5)h after removing (1,4)h:
    let trap = createQuoridor(7)
    trap = playQuoridor(trap, { kind: 'wall', wall: { row: 1, col: 0, orientation: 'h' } })
    trap = playQuoridor(trap, { kind: 'wall', wall: { row: 1, col: 2, orientation: 'h' } })
    trap = playQuoridor(trap, { kind: 'wall', wall: { row: 0, col: 3, orientation: 'v' } })
    // Now test sealing p2 at (0,3) in box [0..1, 0..3] if we add (0,2)v? Wait: col 0..2 left edge is board edge!
    // Put vertical wall at (0,2)v and (0,3)v and horizontal (1,2)h -> p2 at (0,3) only exits down to (1,3), which is blocked by (1,2)h!
    let box = createQuoridor(7)
    box = playQuoridor(box, { kind: 'wall', wall: { row: 0, col: 2, orientation: 'v' } })
    box = playQuoridor(box, { kind: 'wall', wall: { row: 0, col: 3, orientation: 'v' } })
    expect(canPlaceWall(box, { row: 1, col: 2, orientation: 'h' })).toEqual({ ok: false, reason: 'blocks-path' })
  })

  it('detects victory on reaching goal row and supports 2p/1p undo', () => {
    let s = createQuoridor(7)
    const almostWin = {
      ...s,
      pawns: { p1: [1, 3] as const, p2: [0, 3] as const },
    }
    const won = playQuoridor(almostWin, { kind: 'pawn', to: [0, 4] }) //Wait: [1,3] -> [0,3] is occupied by p2, so jump? [0,3] is top edge, so side-step to [0,4] or [0,2]!
    expect(won.winner).toBe('p1')

    s = playQuoridor(s, { kind: 'pawn', to: [5, 3] })
    s = playQuoridor(s, { kind: 'pawn', to: [1, 3] })
    expect(undoQuoridorTurn(s, 'pvp').moveCount).toBe(1)
    expect(undoQuoridorTurn(s, 'ai').moveCount).toBe(0)
  })

  it('returns legal moves quickly across all 3 AI difficulties', () => {
    const start = createQuoridor(7)
    for (const diff of ['easy', 'medium', 'hard'] as const) {
      const t0 = Date.now()
      const move = chooseQuoridorMove(start, diff, () => 0.5)
      expect(Date.now() - t0).toBeLessThan(500)
      expect(move).not.toBeNull()
      expect(playQuoridor(start, move!)).not.toBe(start)
    }
  })
})
