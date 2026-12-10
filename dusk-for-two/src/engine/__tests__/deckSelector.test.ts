import { describe, expect, it } from 'vitest'
import { isCardAllowed, selectCards } from '../deckSelector'
import type { SensitiveTag } from '../../types'

const sampleCards = [
  { id: 'c1', tier: 'breeze' as const },
  { id: 'c2', tier: 'breeze' as const, tags: ['ex' as SensitiveTag] },
  { id: 'c3', tier: 'breeze' as const, tags: ['physical' as SensitiveTag] },
  { id: 'c4', tier: 'breeze' as const, isCustom: true },
  { id: 'c5', tier: 'lamp' as const },
]

describe('deckSelector', () => {
  it('strictly excludes cards carrying any blocked tag', () => {
    const blocked: SensitiveTag[] = ['ex', 'physical']
    expect(isCardAllowed(sampleCards[1], blocked)).toBe(false)
    expect(isCardAllowed(sampleCards[2], blocked)).toBe(false)

    const picked = selectCards(4, {
      cards: sampleCards,
      tier: 'breeze',
      allowLowerTiers: true,
      blockedTags: blocked,
      usageMap: {},
      currentSessionOrder: 1,
      rng: () => 0.5,
    })

    expect(picked.some((c) => c.id === 'c2' || c.id === 'c3')).toBe(false)
    expect(picked.map((c) => c.id)).toContain('c1')
    expect(picked.map((c) => c.id)).toContain('c4')
  })

  it('prefers unplayed cards over cards within the cooldown window', () => {
    const picked = selectCards(2, {
      cards: sampleCards,
      tier: 'breeze',
      blockedTags: ['ex', 'physical'],
      usageMap: {
        c1: { lastPlayedAt: 100, playCount: 1, skippedCount: 0, sessionOrder: 5 },
      },
      currentSessionOrder: 7,
      cooldownSessions: 14,
      rng: () => 0.6,
    })

    expect(picked[0].id).toBe('c4')
  })
})
