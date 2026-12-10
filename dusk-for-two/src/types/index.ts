export type TemperatureTier = 'breeze' | 'lamp' | 'candle'

export type PostureMode = 'side-by-side' | 'face-to-face'

export type ThemeMode = 'afternoon' | 'candlelight'

export type AmbientMode = 'off' | 'rain' | 'fireplace'

export type SensitiveTag = 'ex' | 'family' | 'finance' | 'regret' | 'physical'

export type InsightDimension = 'rhythm' | 'romance' | 'communication' | 'future'

export type GameKind = 'telepathy' | 'spectrum' | 'drawing' | 'scenario' | 'challenge'

export type PlayerId = 'p1' | 'p2'

export type SealColorId = 'rose' | 'seasalt' | 'amber' | 'plum' | 'sage'

export type StickerType = 'understood' | 'surprised' | 'flutter' | 'noted'

export interface PlayerIdentity {
  id: PlayerId
  name: string
  sealColor: SealColorId
}

export interface TelepathyCard {
  id: string
  tier: TemperatureTier
  dimension: InsightDimension
  mode: 'who' | 'either' | 'scenario'
  prompt: string
  options?: string[]
  defensePrompt: string
  resonanceNote: string
  tags?: SensitiveTag[]
  isCustom?: boolean
}

export interface SpectrumPrompt {
  id: string
  tier: TemperatureTier
  dimension: InsightDimension
  kind: '1d' | '2d'
  prompt: string
  leftLabel: string
  rightLabel: string
  bottomLabel?: string
  topLabel?: string
  followUp: string
  tags?: SensitiveTag[]
  isCustom?: boolean
}

export interface DrawingPrompt {
  id: string
  tier: TemperatureTier
  dimension: InsightDimension
  mode: 'portrait' | 'split-relay' | 'shared'
  title: string
  hint: string
  durationSec: number
  tags?: SensitiveTag[]
  isCustom?: boolean
}

export interface ScenarioCard {
  id: string
  tier: TemperatureTier
  dimension: InsightDimension
  title: string
  scene: string
  stances: string[]
  followUp: string
  tags?: SensitiveTag[]
  isCustom?: boolean
}

export interface ChallengeCard {
  id: string
  tier: TemperatureTier
  dimension: InsightDimension
  title: string
  instruction: string
  durationSec?: number
  gentleTip: string
  tags?: SensitiveTag[]
  isCustom?: boolean
}

export interface VoucherTemplate {
  id: string
  tier: TemperatureTier
  title: string
  description: string
  accentNote: string
  tags?: SensitiveTag[]
  isCustom?: boolean
}

export interface CardUsageRecord {
  lastPlayedAt: number
  playCount: number
  skippedCount: number
  sessionOrder: number
}

export interface CoupleProfile {
  players: [PlayerIdentity, PlayerIdentity]
  theme: ThemeMode
  themeAuto: boolean
  posture: PostureMode
  defaultTier: TemperatureTier
  autoEscalate: boolean
  blockedTags: SensitiveTag[]
  soundEnabled: boolean
  ambientMode: AmbientMode
  pencilOnly: boolean
  pinEnabled: boolean
  pinCode: string
  sessionCounter: number
  cardUsage: Record<string, CardUsageRecord>
  dimensionCounts: Record<InsightDimension, number>
}

export interface SavedDrawing {
  id: string
  createdAt: number
  mode: DrawingPrompt['mode']
  promptTitle: string
  caption: string
  tier: TemperatureTier
  dataUrl: string
  p1Name: string
  p2Name: string
}

export interface IssuedVoucher {
  id: string
  createdAt: number
  title: string
  description: string
  accentNote: string
  tier: TemperatureTier
  fromPlayer: string
  toPlayer: string
  signatureDataUrl?: string
  redeemedAt?: number
  reflectionNote?: string
}

export interface StickerStamp {
  from: PlayerId
  sticker: StickerType
  cardTitle: string
}

export interface SessionGazette {
  id: string
  createdAt: number
  dateLabel: string
  tier: TemperatureTier
  autoEscalate: boolean
  p1Name: string
  p2Name: string
  highlights: string[]
  resonanceScoreLabel: string
  stickers: StickerStamp[]
  drawingThumbnailUrl?: string
  drawingCaption?: string
  voucherTitle?: string
  dimensionsExplored: InsightDimension[]
}

export interface CustomCard {
  id: string
  createdAt: number
  kind: GameKind | 'voucher'
  tier: TemperatureTier
  dimension: InsightDimension
  payload:
    | Omit<TelepathyCard, 'id' | 'isCustom'>
    | Omit<SpectrumPrompt, 'id' | 'isCustom'>
    | Omit<DrawingPrompt, 'id' | 'isCustom'>
    | Omit<ScenarioCard, 'id' | 'isCustom'>
    | Omit<ChallengeCard, 'id' | 'isCustom'>
    | Omit<VoucherTemplate, 'id' | 'isCustom'>
}
