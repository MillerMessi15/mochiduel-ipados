import { describe, expect, it } from 'vitest'
import {
  CHALLENGE_CARDS,
  DRAWING_PROMPTS,
  SCENARIO_CARDS,
  SPECTRUM_PROMPTS,
  TELEPATHY_CARDS,
  VOUCHER_TEMPLATES,
} from '../index'
import type { SensitiveTag, TemperatureTier } from '../../types'

describe('contentIntegrity', () => {
  it('contains 298+ total curated items with globally unique IDs', () => {
    const all = [
      ...TELEPATHY_CARDS,
      ...SPECTRUM_PROMPTS,
      ...DRAWING_PROMPTS,
      ...SCENARIO_CARDS,
      ...CHALLENGE_CARDS,
      ...VOUCHER_TEMPLATES,
    ]
    expect(all.length).toBeGreaterThanOrEqual(298)
    const ids = new Set(all.map((i) => i.id))
    expect(ids.size).toBe(all.length)
  })

  it('guarantees every tier remains well-stocked even if all sensitive tags are blocked', () => {
    const allTags: SensitiveTag[] = ['ex', 'family', 'finance', 'regret', 'physical']
    const tiers: TemperatureTier[] = ['breeze', 'lamp', 'candle']
    const filterSafe = <T extends { tier: TemperatureTier; tags?: SensitiveTag[] }>(
      list: readonly T[],
      tier: TemperatureTier,
    ) => list.filter((item) => item.tier === tier && (!item.tags || !item.tags.some((t) => allTags.includes(t))))

    for (const tier of tiers) {
      expect(filterSafe(TELEPATHY_CARDS, tier).length).toBeGreaterThanOrEqual(15)
      expect(filterSafe(SPECTRUM_PROMPTS, tier).length).toBeGreaterThanOrEqual(15)
      expect(filterSafe(DRAWING_PROMPTS, tier).length).toBeGreaterThanOrEqual(10)
      expect(filterSafe(SCENARIO_CARDS, tier).length).toBeGreaterThanOrEqual(12)
      expect(filterSafe(CHALLENGE_CARDS, tier).length).toBeGreaterThanOrEqual(6)
      expect(filterSafe(VOUCHER_TEMPLATES, tier).length).toBeGreaterThanOrEqual(7)
    }
  })
})
