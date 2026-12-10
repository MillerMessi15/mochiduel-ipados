import { useMemo, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { StageShell } from '../components/StageShell'
import { mergeCustomCards } from '../content'
import { TIER_META } from '../data/labels'
import { selectOneCard } from '../engine/deckSelector'
import { ChallengeVoucherGame } from '../games/ChallengeVoucherGame'
import { CoDrawingGame } from '../games/CoDrawingGame'
import { ScenarioCardGame } from '../games/ScenarioCardGame'
import { SpectrumGame } from '../games/SpectrumGame'
import { TelepathyGame } from '../games/TelepathyGame'
import type {
  AmbientMode,
  CoupleProfile,
  CustomCard,
  GameKind,
  InsightDimension,
  IssuedVoucher,
  SavedDrawing,
  TemperatureTier,
} from '../types'

interface PlayroomPageProps {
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
}

const GAME_CARDS: { kind: GameKind; icon: string; name: string; desc: string }[] = [
  {
    kind: 'telepathy',
    icon: '✦',
    name: '心有灵犀 · 双向指认',
    desc: '贴边防窥盲选“谁更可能”或“二选一”，同步掀盖触发默契共鸣或 30 秒小辩护。',
  },
  {
    kind: 'spectrum',
    icon: '◈',
    name: '默契频谱 · 灵魂坐标',
    desc: '一维滑块与二维灵魂星图，一方火漆定标、另一方猜位置，直观看见彼此频道差。',
  },
  {
    kind: 'drawing',
    icon: '✎',
    name: '拍立得共绘画室',
    desc: '支持双人同时落笔与 Apple Pencil，“我眼中的你”“折纸拼画”冲印存图。',
  },
  {
    kind: 'scenario',
    icon: '✉',
    name: '情境盲盒 · 深度对话卡',
    desc: '拆封微情境卡，先盲选态度标签再聊理由，互相贴一枚懂你贴纸。',
  },
  {
    kind: 'challenge',
    icon: '❦',
    name: '心动微挑战 & 约会兑换券',
    desc: '优雅克制的现实微互动，顺便盖章签发一张真正会兑现的约会兑换券。',
  },
]

export function PlayroomPage({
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
}: PlayroomPageProps) {
  const catalog = useMemo(() => mergeCustomCards(customCards), [customCards])
  const [tier, setTier] = useState<TemperatureTier>(profile.defaultTier)
  const [activeKind, setActiveKind] = useState<GameKind | null>(null)
  const [activeCardId, setActiveCardId] = useState<string | null>(null)
  const [roundCounter, setRoundCounter] = useState(0)

  function pickCardFor(kind: GameKind, excludeId?: string) {
    const excludeIds = excludeId ? new Set([excludeId]) : undefined
    const common = {
      tier,
      allowLowerTiers: true,
      blockedTags: profile.blockedTags,
      usageMap: profile.cardUsage,
      currentSessionOrder: profile.sessionCounter,
      excludeIds,
    }
    if (kind === 'telepathy') {
      return (selectOneCard({ ...common, cards: catalog.telepathy }) ?? catalog.telepathy[0]).id
    }
    if (kind === 'spectrum') {
      return (selectOneCard({ ...common, cards: catalog.spectrum }) ?? catalog.spectrum[0]).id
    }
    if (kind === 'drawing') {
      return (selectOneCard({ ...common, cards: catalog.drawing }) ?? catalog.drawing[0]).id
    }
    if (kind === 'scenario') {
      return (selectOneCard({ ...common, cards: catalog.scenario }) ?? catalog.scenario[0]).id
    }
    return (selectOneCard({ ...common, cards: catalog.challenge }) ?? catalog.challenge[0]).id
  }

  function launchGame(kind: GameKind) {
    soundEngine.play('waxStamp')
    setActiveKind(kind)
    setActiveCardId(pickCardFor(kind))
  }

  function nextCard(skipped: boolean, dimension?: InsightDimension) {
    if (!activeKind || !activeCardId) return
    onRecordCardPlay(activeCardId, skipped, dimension)
    setRoundCounter((n) => n + 1)
    setActiveCardId(pickCardFor(activeKind, activeCardId))
  }

  if (activeKind && activeCardId) {
    const title = GAME_CARDS.find((g) => g.kind === activeKind)?.name ?? '自由单玩'
    return (
      <div className="fixed inset-0 z-40 bg-[var(--bg-canvas)]">
        <StageShell
          title={title}
          tier={tier}
          posture={profile.posture}
          theme={profile.theme}
          soundEnabled={profile.soundEnabled}
          ambientMode={profile.ambientMode}
          canSkip
          onBack={() => setActiveKind(null)}
          onTogglePosture={onTogglePosture}
          onToggleTheme={onToggleTheme}
          onToggleSound={onToggleSound}
          onSelectAmbient={onSelectAmbient}
          onGentleSkip={() => nextCard(true)}
        >
          {activeKind === 'telepathy' && (
            <TelepathyGame
              card={catalog.telepathy.find((c) => c.id === activeCardId) ?? catalog.telepathy[0]}
              players={profile.players}
              posture={profile.posture}
              actionLabel="再来一题"
              onComplete={() => {
                const c = catalog.telepathy.find((x) => x.id === activeCardId)
                nextCard(false, c?.dimension)
              }}
            />
          )}
          {activeKind === 'spectrum' && (
            <SpectrumGame
              prompt={catalog.spectrum.find((c) => c.id === activeCardId) ?? catalog.spectrum[0]}
              players={profile.players}
              posture={profile.posture}
              setterIndex={(roundCounter % 2) as 0 | 1}
              actionLabel="换一题互猜"
              onComplete={() => {
                const c = catalog.spectrum.find((x) => x.id === activeCardId)
                nextCard(false, c?.dimension)
              }}
            />
          )}
          {activeKind === 'drawing' && (
            <CoDrawingGame
              prompt={catalog.drawing.find((c) => c.id === activeCardId) ?? catalog.drawing[0]}
              players={profile.players}
              posture={profile.posture}
              pencilOnly={profile.pencilOnly}
              onTogglePencilOnly={onTogglePencilOnly}
              onSaveDrawing={onSaveDrawing}
              actionLabel="再画一幅"
              onComplete={() => {
                const c = catalog.drawing.find((x) => x.id === activeCardId)
                nextCard(false, c?.dimension)
              }}
            />
          )}
          {activeKind === 'scenario' && (
            <ScenarioCardGame
              card={catalog.scenario.find((c) => c.id === activeCardId) ?? catalog.scenario[0]}
              players={profile.players}
              posture={profile.posture}
              actionLabel="抽下一张盲盒"
              onComplete={() => {
                const c = catalog.scenario.find((x) => x.id === activeCardId)
                nextCard(false, c?.dimension)
              }}
            />
          )}
          {activeKind === 'challenge' && (
            <ChallengeVoucherGame
              challenge={catalog.challenge.find((c) => c.id === activeCardId) ?? catalog.challenge[0]}
              voucherTemplates={catalog.voucher}
              tier={tier}
              players={profile.players}
              onSaveVoucher={onSaveVoucher}
              onComplete={() => {
                const c = catalog.challenge.find((x) => x.id === activeCardId)
                nextCard(false, c?.dimension)
              }}
            />
          )}
        </StageShell>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto w-full px-5 md:px-10 py-6 flex flex-col gap-6 pb-28">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-bold">自由单玩大厅</h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            想先热热场或单挑某个喜欢的玩法，随时从这里直接开一局。
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[var(--surface-card)] p-1.5 rounded-2xl border border-[var(--border-hairline)]">
          {(['breeze', 'lamp', 'candle'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                soundEngine.play('tap')
                setTier(t)
              }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                tier === t
                  ? 'bg-[var(--accent-glow)] text-[#261b17]'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              {TIER_META[t].short}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {GAME_CARDS.map((g) => (
          <div key={g.kind} className="tactile-card p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-[var(--accent-glow-soft)] flex items-center justify-center text-xl text-[var(--accent-glow)]">
                {g.icon}
              </div>
              <h2 className="font-editorial text-xl font-bold">{g.name}</h2>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">{g.desc}</p>
            </div>

            <button
              type="button"
              className="tactile-btn tactile-btn-primary w-full text-sm"
              onClick={() => launchGame(g.kind)}
            >
              点开玩一轮 →
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
