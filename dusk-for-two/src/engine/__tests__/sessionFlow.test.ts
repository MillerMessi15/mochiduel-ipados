import { describe, expect, it } from 'vitest'
import { CHALLENGE_CARDS, DRAWING_PROMPTS, SCENARIO_CARDS, SPECTRUM_PROMPTS, TELEPATHY_CARDS, VOUCHER_TEMPLATES } from '../../content'
import { advanceSessionStep, createSessionState, pickSuggestedVouchers, replaceCurrentStepCard, resolveActTier } from '../sessionFlow'

describe('sessionFlow', () => {
  it('escalates temperature smoothly across acts when autoEscalate is true', () => {
    expect(resolveActTier('breeze', 'act1', true)).toBe('breeze')
    expect(resolveActTier('breeze', 'act2', true)).toBe('lamp')
    expect(resolveActTier('lamp', 'act1', true)).toBe('breeze')
    expect(resolveActTier('lamp', 'act3', true)).toBe('candle')
    expect(resolveActTier('candle', 'act1', false)).toBe('candle')
  })

  it('creates an 11-step 4-act session, swaps gently, and completes cleanly', () => {
    let state = createSessionState('breeze', true, {
      telepathy: TELEPATHY_CARDS.slice(0, 3),
      quickDraw: DRAWING_PROMPTS[0],
      spectrum1D: SPECTRUM_PROMPTS.filter((s) => s.kind === '1d').slice(0, 2),
      spectrum2D: SPECTRUM_PROMPTS.find((s) => s.kind === '2d')!,
      scenarios: SCENARIO_CARDS.slice(0, 2),
      sharedDraw: DRAWING_PROMPTS.find((d) => d.mode === 'shared')!,
      challenge: CHALLENGE_CARDS[0],
    })

    expect(state.steps).toHaveLength(11)
    expect(state.steps[0].act).toBe('act1')
    expect(state.steps[10].act).toBe('act4')

    state = replaceCurrentStepCard(state, 'tel_custom_x', '新换一题')
    expect(state.steps[0].cardId).toBe('tel_custom_x')

    for (let i = 0; i < 11; i++) {
      state = advanceSessionStep(state)
    }
    expect(state.completed).toBe(true)

    const suggested = pickSuggestedVouchers(VOUCHER_TEMPLATES, 'lamp')
    expect(suggested).toHaveLength(3)
    expect(suggested[0].tier).toBe('lamp')
  })
})
