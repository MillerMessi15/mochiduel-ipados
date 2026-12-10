import { describe, expect, it } from 'vitest'
import { createDefaultProfile, recordCardPlay, resolveSuggestedTheme, toggleBlockedTag } from '../profileStore'

describe('profileStore', () => {
  it('suggests candlelight after 19:00 and afternoon during daytime', () => {
    expect(resolveSuggestedTheme(new Date(2026, 5, 1, 21, 0))).toBe('candlelight')
    expect(resolveSuggestedTheme(new Date(2026, 5, 1, 14, 0))).toBe('afternoon')
  })

  it('toggles blocked tags and records card plays cleanly', () => {
    let p = createDefaultProfile(new Date(2026, 5, 1, 15, 0))
    p = toggleBlockedTag(p, 'ex')
    expect(p.blockedTags).toEqual(['ex'])
    p = toggleBlockedTag(p, 'ex')
    expect(p.blockedTags).toEqual([])

    p = recordCardPlay(p, 'tel_b_01', false, 'romance', 1000)
    expect(p.cardUsage.tel_b_01.playCount).toBe(1)
    expect(p.dimensionCounts.romance).toBe(1)
  })
})
