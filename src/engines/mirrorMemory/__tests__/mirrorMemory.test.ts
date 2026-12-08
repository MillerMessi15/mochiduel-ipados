import { describe, expect, it } from 'vitest'
import {
  MIRROR_COOLDOWN_MS,
  advanceMirrorRound,
  createMirrorMemoryState,
  generateMirrorRound,
  planMirrorAiStep,
  startMirrorRecall,
  tapMirrorCell,
} from '../engine'

describe('mirror memory engine', () => {
  it('progresses grid sizes, star counts, and reveal times cleanly across rounds', () => {
    const r1 = generateMirrorRound(1, () => 0.5)
    expect(r1.gridSize).toBe(4)
    expect(r1.targets).toHaveLength(4)
    expect(r1.revealMs).toBe(1600)

    const r3 = generateMirrorRound(3, () => 0.5)
    expect(r3.gridSize).toBe(4)
    expect(r3.targets).toHaveLength(6)
    expect(r3.revealMs).toBe(2000)

    const r5 = generateMirrorRound(5, () => 0.5)
    expect(r5.gridSize).toBe(5)
    expect(new Set(r5.targets).size).toBe(7)
    expect(r5.revealMs).toBe(2000)
  })

  it('ignores taps during reveal, penalizes wrong cells for 400ms, and crowns first to complete', () => {
    let s = createMirrorMemoryState(3)
    // Ignored during reveal
    expect(tapMirrorCell(s, 'p1', s.targets[0], 100)).toBe(s)

    s = startMirrorRecall(s)
    const decoy = Array.from({ length: 16 }, (_, i) => i).find((i) => !s.targets.includes(i))!

    // Wrong tap triggers 400ms cooldown only for p1
    s = tapMirrorCell(s, 'p1', decoy, 1000)
    expect(s.cooldownUntil.p1).toBe(1000 + MIRROR_COOLDOWN_MS)
    expect(s.wrongCell.p1).toBe(decoy)
    expect(tapMirrorCell(s, 'p1', s.targets[0], 1200)).toBe(s)

    // p2 completes all targets independently
    for (let i = 0; i < s.targets.length; i++) {
      s = tapMirrorCell(s, 'p2', s.targets[i], 1200 + i * 100)
    }
    expect(s.scores).toEqual([0, 1])
    expect(s.phase).toBe('between')
    expect(s.roundWinner).toBe('p2')

    // Advance and finish 3-win match
    for (let r = 2; r <= 3; r++) {
      s = advanceMirrorRound(s)
      s = startMirrorRecall(s)
      for (const t of s.targets) {
        s = tapMirrorCell(s, 'p2', t, 2000 + r * 500)
      }
    }
    expect(s.phase).toBe('finished')
    expect(s.winner).toBe('p2')
    expect(s.scores).toEqual([0, 3])
  })

  it('plans AI recall steps only during recall', () => {
    let s = createMirrorMemoryState(3)
    expect(planMirrorAiStep(s, 'hard')).toBeNull()
    s = startMirrorRecall(s)
    const step = planMirrorAiStep(s, 'hard', () => 0.5)
    expect(step).not.toBeNull()
    expect(s.targets).toContain(step!.cellIndex)
  })
})
