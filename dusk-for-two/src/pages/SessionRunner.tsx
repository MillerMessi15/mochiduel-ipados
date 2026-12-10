import { useMemo, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { ImageExportModal } from '../components/ImageExportModal'
import { StageShell } from '../components/StageShell'
import { mergeCustomCards } from '../content'
import { formatDateZh, TIER_META } from '../data/labels'
import { selectCards, selectOneCard } from '../engine/deckSelector'
import {
  ACT_META,
  advanceSessionStep,
  computeResonanceSummary,
  createSessionState,
  replaceCurrentStepCard,
  resolveActTier,
  type SessionActId,
  type SessionState,
} from '../engine/sessionFlow'
import { ChallengeVoucherGame } from '../games/ChallengeVoucherGame'
import { CoDrawingGame } from '../games/CoDrawingGame'
import { ScenarioCardGame } from '../games/ScenarioCardGame'
import { SpectrumGame } from '../games/SpectrumGame'
import { TelepathyGame } from '../games/TelepathyGame'
import { triggerNativeHaptic } from '../native/nativeBridge'
import type {
  AmbientMode,
  CoupleProfile,
  CustomCard,
  InsightDimension,
  IssuedVoucher,
  SavedDrawing,
  SessionGazette,
} from '../types'
import { composeGazettePng } from '../utils/canvasExport'

interface SessionRunnerProps {
  profile: CoupleProfile
  customCards: readonly CustomCard[]
  onTogglePosture: () => void
  onToggleTheme: () => void
  onToggleSound: () => void
  onSelectAmbient: (mode: AmbientMode) => void
  onTogglePencilOnly: () => void
  onRecordCardPlay: (cardId: string, skipped: boolean, dimension?: InsightDimension) => void
  onSaveDrawing: (drawing: SavedDrawing) => Promise<void>
  onSaveVoucher: (voucher: IssuedVoucher) => Promise<void>
  onSaveGazette: (gazette: SessionGazette) => Promise<void>
  onExit: () => void
}

export function SessionRunner({
  profile,
  customCards,
  onTogglePosture,
  onToggleTheme,
  onToggleSound,
  onSelectAmbient,
  onTogglePencilOnly,
  onRecordCardPlay,
  onSaveDrawing,
  onSaveVoucher,
  onSaveGazette,
  onExit,
}: SessionRunnerProps) {
  const catalog = useMemo(() => mergeCustomCards(customCards), [customCards])

  const [session, setSession] = useState<SessionState>(() => {
    const usedIds = new Set<string>()
    const t1 = resolveActTier(profile.defaultTier, 'act1', profile.autoEscalate)
    const t2 = resolveActTier(profile.defaultTier, 'act2', profile.autoEscalate)
    const t3 = resolveActTier(profile.defaultTier, 'act3', profile.autoEscalate)
    const t4 = resolveActTier(profile.defaultTier, 'act4', profile.autoEscalate)

    const telepathy = selectCards(3, {
      cards: catalog.telepathy,
      tier: t1,
      allowLowerTiers: true,
      blockedTags: profile.blockedTags,
      usageMap: profile.cardUsage,
      currentSessionOrder: profile.sessionCounter,
    })
    telepathy.forEach((c) => usedIds.add(c.id))

    const quickDraw =
      selectOneCard({
        cards: catalog.drawing,
        tier: t1,
        allowLowerTiers: true,
        blockedTags: profile.blockedTags,
        usageMap: profile.cardUsage,
        currentSessionOrder: profile.sessionCounter,
        predicate: (d) => d.mode !== 'shared',
      }) ?? catalog.drawing[0]
    usedIds.add(quickDraw.id)

    const spectrum1D = selectCards(2, {
      cards: catalog.spectrum,
      tier: t2,
      allowLowerTiers: true,
      blockedTags: profile.blockedTags,
      usageMap: profile.cardUsage,
      currentSessionOrder: profile.sessionCounter,
      predicate: (s) => s.kind === '1d',
    })
    spectrum1D.forEach((s) => usedIds.add(s.id))

    const spectrum2D =
      selectOneCard({
        cards: catalog.spectrum,
        tier: t2,
        allowLowerTiers: true,
        blockedTags: profile.blockedTags,
        usageMap: profile.cardUsage,
        currentSessionOrder: profile.sessionCounter,
        excludeIds: usedIds,
        predicate: (s) => s.kind === '2d',
      }) ?? catalog.spectrum.find((s) => s.kind === '2d')!
    usedIds.add(spectrum2D.id)

    const scenarios = selectCards(2, {
      cards: catalog.scenario,
      tier: t3,
      allowLowerTiers: true,
      blockedTags: profile.blockedTags,
      usageMap: profile.cardUsage,
      currentSessionOrder: profile.sessionCounter,
    })

    const sharedDraw =
      selectOneCard({
        cards: catalog.drawing,
        tier: t3,
        allowLowerTiers: true,
        blockedTags: profile.blockedTags,
        usageMap: profile.cardUsage,
        currentSessionOrder: profile.sessionCounter,
        excludeIds: usedIds,
        predicate: (d) => d.mode === 'shared',
      }) ?? catalog.drawing.find((d) => d.mode === 'shared')!

    const challenge =
      selectOneCard({
        cards: catalog.challenge,
        tier: t4,
        allowLowerTiers: true,
        blockedTags: profile.blockedTags,
        usageMap: profile.cardUsage,
        currentSessionOrder: profile.sessionCounter,
      }) ?? catalog.challenge[0]

    return createSessionState(profile.defaultTier, profile.autoEscalate, {
      telepathy,
      quickDraw,
      spectrum1D,
      spectrum2D,
      scenarios,
      sharedDraw,
      challenge,
    })
  })

  const [finalGazette, setFinalGazette] = useState<SessionGazette | null>(null)
  const [exportUrl, setExportUrl] = useState<string | null>(null)
  const [setterSwap, setSetterSwap] = useState(0)

  const currentStep = session.steps[session.currentStepIndex]
  const activeAct: SessionActId | null = currentStep ? currentStep.act : null
  const needsActIntro = Boolean(activeAct && !session.shownActIntros[activeAct] && !session.completed)

  function dismissActIntro(act: SessionActId) {
    soundEngine.play('paperFlip')
    setSession((prev) => ({
      ...prev,
      shownActIntros: { ...prev.shownActIntros, [act]: true },
    }))
  }

  function handleGentleSkip() {
    if (!currentStep) return
    const usedIds = new Set(session.steps.map((s) => s.cardId))
    onRecordCardPlay(currentStep.cardId, true)

    if (currentStep.kind === 'telepathy') {
      const next = selectOneCard({
        cards: catalog.telepathy,
        tier: currentStep.tier,
        allowLowerTiers: true,
        blockedTags: profile.blockedTags,
        usageMap: profile.cardUsage,
        currentSessionOrder: profile.sessionCounter,
        excludeIds: usedIds,
      })
      if (next) setSession((s) => replaceCurrentStepCard(s, next.id, next.prompt))
    } else if (currentStep.kind === 'spectrum') {
      const curSpec = catalog.spectrum.find((x) => x.id === currentStep.cardId)
      const next = selectOneCard({
        cards: catalog.spectrum,
        tier: currentStep.tier,
        allowLowerTiers: true,
        blockedTags: profile.blockedTags,
        usageMap: profile.cardUsage,
        currentSessionOrder: profile.sessionCounter,
        excludeIds: usedIds,
        predicate: (x) => (curSpec ? x.kind === curSpec.kind : true),
      })
      if (next) setSession((s) => replaceCurrentStepCard(s, next.id, next.prompt))
    } else if (currentStep.kind === 'drawing') {
      const next = selectOneCard({
        cards: catalog.drawing,
        tier: currentStep.tier,
        allowLowerTiers: true,
        blockedTags: profile.blockedTags,
        usageMap: profile.cardUsage,
        currentSessionOrder: profile.sessionCounter,
        excludeIds: usedIds,
      })
      if (next) setSession((s) => replaceCurrentStepCard(s, next.id, next.title))
    } else if (currentStep.kind === 'scenario') {
      const next = selectOneCard({
        cards: catalog.scenario,
        tier: currentStep.tier,
        allowLowerTiers: true,
        blockedTags: profile.blockedTags,
        usageMap: profile.cardUsage,
        currentSessionOrder: profile.sessionCounter,
        excludeIds: usedIds,
      })
      if (next) setSession((s) => replaceCurrentStepCard(s, next.id, next.title))
    } else if (currentStep.kind === 'challenge') {
      const next = selectOneCard({
        cards: catalog.challenge,
        tier: currentStep.tier,
        allowLowerTiers: true,
        blockedTags: profile.blockedTags,
        usageMap: profile.cardUsage,
        currentSessionOrder: profile.sessionCounter,
        excludeIds: usedIds,
      })
      if (next) setSession((s) => replaceCurrentStepCard(s, next.id, next.title))
    }
  }

  async function completeStep(update: Partial<SessionState>, dimension?: InsightDimension) {
    if (currentStep) {
      onRecordCardPlay(currentStep.cardId, false, dimension)
    }

    const merged: SessionState = {
      ...session,
      ...update,
      dimensionsExplored: dimension && !session.dimensionsExplored.includes(dimension)
        ? [...session.dimensionsExplored, dimension]
        : session.dimensionsExplored,
    }
    const nextState = advanceSessionStep(merged)
    setSession(nextState)

    if (nextState.completed) {
      const now = Date.now()
      const gazette: SessionGazette = {
        id: `gazette_${now}`,
        createdAt: now,
        dateLabel: formatDateZh(now),
        tier: nextState.baseTier,
        autoEscalate: nextState.autoEscalate,
        p1Name: profile.players[0].name,
        p2Name: profile.players[1].name,
        highlights: nextState.highlights,
        resonanceScoreLabel: computeResonanceSummary(nextState),
        stickers: nextState.stickers,
        drawingThumbnailUrl: nextState.drawingThumbnailUrl,
        drawingCaption: nextState.drawingCaption,
        voucherTitle: nextState.voucherTitle,
        dimensionsExplored: nextState.dimensionsExplored,
      }
      await onSaveGazette(gazette)
      setFinalGazette(gazette)
      soundEngine.play('spark')
      void triggerNativeHaptic('spark')
    }
  }

  if (session.completed && finalGazette) {
    return (
      <StageShell
        title="今夜双人小报"
        subtitle="已自动珍藏进你们的回忆手账"
        tier={profile.defaultTier}
        posture={profile.posture}
        theme={profile.theme}
        soundEnabled={profile.soundEnabled}
        ambientMode={profile.ambientMode}
        onBack={onExit}
        onTogglePosture={onTogglePosture}
        onToggleTheme={onToggleTheme}
        onToggleSound={onToggleSound}
        onSelectAmbient={onSelectAmbient}
      >
        <div className="max-w-4xl mx-auto w-full h-full flex items-center justify-center p-2 overflow-y-auto scroll-panel">
          <div className="tactile-card w-full p-7 md:p-9 flex flex-col gap-5 animate-fade-slide">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <div className="text-xs font-semibold text-[var(--accent-glow)]">
                  DUSK FOR TWO · 今夜留念小报
                </div>
                <h2 className="font-editorial text-3xl font-bold mt-1">
                  {finalGazette.p1Name} & {finalGazette.p2Name}
                </h2>
                <div className="text-xs text-[var(--ink-muted)] mt-1">
                  {finalGazette.dateLabel} · {TIER_META[finalGazette.tier].label}
                </div>
              </div>
              <span className="px-4 py-2 rounded-2xl bg-[var(--accent-glow-soft)] font-editorial text-lg font-bold">
                ✦ {finalGazette.resonanceScoreLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {finalGazette.drawingThumbnailUrl && (
                <div className="md:col-span-5 polaroid-card rotate-[-1.5deg]">
                  <img
                    src={finalGazette.drawingThumbnailUrl}
                    alt={finalGazette.drawingCaption}
                    className="w-full aspect-[4/3] object-contain bg-[#FAF5EE] rounded"
                  />
                  <div className="font-editorial text-sm font-bold text-[#3B2F36] mt-2">
                    {finalGazette.drawingCaption || '今夜共绘'}
                  </div>
                </div>
              )}

              <div className={`${finalGazette.drawingThumbnailUrl ? 'md:col-span-7' : 'md:col-span-12'} space-y-3`}>
                <div className="text-xs font-semibold text-[var(--accent-glow)]">今晚的微光时刻</div>
                <ul className="space-y-2 text-sm">
                  {(finalGazette.highlights.length > 0
                    ? finalGazette.highlights
                    : ['认真陪彼此走完了四幕晚风局。']
                  ).map((h, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[var(--accent-glow)]">•</span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                {finalGazette.voucherTitle && (
                  <div className="p-4 rounded-2xl bg-[var(--p1-soft)] text-[var(--p1-ink)] mt-3">
                    <div className="text-xs font-semibold">今夜盖章签发 · 约会兑换券</div>
                    <div className="font-editorial text-xl font-bold mt-0.5">
                      {finalGazette.voucherTitle}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                className="tactile-btn px-5 text-sm"
                onClick={async () => {
                  soundEngine.play('tap')
                  const png = await composeGazettePng(finalGazette, profile.theme)
                  setExportUrl(png)
                }}
              >
                导出今夜小报 PNG ↗
              </button>
              <button
                type="button"
                className="tactile-btn tactile-btn-primary px-7 text-sm md:text-base"
                onClick={() => {
                  soundEngine.play('tap')
                  onExit()
                }}
              >
                收进回忆手账并返回主页
              </button>
            </div>
          </div>
        </div>

        {exportUrl && (
          <ImageExportModal
            title="今夜双人小报"
            dataUrl={exportUrl}
            filename={`dusk-gazette-${Date.now()}.png`}
            onClose={() => setExportUrl(null)}
          />
        )}
      </StageShell>
    )
  }

  return (
    <StageShell
      title={currentStep?.actTitle ?? '今夜升温局'}
      subtitle={currentStep?.actSubtitle}
      tier={currentStep?.tier ?? profile.defaultTier}
      posture={profile.posture}
      theme={profile.theme}
      soundEnabled={profile.soundEnabled}
      ambientMode={profile.ambientMode}
      progressText={`${session.currentStepIndex + 1} / ${session.steps.length}`}
      canSkip={!needsActIntro}
      onBack={onExit}
      onTogglePosture={onTogglePosture}
      onToggleTheme={onToggleTheme}
      onToggleSound={onToggleSound}
      onSelectAmbient={onSelectAmbient}
      onGentleSkip={handleGentleSkip}
    >
      {needsActIntro && activeAct ? (
        <div className="w-full h-full flex items-center justify-center p-4">
          <div className="tactile-card max-w-xl w-full p-8 md:p-12 text-center flex flex-col items-center gap-5 animate-fade-slide">
            <span className="px-3.5 py-1 rounded-full text-xs font-semibold bg-[var(--accent-glow-soft)]">
              {ACT_META[activeAct].durationHint}
            </span>
            <h2 className="font-editorial text-3xl md:text-4xl font-bold">
              {ACT_META[activeAct].title}
            </h2>
            <p className="text-base text-[var(--ink-muted)] leading-relaxed">
              {ACT_META[activeAct].subtitle}
            </p>
            <button
              type="button"
              className="tactile-btn tactile-btn-primary px-9 text-base mt-2"
              onClick={() => dismissActIntro(activeAct)}
            >
              掀开这一幕 →
            </button>
          </div>
        </div>
      ) : currentStep?.kind === 'telepathy' ? (
        (() => {
          const card = catalog.telepathy.find((c) => c.id === currentStep.cardId) ?? catalog.telepathy[0]
          return (
            <TelepathyGame
              card={card}
              players={profile.players}
              posture={profile.posture}
              onComplete={({ matched, summary }) => {
                void completeStep(
                  {
                    telepathyMatches: session.telepathyMatches + (matched ? 1 : 0),
                    telepathyTotal: session.telepathyTotal + 1,
                    highlights: [...session.highlights, summary],
                  },
                  card.dimension,
                )
              }}
            />
          )
        })()
      ) : currentStep?.kind === 'spectrum' ? (
        (() => {
          const prompt = catalog.spectrum.find((c) => c.id === currentStep.cardId) ?? catalog.spectrum[0]
          return (
            <SpectrumGame
              prompt={prompt}
              players={profile.players}
              posture={profile.posture}
              setterIndex={(setterSwap % 2) as 0 | 1}
              onComplete={({ proximity, summary }) => {
                setSetterSwap((n) => n + 1)
                void completeStep(
                  {
                    spectrumProximitySum: session.spectrumProximitySum + proximity,
                    spectrumCount: session.spectrumCount + 1,
                    highlights: [...session.highlights, summary],
                  },
                  prompt.dimension,
                )
              }}
            />
          )
        })()
      ) : currentStep?.kind === 'drawing' ? (
        (() => {
          const prompt = catalog.drawing.find((c) => c.id === currentStep.cardId) ?? catalog.drawing[0]
          return (
            <div className="w-full h-full flex flex-col min-h-0">
              {currentStep.optional && (
                <div className="flex justify-end mb-1 shrink-0">
                  <button
                    type="button"
                    className="text-xs text-[var(--ink-muted)] underline px-2"
                    onClick={() => {
                      soundEngine.play('paperFlip')
                      void completeStep({})
                    }}
                  >
                    跳过本轮可选共绘，直接进入第四幕 →
                  </button>
                </div>
              )}
              <div className="flex-1 min-h-0">
                <CoDrawingGame
                  prompt={prompt}
                  players={profile.players}
                  posture={profile.posture}
                  pencilOnly={profile.pencilOnly}
                  onTogglePencilOnly={onTogglePencilOnly}
                  onSaveDrawing={onSaveDrawing}
                  onComplete={({ drawing }) => {
                    void completeStep(
                      drawing
                        ? {
                            drawingThumbnailUrl: drawing.dataUrl,
                            drawingCaption: drawing.caption,
                            highlights: [...session.highlights, `共同画下了一幅「${drawing.caption}」`],
                          }
                        : {},
                      prompt.dimension,
                    )
                  }}
                />
              </div>
            </div>
          )
        })()
      ) : currentStep?.kind === 'scenario' ? (
        (() => {
          const card = catalog.scenario.find((c) => c.id === currentStep.cardId) ?? catalog.scenario[0]
          return (
            <ScenarioCardGame
              card={card}
              players={profile.players}
              posture={profile.posture}
              onComplete={({ stickers, summary }) => {
                void completeStep(
                  {
                    stickers: [...session.stickers, ...stickers],
                    highlights: [...session.highlights, summary],
                  },
                  card.dimension,
                )
              }}
            />
          )
        })()
      ) : currentStep?.kind === 'challenge' ? (
        (() => {
          const challenge = catalog.challenge.find((c) => c.id === currentStep.cardId) ?? catalog.challenge[0]
          const safeVouchers = catalog.voucher.filter(
            (v) => !v.tags || !v.tags.some((t) => profile.blockedTags.includes(t)),
          )
          return (
            <ChallengeVoucherGame
              challenge={challenge}
              voucherTemplates={safeVouchers}
              tier={currentStep.tier}
              players={profile.players}
              onSaveVoucher={onSaveVoucher}
              onComplete={({ voucher, summary }) => {
                void completeStep(
                  {
                    voucherTitle: voucher?.title,
                    highlights: [...session.highlights, summary],
                  },
                  challenge.dimension,
                )
              }}
            />
          )
        })()
      ) : null}
    </StageShell>
  )
}
