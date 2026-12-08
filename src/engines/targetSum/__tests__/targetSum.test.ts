import { describe, expect, it } from 'vitest'
import type { TargetSumState } from '../types'
import {
  TARGET_OVERSHOOT_MS,
  advanceTargetSumRound,
  clearTargetOvershoot,
  createTargetSumState,
  findTargetSumSolution,
  generateTargetSumPuzzle,
  planTargetSumAi,
  toggleTargetTile,
} from '../engine'

describe('target sum engine', () => {
  it('always generates 16 tiles in 1..12 with a guaranteed 2-3 tile solution >= 13', () => {
    for (let i = 0; i < 100; i++) {
      const { tiles, target } = generateTargetSumPuzzle()
      expect(tiles).toHaveLength(16)
      expect(tiles.every((v) => v >= 1 && v <= 12)).toBe(true)
      expect(target).toBeGreaterThanOrEqual(13)
      const sol = findTargetSumSolution(tiles, target)
      expect(sol).not.toBeNull()
      expect(sol!.length).toBeGreaterThanOrEqual(2)
      expect(sol!.length).toBeLessThanOrEqual(3)
      const sum = sol!.reduce((acc, idx) => acc + tiles[idx], 0)
      expect(sum).toBe(target)
    }
  })

  it('supports toggling, overshoot 350ms lock/clear, and independent scoring', () => {
    const base = createTargetSumState(5)
    // Deterministic board
    let s: TargetSumState = {
      ...base,
      tiles: [10, 8, 5, 12, 3, 4, 6, 7, 2, 1, 9, 11, 5, 6, 4, 8],
      target: 18,
    }

    // Select and deselect tile 0
    s = toggleTargetTile(s, 'p1', 0, 100)
    expect(s.selected.p1).toEqual([0])
    s = toggleTargetTile(s, 'p1', 0, 150)
    expect(s.selected.p1).toEqual([])

    // Overshoot: 10 + 12 = 22 > 18
    s = toggleTargetTile(s, 'p1', 0, 200)
    s = toggleTargetTile(s, 'p1', 3, 250)
    expect(s.overshootUntil.p1).toBe(250 + TARGET_OVERSHOOT_MS)
    expect(toggleTargetTile(s, 'p1', 1, 300)).toBe(s)
    s = clearTargetOvershoot(s, 'p1')
    expect(s.selected.p1).toEqual([])

    // Exact match by p2: 10 + 8 = 18
    s = toggleTargetTile(s, 'p2', 0, 400)
    s = toggleTargetTile(s, 'p2', 1, 450)
    expect(s.scores).toEqual([0, 1])
    expect(s.phase).toBe('between')
    expect(s.roundWinner).toBe('p2')

    // Complete 5 rounds
    for (let r = 2; r <= 5; r++) {
      s = advanceTargetSumRound(s)
      const sol = findTargetSumSolution(s.tiles, s.target)!
      for (let k = 0; k < sol.length; k++) {
        s = toggleTargetTile(s, 'p2', sol[k], 1000 + r * 500 + k * 50)
      }
    }
    expect(s.phase).toBe('finished')
    expect(s.winner).toBe('p2')
    expect(s.scores).toEqual([0, 5])
  })

  it('plans AI solution with valid timings', () => {
    const s = createTargetSumState(5, () => 0.5)
    const plan = planTargetSumAi(s.tiles, s.target, 'hard', () => 0.5)
    expect(plan).not.toBeNull()
    expect(plan!.solution.reduce((acc, i) => acc + s.tiles[i], 0)).toBe(s.target)
    expect(plan!.stepMs).toBe(240)
  })
})
