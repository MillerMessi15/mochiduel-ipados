import type {
  ChallengeCard,
  DrawingPrompt,
  GameKind,
  InsightDimension,
  ScenarioCard,
  SpectrumPrompt,
  StickerStamp,
  TelepathyCard,
  TemperatureTier,
  VoucherTemplate,
} from '../types'

export type SessionActId = 'act1' | 'act2' | 'act3' | 'act4'

export interface SessionStep {
  index: number
  act: SessionActId
  actTitle: string
  actSubtitle: string
  kind: GameKind
  tier: TemperatureTier
  cardId: string
  title: string
  optional?: boolean
}

export interface SessionState {
  id: string
  startedAt: number
  baseTier: TemperatureTier
  autoEscalate: boolean
  steps: SessionStep[]
  currentStepIndex: number
  shownActIntros: Record<SessionActId, boolean>
  highlights: string[]
  stickers: StickerStamp[]
  dimensionsExplored: InsightDimension[]
  telepathyMatches: number
  telepathyTotal: number
  spectrumProximitySum: number
  spectrumCount: number
  drawingThumbnailUrl?: string
  drawingCaption?: string
  voucherTitle?: string
  completed: boolean
}

export const ACT_META: Record<SessionActId, { title: string; subtitle: string; durationHint: string }> = {
  act1: {
    title: '第一幕 · 晚风破冰',
    subtitle: '先从轻快的直觉与涂鸦开始，笑出声就对了。',
    durationHint: '约 5 分钟',
  },
  act2: {
    title: '第二幕 · 频率对齐',
    subtitle: '把那些平时不好意思细问的小习惯，轻轻摆在台面上。',
    durationHint: '约 7 分钟',
  },
  act3: {
    title: '第三幕 · 借光深聊',
    subtitle: '先各自亮出直觉立场，再听听对方心里真正软的地方。',
    durationHint: '约 8 分钟',
  },
  act4: {
    title: '第四幕 · 余温落地',
    subtitle: '用一个小小的心动动作，和一张真正会兑现的约定收尾。',
    durationHint: '约 5 分钟',
  },
}

export function resolveActTier(baseTier: TemperatureTier, act: SessionActId, autoEscalate: boolean): TemperatureTier {
  if (!autoEscalate) return baseTier
  if (baseTier === 'breeze') {
    if (act === 'act1') return 'breeze'
    if (act === 'act2' || act === 'act3') return 'lamp'
    return 'lamp'
  }
  if (baseTier === 'lamp') {
    if (act === 'act1') return 'breeze'
    if (act === 'act2') return 'lamp'
    return 'candle'
  }
  return act === 'act1' ? 'lamp' : 'candle'
}

export interface SessionDeckPick {
  telepathy: TelepathyCard[]
  quickDraw: DrawingPrompt
  spectrum1D: SpectrumPrompt[]
  spectrum2D: SpectrumPrompt
  scenarios: ScenarioCard[]
  sharedDraw: DrawingPrompt
  challenge: ChallengeCard
}

export function createSessionState(
  baseTier: TemperatureTier,
  autoEscalate: boolean,
  pick: SessionDeckPick,
  now = Date.now(),
): SessionState {
  const rawSteps: Omit<SessionStep, 'index'>[] = [
    ...pick.telepathy.map((card) => ({
      act: 'act1' as const,
      actTitle: ACT_META.act1.title,
      actSubtitle: ACT_META.act1.subtitle,
      kind: 'telepathy' as const,
      tier: resolveActTier(baseTier, 'act1', autoEscalate),
      cardId: card.id,
      title: card.prompt,
    })),
    {
      act: 'act1',
      actTitle: ACT_META.act1.title,
      actSubtitle: ACT_META.act1.subtitle,
      kind: 'drawing',
      tier: resolveActTier(baseTier, 'act1', autoEscalate),
      cardId: pick.quickDraw.id,
      title: pick.quickDraw.title,
    },
    ...pick.spectrum1D.map((card) => ({
      act: 'act2' as const,
      actTitle: ACT_META.act2.title,
      actSubtitle: ACT_META.act2.subtitle,
      kind: 'spectrum' as const,
      tier: resolveActTier(baseTier, 'act2', autoEscalate),
      cardId: card.id,
      title: card.prompt,
    })),
    {
      act: 'act2',
      actTitle: ACT_META.act2.title,
      actSubtitle: ACT_META.act2.subtitle,
      kind: 'spectrum',
      tier: resolveActTier(baseTier, 'act2', autoEscalate),
      cardId: pick.spectrum2D.id,
      title: pick.spectrum2D.prompt,
    },
    ...pick.scenarios.map((card) => ({
      act: 'act3' as const,
      actTitle: ACT_META.act3.title,
      actSubtitle: ACT_META.act3.subtitle,
      kind: 'scenario' as const,
      tier: resolveActTier(baseTier, 'act3', autoEscalate),
      cardId: card.id,
      title: card.title,
    })),
    {
      act: 'act3',
      actTitle: ACT_META.act3.title,
      actSubtitle: ACT_META.act3.subtitle,
      kind: 'drawing',
      tier: resolveActTier(baseTier, 'act3', autoEscalate),
      cardId: pick.sharedDraw.id,
      title: pick.sharedDraw.title,
      optional: true,
    },
    {
      act: 'act4',
      actTitle: ACT_META.act4.title,
      actSubtitle: ACT_META.act4.subtitle,
      kind: 'challenge',
      tier: resolveActTier(baseTier, 'act4', autoEscalate),
      cardId: pick.challenge.id,
      title: pick.challenge.title,
    },
  ]

  return {
    id: `session_${now}`,
    startedAt: now,
    baseTier,
    autoEscalate,
    steps: rawSteps.map((s, index) => ({ ...s, index })),
    currentStepIndex: 0,
    shownActIntros: { act1: false, act2: false, act3: false, act4: false },
    highlights: [],
    stickers: [],
    dimensionsExplored: [],
    telepathyMatches: 0,
    telepathyTotal: 0,
    spectrumProximitySum: 0,
    spectrumCount: 0,
    completed: false,
  }
}

export function replaceCurrentStepCard(
  state: SessionState,
  newCardId: string,
  newTitle: string,
): SessionState {
  const steps = state.steps.map((step, idx) =>
    idx === state.currentStepIndex ? { ...step, cardId: newCardId, title: newTitle } : step,
  )
  return { ...state, steps }
}

export function advanceSessionStep(state: SessionState): SessionState {
  const nextIndex = state.currentStepIndex + 1
  if (nextIndex >= state.steps.length) {
    return { ...state, completed: true }
  }
  return { ...state, currentStepIndex: nextIndex }
}

export function computeResonanceSummary(state: SessionState): string {
  const avgSpectrum = state.spectrumCount > 0 ? Math.round(state.spectrumProximitySum / state.spectrumCount) : null
  if (avgSpectrum !== null && avgSpectrum >= 78) return '今夜处于罕见同频状态'
  if (state.telepathyTotal > 0 && state.telepathyMatches >= Math.ceil(state.telepathyTotal * 0.66)) {
    return '直觉默契持续升温'
  }
  if (state.stickers.length >= 2) return '彼此接住了不少细腻情绪'
  return '又多了解了一点点真实的对方'
}

export function pickSuggestedVouchers(
  templates: readonly VoucherTemplate[],
  tier: TemperatureTier,
): VoucherTemplate[] {
  const sameTier = templates.filter((t) => t.tier === tier)
  const others = templates.filter((t) => t.tier !== tier)
  return [...sameTier, ...others].slice(0, 3)
}
