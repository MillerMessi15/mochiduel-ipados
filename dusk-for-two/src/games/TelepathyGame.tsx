import { useEffect, useMemo, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { triggerNativeHaptic } from '../native/nativeBridge'
import type { PlayerIdentity, PostureMode, TelepathyCard } from '../types'

interface TelepathyGameProps {
  card: TelepathyCard
  players: [PlayerIdentity, PlayerIdentity]
  posture: PostureMode
  actionLabel?: string
  onComplete: (result: { matched: boolean; summary: string }) => void
}

export function TelepathyGame({
  card,
  players,
  posture,
  actionLabel = '下一题',
  onComplete,
}: TelepathyGameProps) {
  const [p1Pick, setP1Pick] = useState<string | null>(null)
  const [p2Pick, setP2Pick] = useState<string | null>(null)
  const [flashSide, setFlashSide] = useState<'p1' | 'p2' | null>(null)
  const [countdown, setCountdown] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)

  const choices = useMemo(() => {
    if (card.mode === 'who') {
      return [players[0].name, players[1].name]
    }
    return card.options ?? ['选项 A', '选项 B']
  }, [card, players])

  useEffect(() => {
    setP1Pick(null)
    setP2Pick(null)
    setFlashSide(null)
    setCountdown(null)
    setRevealed(false)
  }, [card.id])

  useEffect(() => {
    if (!p1Pick || !p2Pick || revealed) return
    setCountdown(3)
    soundEngine.play('countdown')
    const t1 = setTimeout(() => {
      setCountdown(2)
      soundEngine.play('countdown')
    }, 340)
    const t2 = setTimeout(() => {
      setCountdown(1)
      soundEngine.play('countdown')
    }, 680)
    const t3 = setTimeout(() => {
      setCountdown(null)
      setRevealed(true)
      soundEngine.play('reveal')
      void triggerNativeHaptic('reveal')
    }, 1020)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [p1Pick, p2Pick, revealed])

  function handlePick(side: 'p1' | 'p2', choice: string) {
    if (revealed || countdown !== null) return
    soundEngine.play('lock')
    void triggerNativeHaptic('lock')
    setFlashSide(side)
    setTimeout(() => setFlashSide((cur) => (cur === side ? null : cur)), 130)
    if (side === 'p1') setP1Pick(choice)
    else setP2Pick(choice)
  }

  const matched = revealed && p1Pick !== null && p1Pick === p2Pick

  const renderPlayerPad = (side: 'p1' | 'p2', rotated: boolean) => {
    const player = side === 'p1' ? players[0] : players[1]
    const pick = side === 'p1' ? p1Pick : p2Pick
    const accent = side === 'p1' ? 'var(--p1-accent)' : 'var(--p2-accent)'
    const soft = side === 'p1' ? 'var(--p1-soft)' : 'var(--p2-soft)'
    const ink = side === 'p1' ? 'var(--p1-ink)' : 'var(--p2-ink)'
    const locked = pick !== null && !revealed

    return (
      <div
        className={`tactile-card p-4 md:p-5 flex flex-col justify-between gap-3 ${
          rotated ? 'rotate-180-player' : ''
        }`}
        style={{ borderColor: pick ? accent : undefined }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: accent }} />
            <span className="font-semibold text-sm">{player.name}</span>
          </div>
          <span className="text-xs px-2.5 py-0.5 rounded-full font-medium" style={{ backgroundColor: soft, color: ink }}>
            {revealed ? `选了：${pick}` : locked ? '✦ 火漆已落锁' : '请悄悄盲选'}
          </span>
        </div>

        {locked && flashSide !== side ? (
          <div className="flex-1 min-h-[120px] rounded-2xl bg-[var(--bg-surface)] border border-dashed border-[var(--border-hairline)] flex flex-col items-center justify-center gap-2 p-4">
            <div className="w-12 h-12 rounded-full wax-seal-btn flex items-center justify-center text-base font-bold">
              封
            </div>
            <div className="text-xs text-[var(--ink-muted)]">已防窥落锁 · 等待另一半选择</div>
            <button
              type="button"
              className="text-xs underline text-[var(--ink-muted)] mt-1"
              onClick={() => (side === 'p1' ? setP1Pick(null) : setP2Pick(null))}
            >
              重选一次
            </button>
          </div>
        ) : (
          <div className={`grid gap-2.5 ${choices.length > 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {choices.map((opt, idx) => {
              const isSelected = pick === opt
              const showChoiceHighlight = revealed ? isSelected : flashSide === side && isSelected
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={revealed}
                  onClick={() => handlePick(side, opt)}
                  className="tactile-btn px-4 py-3 text-left flex items-center gap-2.5 text-sm md:text-base min-h-[60px]"
                  style={
                    showChoiceHighlight
                      ? { backgroundColor: soft, borderColor: accent, color: ink }
                      : undefined
                  }
                >
                  <span
                    className="w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0"
                    style={{ backgroundColor: soft, color: ink }}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="w-full h-full flex flex-col justify-between gap-4 max-w-6xl mx-auto py-2">
      {/* Face-to-face mode puts P2 upside down on top */}
      {posture === 'face-to-face' ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-3">
          {renderPlayerPad('p2', true)}

          <div className="tactile-card px-6 py-4 text-center flex flex-col items-center justify-center gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-glow)]">
              <span>心有灵犀 · 面对面防窥盲选</span>
              {card.isCustom && <span className="px-2 py-0.5 rounded-full bg-[var(--accent-glow-soft)]">专属自制</span>}
            </div>
            <h3 className="font-editorial text-xl md:text-2xl font-bold leading-snug max-w-3xl">
              {card.prompt}
            </h3>
            {countdown !== null && (
              <div className="text-2xl font-bold text-[var(--accent-glow)] animate-bounce">
                即将揭晓 {countdown}…
              </div>
            )}
            {revealed && (
              <div className="mt-1 flex flex-col items-center gap-2 animate-fade-slide">
                <div className="text-sm font-bold text-[var(--accent-glow)]">
                  {matched ? '✦ 默契同频！你们选了完全一样的答案' : '☀ 观点碰撞！解锁 30 秒小辩护'}
                </div>
                <p className="text-sm text-[var(--ink-muted)] max-w-2xl">
                  {matched ? card.resonanceNote : card.defensePrompt}
                </p>
                <button
                  type="button"
                  className="tactile-btn tactile-btn-primary px-7 text-sm mt-1"
                  onClick={() => {
                    soundEngine.play('paperFlip')
                    onComplete({
                      matched,
                      summary: matched
                        ? `在「${card.prompt.slice(0, 18)}…」选中了同一答案：${p1Pick}`
                        : `在「${card.prompt.slice(0, 18)}…」各自展开了有趣的小辩护`,
                    })
                  }}
                >
                  {actionLabel} →
                </button>
              </div>
            )}
          </div>

          {renderPlayerPad('p1', false)}
        </div>
      ) : (
        /* Side-by-side horizontal layout */
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-4">
          <div className="tactile-card p-6 md:p-8 text-center flex flex-col items-center justify-center gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-glow)]">
              <span>
                {card.mode === 'who'
                  ? '谁更可能 · 贴边盲选'
                  : card.mode === 'either'
                    ? '约会二选一 · 贴边盲选'
                    : '假设瞬选 · 贴边盲选'}
              </span>
              {card.isCustom && <span className="px-2 py-0.5 rounded-full bg-[var(--accent-glow-soft)]">专属自制</span>}
            </div>
            <h3 className="font-editorial text-2xl md:text-3xl font-bold leading-snug max-w-4xl">
              {card.prompt}
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              按下瞬间仅微亮提示，抬手立刻覆上火漆防偷看
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-0 items-stretch">
            {renderPlayerPad('p1', false)}
            {renderPlayerPad('p2', false)}
          </div>

          {countdown !== null && (
            <div className="tactile-card py-4 text-center text-2xl font-bold text-[var(--accent-glow)]">
              火漆开启中… {countdown}
            </div>
          )}

          {revealed && (
            <div className="tactile-card p-5 flex flex-col md:flex-row items-center justify-between gap-4 animate-fade-slide">
              <div className="space-y-1">
                <div className="text-base font-bold" style={{ color: matched ? 'var(--accent-success)' : 'var(--accent-glow)' }}>
                  {matched ? `✦ 心有灵犀！两人都选了「${p1Pick}」` : `☀ 30 秒小辩护（${players[0].name}：${p1Pick} / ${players[1].name}：${p2Pick}）`}
                </div>
                <p className="text-sm text-[var(--ink-muted)]">
                  {matched ? card.resonanceNote : card.defensePrompt}
                </p>
              </div>
              <button
                type="button"
                className="tactile-btn tactile-btn-primary px-8 shrink-0 text-sm md:text-base"
                onClick={() => {
                  soundEngine.play('paperFlip')
                  onComplete({
                    matched,
                    summary: matched
                      ? `在「${card.prompt.slice(0, 18)}…」达成心有灵犀（${p1Pick}）`
                      : `在「${card.prompt.slice(0, 18)}…」聊了一段有趣的反差`,
                  })
                }}
              >
                {actionLabel} →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
