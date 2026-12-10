import type { CardUsageRecord, SensitiveTag, TemperatureTier } from '../types'

export interface SelectableCard {
  id: string
  tier: TemperatureTier
  tags?: SensitiveTag[]
  isCustom?: boolean
}

export interface DeckSelectOptions<T extends SelectableCard> {
  cards: readonly T[]
  tier: TemperatureTier
  allowLowerTiers?: boolean
  blockedTags: readonly SensitiveTag[]
  usageMap: Record<string, CardUsageRecord>
  currentSessionOrder: number
  excludeIds?: ReadonlySet<string>
  cooldownSessions?: number
  rng?: () => number
  predicate?: (card: T) => boolean
}

const TIER_ORDER: Record<TemperatureTier, number> = {
  breeze: 1,
  lamp: 2,
  candle: 3,
}

export function isCardAllowed(card: SelectableCard, blockedTags: readonly SensitiveTag[]): boolean {
  if (!card.tags || card.tags.length === 0) return true
  return !card.tags.some((tag) => blockedTags.includes(tag))
}

export function selectCards<T extends SelectableCard>(
  count: number,
  options: DeckSelectOptions<T>,
): T[] {
  const {
    cards,
    tier,
    allowLowerTiers = false,
    blockedTags,
    usageMap,
    currentSessionOrder,
    excludeIds,
    cooldownSessions = 14,
    rng = Math.random,
    predicate,
  } = options

  const safePool = cards.filter((card) => {
    if (!isCardAllowed(card, blockedTags)) return false
    if (excludeIds && excludeIds.has(card.id)) return false
    if (predicate && !predicate(card)) return false
    return true
  })

  if (safePool.length === 0) return []

  const targetLevel = TIER_ORDER[tier]
  let tierMatched = safePool.filter((c) =>
    allowLowerTiers ? TIER_ORDER[c.tier] <= targetLevel : c.tier === tier,
  )

  if (tierMatched.length < count) {
    // Expand smoothly across safe non-blocked tiers if requested count exceeds strict tier pool
    tierMatched = safePool
  }

  const scored = tierMatched.map((card) => {
    const usage = usageMap[card.id]
    const sessionsAgo = usage ? currentSessionOrder - usage.sessionOrder : 999
    const skipPenalty = usage ? usage.skippedCount * 10 : 0
    const inCooldown = usage ? sessionsAgo < cooldownSessions + skipPenalty : false

    let weight = 10
    if (!usage) weight += 24
    if (card.isCustom) weight += 18
    if (card.tier === tier) weight += 6
    if (inCooldown) weight = Math.max(0.25, weight * 0.05)

    // Higher random key wins; deterministic when rng is seeded
    const score = Math.log(Math.max(1e-6, rng())) / weight
    return { card, score, inCooldown, playCount: usage?.playCount ?? 0, sessionOrder: usage?.sessionOrder ?? -1 }
  })

  // Fresh/non-cooldown cards strictly come before cooldown cards
  scored.sort((a, b) => {
    if (a.inCooldown !== b.inCooldown) return a.inCooldown ? 1 : -1
    if (a.playCount !== b.playCount && a.playCount === 0) return -1
    if (a.playCount !== b.playCount && b.playCount === 0) return 1
    return b.score - a.score
  })

  return scored.slice(0, Math.min(count, scored.length)).map((entry) => entry.card)
}

export function selectOneCard<T extends SelectableCard>(options: DeckSelectOptions<T>): T | null {
  return selectCards(1, options)[0] ?? null
}
