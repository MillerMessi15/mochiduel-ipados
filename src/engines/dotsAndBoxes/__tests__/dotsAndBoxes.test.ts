import { describe, expect, it } from 'vitest'
import { chooseDotsMove } from '../ai'
import {
  boxEdgeCount,
  createDotsAndBoxes,
  legalDotsMoves,
  playDotsAndBoxes,
  undoDotsTurn,
} from '../engine'

describe('dots and boxes engine', () => {
  it('initializes 4x4 (16 boxes, 40 edges) and 5x5 (25 boxes, 60 edges)', () => {
    const s4 = createDotsAndBoxes(4)
    expect(s4.boxes).toHaveLength(16)
    expect(legalDotsMoves(s4)).toHaveLength(40)
    expect(s4.scores).toEqual([0, 0])

    const s5 = createDotsAndBoxes(5)
    expect(s5.boxes).toHaveLength(25)
    expect(legalDotsMoves(s5)).toHaveLength(60)
  })

  it('grants extra turn on single-box and double-box completion, and switches turn otherwise', () => {
    let s = createDotsAndBoxes(4)
    // Build box (0,0) and box (0,1) sharing vertical edge (row=0, col=1)
    s = playDotsAndBoxes(s, { kind: 'h', row: 0, col: 0 }) // p1 -> p2
    expect(s.turn).toBe('p2')
    s = playDotsAndBoxes(s, { kind: 'h', row: 1, col: 0 }) // p2 -> p1
    s = playDotsAndBoxes(s, { kind: 'v', row: 0, col: 0 }) // p1 -> p2
    s = playDotsAndBoxes(s, { kind: 'h', row: 0, col: 1 }) // p2 -> p1
    s = playDotsAndBoxes(s, { kind: 'h', row: 1, col: 1 }) // p1 -> p2
    s = playDotsAndBoxes(s, { kind: 'v', row: 0, col: 2 }) // p2 -> p1
    expect(boxEdgeCount(s, 0, 0)).toBe(3)
    expect(boxEdgeCount(s, 0, 1)).toBe(3)

    // p1 plays shared edge v(0,1), closing BOTH boxes at once and keeping the turn!
    s = playDotsAndBoxes(s, { kind: 'v', row: 0, col: 1 })
    expect(s.scores).toEqual([2, 0])
    expect(s.lastClosedBoxes).toEqual([0, 1])
    expect(s.turn).toBe('p1')
  })

  it('supports 2p undo and 1p undo across multi-box AI streaks, and finishes on full board', () => {
    let s = createDotsAndBoxes(4)
    s = playDotsAndBoxes(s, { kind: 'h', row: 0, col: 0 }) // p1
    s = playDotsAndBoxes(s, { kind: 'h', row: 1, col: 0 }) // p2
    s = playDotsAndBoxes(s, { kind: 'v', row: 0, col: 0 }) // p1
    // p2 closes (0,0) then takes another edge
    s = playDotsAndBoxes(s, { kind: 'v', row: 0, col: 1 }) // p2 scores & keeps turn
    s = playDotsAndBoxes(s, { kind: 'h', row: 3, col: 3 }) // p2 passes turn back
    expect(undoDotsTurn(s, 'pvp').turn).toBe('p2')
    // 1p undo restores to p1's last turn before p2's streak
    const restored = undoDotsTurn(s, 'ai')
    expect(restored.turn).toBe('p1')
    expect(restored.moveCount).toBe(2)

    // Play a full 4x4 game to completion with AI
    let game = createDotsAndBoxes(4)
    let guard = 0
    while (!game.winner && guard++ < 50) {
      const m = chooseDotsMove(game, 'medium', () => 0.5)
      expect(m).not.toBeNull()
      game = playDotsAndBoxes(game, m!)
    }
    expect(game.winner).not.toBeNull()
    expect(game.scores[0] + game.scores[1]).toBe(16)
  })

  it('AI takes 4th edge immediately and avoids giving away 3rd edge when safe moves exist', () => {
    let s = createDotsAndBoxes(4)
    // Make box (0,0) have 2 edges; (0,1) have 0 edges
    s = playDotsAndBoxes(s, { kind: 'h', row: 0, col: 0 }) // p1
    s = playDotsAndBoxes(s, { kind: 'v', row: 0, col: 0 }) // p2
    // On p1's turn, medium/hard AI should NOT play h(1,0) or v(0,1) because safe moves exist
    const safeChoice = chooseDotsMove(s, 'hard', () => 0.5)!
    const unsafeKeys = new Set(['h-1-0', 'v-0-1'])
    expect(unsafeKeys.has(`${safeChoice.kind}-${safeChoice.row}-${safeChoice.col}`)).toBe(false)

    // Give box (0,0) a 3rd edge
    s = playDotsAndBoxes(s, { kind: 'h', row: 1, col: 0 }) // p1
    const cap = chooseDotsMove(s, 'hard', () => 0.5)
    expect(cap).toEqual({ kind: 'v', row: 0, col: 1 })
  })
})
