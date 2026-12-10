import { useEffect, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { STICKER_META } from '../data/labels'
import { triggerNativeHaptic } from '../native/nativeBridge'
import type { PlayerIdentity, PostureMode, ScenarioCard, StickerStamp, StickerType } from '../types'

interface ScenarioCardGameProps {
  card: ScenarioCard
  players: [PlayerIdentity, PlayerIdentity]
  posture: PostureMode
  actionLabel?: string
  onComplete: (result: { stickers: StickerStamp[]; summary: string }) => void
}

export function ScenarioCardGame({
  card,
  players,
  posture,
  actionLabel = '继续下一幕',
  onComplete,
}: ScenarioCardGameProps) {
  const [unsealed, setUnsealed] = useState(false)
  const [p1Stance, setP1Stance] = useState<string | null>(null)
  const [p2Stance, setP2Stance] = useState<string | null>(null)
  const [stancesRevealed, setStancesRevealed] = useState(false)
  const [p1Sticker, setP1Sticker] = useState<StickerType | null>(null)
  const [p2Sticker, setP2Sticker] = useState<StickerType | null>(null)

  useEffect(() => {
    setUnsealed(false)
    setP1Stance(null)
    setP2Stance(null)
    setStancesRevealed(false)
    setP1Sticker(null)
    setP2Sticker(null)
  }, [card.id])

  useEffect(() => {
    if (p1Stance && p2Stance && !stancesRevealed) {
      const t = setTimeout(() => {
        setStancesRevealed(true)
        soundEngine.play('reveal')
        void triggerNativeHaptic('reveal')
      }, 280)
      return () => clearTimeout(t)
    }
  }, [p1Stance, p2Stance, stancesRevealed])

  const renderStanceSelector = (side: 'p1' | 'p2', rotated: boolean) => {
    const player = side === 'p1' ? players[0] : players[1]
    const pick = side === 'p1' ? p1Stance : p2Stance
    const setPick = side === 'p1' ? setP1Stance : setP2Stance
    const accent = side === 'p1' ? 'var(--p1-accent)' : 'var(--p2-accent)'
    const soft = side === 'p1' ? 'var(--p1-soft)' : 'var(--p2-soft)'
    const ink = side === 'p1' ? 'var(--p1-ink)' : 'var(--p2-ink)'

    return (
      <div className={`tactile-card p-4 flex flex-col gap-2.5 ${rotated ? 'rotate-180-player' : ''}`}>
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: accent }} />
            {player.name} 先亮直觉态度
          </span>
          <span style={{ color: ink }}>
            {stancesRevealed ? '已揭晓' : pick ? '✦ 已封锁待揭晓' : '请选 1 条'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {card.stances.map((st) => {
            const selected = pick === st
            const hideSelection = pick !== null && !stancesRevealed
            return (
              <button
                key={st}
                type="button"
                disabled={stancesRevealed}
                className="tactile-btn px-3 py-2.5 text-left text-xs md:text-sm min-h-[48px]"
                style={
                  stancesRevealed && selected
                    ? { backgroundColor: soft, borderColor: accent, color: ink }
                    : undefined
                }
                onClick={() => {
                  if (hideSelection) return
                  soundEngine.play('lock')
                  setPick(st)
                }}
              >
                {hideSelection ? '已悄悄选好（等待另一半）' : st}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  function finishCard() {
    const stickers: StickerStamp[] = []
    if (p1Sticker) stickers.push({ from: 'p1', sticker: p1Sticker, cardTitle: card.title })
    if (p2Sticker) stickers.push({ from: 'p2', sticker: p2Sticker, cardTitle: card.title })
    soundEngine.play('paperFlip')
    onComplete({
      stickers,
      summary: `深聊情境「${card.title}」并交换了 ${stickers.length} 枚贴纸`,
    })
  }

  if (!unsealed) {
    return (
      <div className="w-full h-full flex items-center justify-center p-4">
        <div className="tactile-card max-w-xl w-full p-8 md:p-10 flex flex-col items-center text-center gap-5">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[var(--accent-glow-soft)]">
            情境盲盒 · 深度对话卡
          </span>
          <h3 className="font-editorial text-2xl md:text-3xl font-bold">{card.title}</h3>
          <p className="text-sm text-[var(--ink-muted)]">
            先分别盲选直觉态度，再展开引导深聊，最后给彼此贴一枚回应贴纸。
          </p>
          <button
            type="button"
            className="wax-seal-btn w-28 h-28 flex flex-col items-center justify-center font-editorial font-bold text-lg animate-gentle-pulse"
            onClick={() => {
              soundEngine.play('waxStamp')
              void triggerNativeHaptic('waxStamp')
              setUnsealed(true)
            }}
          >
            <span>拆封</span>
            <span className="text-xs font-sans font-normal opacity-80">点击开启</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full h-full max-w-6xl mx-auto flex flex-col justify-between gap-3 py-1 overflow-y-auto scroll-panel">
      {posture === 'face-to-face' && !stancesRevealed && renderStanceSelector('p2', true)}

      {/* Scene Card */}
      <div className="tactile-card p-5 md:p-7 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--accent-glow)]">
            ✦ {card.title}
          </span>
          {card.isCustom && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--accent-glow-soft)]">专属自制</span>
          )}
        </div>
        <p className="font-editorial text-xl md:text-2xl font-bold leading-relaxed">
          {card.scene}
        </p>

        {stancesRevealed && (
          <div className="mt-2 p-4 rounded-2xl bg-[var(--bg-surface)] flex flex-col gap-3 animate-fade-slide">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--p1-soft)', color: 'var(--p1-ink)' }}>
                <span className="font-bold">{players[0].name}：</span>
                {p1Stance}
              </div>
              <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--p2-soft)', color: 'var(--p2-ink)' }}>
                <span className="font-bold">{players[1].name}：</span>
                {p2Stance}
              </div>
            </div>
            <div className="text-base font-medium pt-1">
              💬 顺着聊一句：{card.followUp}
            </div>
          </div>
        )}
      </div>

      {!stancesRevealed ? (
        posture === 'face-to-face' ? (
          renderStanceSelector('p1', false)
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {renderStanceSelector('p1', false)}
            {renderStanceSelector('p2', false)}
          </div>
        )
      ) : (
        /* Sticker Exchange */
        <div className="tactile-card p-5 flex flex-col md:flex-row items-center justify-between gap-4 animate-fade-slide">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 w-full">
            {([
              ['p1', players[0].name, p1Sticker, setP1Sticker],
              ['p2', players[1].name, p2Sticker, setP2Sticker],
            ] as const).map(([pid, name, current, setter]) => (
              <div key={pid} className="flex flex-col gap-2">
                <div className="text-xs font-semibold text-[var(--ink-muted)]">
                  {name} 给对方贴一枚回应贴纸：
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(STICKER_META) as StickerType[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                        current === st
                          ? 'bg-[var(--accent-glow)] text-[#261b17] border-[var(--accent-glow)] scale-105'
                          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                      }`}
                      onClick={() => {
                        soundEngine.play('sticker')
                        void triggerNativeHaptic('sticker')
                        setter(st)
                      }}
                    >
                      {STICKER_META[st].icon} {STICKER_META[st].label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="tactile-btn tactile-btn-primary px-7 shrink-0 text-sm md:text-base"
            onClick={finishCard}
          >
            {actionLabel} →
          </button>
        </div>
      )}
    </div>
  )
}
