import type { InsightDimension } from '../types'

export type ResonanceBand = 'soulmate' | 'close' | 'charming-gap' | 'new-world'

export interface SpectrumEvaluation {
  distance: number // 0..100 normalized
  proximity: number // 0..100 where 100 is exact match
  band: ResonanceBand
  title: string
  subtitle: string
}

export function clampCoord(value: number): number {
  if (!Number.isFinite(value)) return 50
  return Math.max(0, Math.min(100, Math.round(value)))
}

export function evaluate1DSpectrum(target: number, guess: number): SpectrumEvaluation {
  const distance = Math.abs(clampCoord(target) - clampCoord(guess))
  return classifyDistance(distance)
}

export function evaluate2DSpectrum(
  target: { x: number; y: number },
  guess: { x: number; y: number },
): SpectrumEvaluation {
  const dx = clampCoord(target.x) - clampCoord(guess.x)
  const dy = clampCoord(target.y) - clampCoord(guess.y)
  // Max Euclidean distance on [0,100]^2 is sqrt(2)*100 ≈ 141.42
  const normalized = Math.min(100, Math.round((Math.hypot(dx, dy) / Math.SQRT2)))
  return classifyDistance(normalized)
}

function classifyDistance(distance: number): SpectrumEvaluation {
  const proximity = Math.max(0, Math.min(100, 100 - distance))
  if (distance <= 10) {
    return {
      distance,
      proximity,
      band: 'soulmate',
      title: '几乎踩在同一颗星上',
      subtitle: '不用解释太多，你比想象中更懂 TA 的频道。',
    }
  }
  if (distance <= 24) {
    return {
      distance,
      proximity,
      band: 'close',
      title: '微光共振区间',
      subtitle: '方向完全一致，只差一点点只有聊天才能补齐的细节。',
    }
  }
  if (distance <= 45) {
    return {
      distance,
      proximity,
      band: 'charming-gap',
      title: '可爱的小反差',
      subtitle: '原来 TA 心里是这样想的——这刚好是今晚最值得聊开的地方。',
    }
  }
  return {
    distance,
    proximity,
    band: 'new-world',
    title: '发现了一片新大陆',
    subtitle: '还好今晚问到了这一题，又拆开了一格以前没留意的宝藏。',
  }
}

export interface DimensionProgressItem {
  dimension: InsightDimension
  label: string
  count: number
  ratio: number
}

const DIMENSION_LABELS: Record<InsightDimension, string> = {
  rhythm: '生活节奏',
  romance: '浪漫偏好',
  communication: '沟通方式',
  future: '未来想象',
}

export function buildInsightStarMap(
  counts: Record<InsightDimension, number>,
): DimensionProgressItem[] {
  const dims: InsightDimension[] = ['rhythm', 'romance', 'communication', 'future']
  const maxCount = Math.max(12, ...dims.map((d) => counts[d] ?? 0))
  return dims.map((dimension) => {
    const count = Math.max(0, counts[dimension] ?? 0)
    return {
      dimension,
      label: DIMENSION_LABELS[dimension],
      count,
      ratio: Math.min(1, Math.max(0.14, count / maxCount)),
    }
  })
}
