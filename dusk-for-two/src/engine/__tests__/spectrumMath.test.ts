import { describe, expect, it } from 'vitest'
import { buildInsightStarMap, evaluate1DSpectrum, evaluate2DSpectrum } from '../spectrumMath'

describe('spectrumMath', () => {
  it('evaluates 1D spectrum proximity accurately', () => {
    const exact = evaluate1DSpectrum(65, 65)
    expect(exact.proximity).toBe(100)
    expect(exact.band).toBe('soulmate')

    const far = evaluate1DSpectrum(10, 90)
    expect(far.proximity).toBe(20)
    expect(far.band).toBe('new-world')
  })

  it('normalizes 2D quadrant distance into 0..100 proximity', () => {
    const close = evaluate2DSpectrum({ x: 50, y: 50 }, { x: 56, y: 55 })
    expect(close.band).toBe('soulmate')

    const opposite = evaluate2DSpectrum({ x: 0, y: 0 }, { x: 100, y: 100 })
    expect(opposite.proximity).toBe(0)
    expect(opposite.band).toBe('new-world')
  })

  it('builds positive insight star map ratios for all 4 dimensions', () => {
    const map = buildInsightStarMap({ rhythm: 6, romance: 12, communication: 3, future: 0 })
    expect(map).toHaveLength(4)
    expect(map.find((i) => i.dimension === 'romance')?.ratio).toBe(1)
    expect(map.find((i) => i.dimension === 'future')?.ratio).toBeGreaterThan(0)
  })
})
