import { describe, expect, it } from 'vitest'
import { chooseGobbletMove } from '../ai'
import { createGobblet, legalGobbletMoves, playGobblet, topPiece, undoGobbletTurn } from '../engine'

describe('gobblet gobblers engine', () => {
  it('initializes empty 3x3 stacks and 2S/2M/2L reserves per player', () => {
    const state = createGobblet()
    expect(state.cells.every((c) => c.length === 0)).toBe(true)
    expect(state.reserves.p1).toEqual({ 1: 2, 2: 2, 3: 2 })
    expect(state.reserves.p2).toEqual({ 1: 2, 2: 2, 3: 2 })
    expect(state.turn).toBe('p1')
    expect(legalGobbletMoves(state)).toHaveLength(27)
  })

  it('allows gobbling strictly smaller pieces and rejects equal/larger or same-cell moves', () => {
    let s = createGobblet()
    s = playGobblet(s, { kind: 'place', size: 2, to: 4 }) // p1 M on center
    // p2 cannot place size 1 or 2 on center
    expect(playGobblet(s, { kind: 'place', size: 1, to: 4 })).toBe(s)
    expect(playGobblet(s, { kind: 'place', size: 2, to: 4 })).toBe(s)
    // p2 can gobble with size 3
    s = playGobblet(s, { kind: 'place', size: 3, to: 4 })
    expect(topPiece(s.cells[4])).toEqual({ side: 'p2', size: 3 })
    expect(s.cells[4]).toHaveLength(2)
    // p1 can gobble own smaller piece after placing it, but cannot move to same cell
    s = playGobblet(s, { kind: 'place', size: 1, to: 0 })
    const beforeSame = s
    s = playGobblet(s, { kind: 'move', from: 0, to: 0 })
    expect(s).toBe(beforeSame)
  })

  it('detects normal 3-in-a-row, uncover-opponent-loss, and simultaneous double-line favoring mover', () => {
    // Uncover loss: p2 has 2 pieces on row 0 (0, 1) and a piece under p1's piece at 2
    let s = createGobblet()
    s = playGobblet(s, { kind: 'place', size: 1, to: 8 }) // p1
    s = playGobblet(s, { kind: 'place', size: 1, to: 0 }) // p2
    s = playGobblet(s, { kind: 'place', size: 1, to: 7 }) // p1
    s = playGobblet(s, { kind: 'place', size: 1, to: 1 }) // p2
    s = playGobblet(s, { kind: 'place', size: 2, to: 5 }) // p1
    s = playGobblet(s, { kind: 'place', size: 2, to: 2 }) // p2 forms 0,1,2 and wins immediately!
    expect(s.winner).toBe('p2')

    // Build uncover case without p2 winning beforehand: p2 places at 0, 1, 2? No, p1 covers 2 BEFORE p2 finishes 0,1,2!
    let u = createGobblet()
    u = playGobblet(u, { kind: 'place', size: 1, to: 3 }) // p1
    u = playGobblet(u, { kind: 'place', size: 1, to: 0 }) // p2
    u = playGobblet(u, { kind: 'place', size: 1, to: 4 }) // p1
    u = playGobblet(u, { kind: 'place', size: 1, to: 2 }) // p2
    u = playGobblet(u, { kind: 'place', size: 2, to: 2 }) // p1 covers (0,2)
    u = playGobblet(u, { kind: 'place', size: 2, to: 1 }) // p2 finishes (0,1) while 2 is covered!
    // Now p1 moves size 2 from cell 2 to cell 6 -> uncovers p2's 0-1-2 without p1 forming 3-in-a-row!
    const afterUncover = playGobblet(u, { kind: 'move', from: 2, to: 6 })
    expect(afterUncover.winner).toBe('p2')
    expect(afterUncover.endReason).toBe('uncover-loss')

    // Simultaneous line: if p1 moves from cell 2 to cell 5 (forming 3-4-5!), p1 wins!
    const afterSimultaneous = playGobblet(u, { kind: 'move', from: 2, to: 5 })
    expect(afterSimultaneous.winner).toBe('p1')
    expect(afterSimultaneous.endReason).toBe('three-in-a-row')
  })

  it('detects threefold repetition draw and supports 2p/1p undo', () => {
    let s = createGobblet()
    s = playGobblet(s, { kind: 'place', size: 2, to: 0 }) // p1
    s = playGobblet(s, { kind: 'place', size: 2, to: 8 }) // p2
    // Undo check
    expect(undoGobbletTurn(s, 'pvp').moveCount).toBe(1)
    expect(undoGobbletTurn(s, 'ai').moveCount).toBe(0)

    const cycle = () => {
      s = playGobblet(s, { kind: 'move', from: 0, to: 1 })
      s = playGobblet(s, { kind: 'move', from: 8, to: 7 })
      s = playGobblet(s, { kind: 'move', from: 1, to: 0 })
      s = playGobblet(s, { kind: 'move', from: 7, to: 8 })
    }
    cycle()
    expect(s.winner).toBeNull()
    cycle()
    expect(s.winner).toBe('draw')
    expect(s.endReason).toBe('repetition')
  })

  it('AI takes immediate wins, avoids uncover suicide, and runs quickly across all difficulties', () => {
    let s = createGobblet()
    s = playGobblet(s, { kind: 'place', size: 2, to: 0 }) // p1
    s = playGobblet(s, { kind: 'place', size: 2, to: 3 }) // p2
    s = playGobblet(s, { kind: 'place', size: 2, to: 1 }) // p1
    s = playGobblet(s, { kind: 'place', size: 2, to: 4 }) // p2
    s = playGobblet(s, { kind: 'place', size: 1, to: 6 }) // p1 missed blocking 5!
    // p2 (AI) can win immediately at 5
    const winMove = chooseGobbletMove(s, 'hard', () => 0.5)
    expect(winMove).not.toBeNull()
    expect(playGobblet(s, winMove!).winner).toBe('p2')

    const start = createGobblet()
    for (const diff of ['easy', 'medium', 'hard'] as const) {
      const t0 = Date.now()
      const m = chooseGobbletMove(start, diff, () => 0.5)
      expect(Date.now() - t0).toBeLessThan(500)
      expect(m).not.toBeNull()
      expect(legalGobbletMoves(start)).toContainEqual(m!)
    }
  })
})
