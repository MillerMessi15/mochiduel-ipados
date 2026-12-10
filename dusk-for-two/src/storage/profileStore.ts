import type { CoupleProfile, InsightDimension, SensitiveTag, ThemeMode } from '../types'

const STORAGE_KEY = 'duskfortwo:profile:v1'

export function resolveSuggestedTheme(now = new Date()): ThemeMode {
  const hour = now.getHours()
  return hour >= 19 || hour < 6 ? 'candlelight' : 'afternoon'
}

export function createDefaultProfile(now = new Date()): CoupleProfile {
  return {
    players: [
      { id: 'p1', name: 'TA 的左席', sealColor: 'rose' },
      { id: 'p2', name: 'TA 的右席', sealColor: 'seasalt' },
    ],
    theme: resolveSuggestedTheme(now),
    themeAuto: true,
    posture: 'side-by-side',
    defaultTier: 'breeze',
    autoEscalate: true,
    blockedTags: [],
    soundEnabled: true,
    ambientMode: 'off',
    pencilOnly: false,
    pinEnabled: false,
    pinCode: '',
    sessionCounter: 0,
    cardUsage: {},
    dimensionCounts: {
      rhythm: 0,
      romance: 0,
      communication: 0,
      future: 0,
    },
  }
}

function safeGetStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage
  } catch {
    // Ignore storage access errors in private contexts
  }
  return null
}

export function loadProfile(): CoupleProfile {
  const fallback = createDefaultProfile()
  const store = safeGetStorage()
  if (!store) return fallback
  try {
    const raw = store.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<CoupleProfile>
    const merged: CoupleProfile = {
      ...fallback,
      ...parsed,
      players: Array.isArray(parsed.players) && parsed.players.length === 2
        ? [
            { ...fallback.players[0], ...parsed.players[0], id: 'p1' },
            { ...fallback.players[1], ...parsed.players[1], id: 'p2' },
          ]
        : fallback.players,
      blockedTags: Array.isArray(parsed.blockedTags) ? parsed.blockedTags : fallback.blockedTags,
      cardUsage: parsed.cardUsage && typeof parsed.cardUsage === 'object' ? parsed.cardUsage : {},
      dimensionCounts: {
        ...fallback.dimensionCounts,
        ...(parsed.dimensionCounts ?? {}),
      },
    }
    if (merged.themeAuto) {
      merged.theme = resolveSuggestedTheme()
    }
    return merged
  } catch {
    return fallback
  }
}

export function saveProfile(profile: CoupleProfile): void {
  const store = safeGetStorage()
  if (!store) return
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(profile))
  } catch {
    // Ignore quota errors
  }
}

export function updateProfile(
  current: CoupleProfile,
  patch: Partial<CoupleProfile>,
): CoupleProfile {
  const next = { ...current, ...patch }
  saveProfile(next)
  return next
}

export function toggleBlockedTag(
  current: CoupleProfile,
  tag: SensitiveTag,
): CoupleProfile {
  const exists = current.blockedTags.includes(tag)
  const blockedTags = exists
    ? current.blockedTags.filter((t) => t !== tag)
    : [...current.blockedTags, tag]
  return updateProfile(current, { blockedTags })
}

export function recordCardPlay(
  current: CoupleProfile,
  cardId: string,
  skipped: boolean,
  dimension?: InsightDimension,
  now = Date.now(),
): CoupleProfile {
  const prev = current.cardUsage[cardId]
  const nextUsage = {
    ...current.cardUsage,
    [cardId]: {
      lastPlayedAt: now,
      playCount: (prev?.playCount ?? 0) + (skipped ? 0 : 1),
      skippedCount: (prev?.skippedCount ?? 0) + (skipped ? 1 : 0),
      sessionOrder: current.sessionCounter,
    },
  }
  const nextDims = { ...current.dimensionCounts }
  if (!skipped && dimension) {
    nextDims[dimension] = (nextDims[dimension] ?? 0) + 1
  }
  return updateProfile(current, {
    cardUsage: nextUsage,
    dimensionCounts: nextDims,
  })
}

export function incrementSessionCounter(current: CoupleProfile): CoupleProfile {
  return updateProfile(current, { sessionCounter: current.sessionCounter + 1 })
}

export function resetProfile(): CoupleProfile {
  const fresh = createDefaultProfile()
  saveProfile(fresh)
  return fresh
}
