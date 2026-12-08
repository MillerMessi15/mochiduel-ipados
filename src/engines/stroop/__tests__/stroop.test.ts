import { describe, expect, it } from 'vitest'
import {
  STROOP_FREEZE_MS,
  advanceStroopRound,
  createStroopState,
  generateStroopQuestion,
  planStroopAiAttempt,
  submitStroopAnswer,
} from '../engine'

describe('stroop clash engine', () => {
  it('always generates incongruent word and ink colors and computes exact answers', () => {
    let prevRule: 'meaning' | 'ink' | null = null
    for (let r = 1; r <= 50; r++) {
      const q = generateStroopQuestion(r, prevRule)
      expect(q.word).not.toBe(q.ink)
      expect(q.answer).toBe(q.rule === 'meaning' ? q.word : q.ink)
      prevRule = q.rule
    }
  })

  it('awards first accurate tap, freezes wrong tapper for 800ms without blocking opponent', () => {
    let s = createStroopState(7)
    const wrong = s.question.answer === 'red' ? 'blue' : 'red'

    // p1 taps wrong at t=1000
    s = submitStroopAnswer(s, 'p1', wrong, 1000)
    expect(s.frozenUntil.p1).toBe(1000 + STROOP_FREEZE_MS)
    expect(s.scores).toEqual([0, 0])

    // p1 still frozen at t=1500 even with right answer
    const blocked = submitStroopAnswer(s, 'p1', s.question.answer, 1500)
    expect(blocked).toBe(s)

    // p2 is NOT frozen and scores at t=1500
    s = submitStroopAnswer(s, 'p2', s.question.answer, 1500)
    expect(s.scores).toEqual([0, 1])
    expect(s.phase).toBe('between')
    expect(s.roundWinner).toBe('p2')

    s = advanceStroopRound(s)
    expect(s.phase).toBe('playing')
    expect(s.round).toBe(2)
  })

  it('ends match when target score is reached and plans valid AI timings', () => {
    let s = createStroopState(7)
    for (let i = 0; i < 7; i++) {
      s = submitStroopAnswer(s, 'p1', s.question.answer, 1000 + i * 2000)
      if (i < 6) s = advanceStroopRound(s)
    }
    expect(s.phase).toBe('finished')
    expect(s.winner).toBe('p1')
    expect(s.scores).toEqual([7, 0])

    const q = generateStroopQuestion(1, null, () => 0.5)
    const easy = planStroopAiAttempt(q, 'easy', () => 0.5)
    const hard = planStroopAiAttempt(q, 'hard', () => 0.5)
    expect(easy.delayMs).toBeGreaterThanOrEqual(1350)
    expect(easy.delayMs).toBeLessThanOrEqual(2100)
    expect(hard.delayMs).toBeGreaterThanOrEqual(500)
    expect(hard.delayMs).toBeLessThanOrEqual(820)
  })
})
