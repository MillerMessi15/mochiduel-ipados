import { useEffect, useRef, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { pickSuggestedVouchers } from '../engine/sessionFlow'
import { createIssuedVoucher } from '../engine/voucherEngine'
import { triggerNativeHaptic } from '../native/nativeBridge'
import type {
  ChallengeCard,
  IssuedVoucher,
  PlayerIdentity,
  TemperatureTier,
  VoucherTemplate,
} from '../types'

interface ChallengeVoucherGameProps {
  challenge: ChallengeCard
  voucherTemplates: readonly VoucherTemplate[]
  tier: TemperatureTier
  players: [PlayerIdentity, PlayerIdentity]
  onlyChallenge?: boolean
  onSaveVoucher: (voucher: IssuedVoucher) => Promise<void>
  onComplete: (result: { voucher?: IssuedVoucher; summary: string }) => void
}

export function ChallengeVoucherGame({
  challenge,
  voucherTemplates,
  tier,
  players,
  onlyChallenge = false,
  onSaveVoucher,
  onComplete,
}: ChallengeVoucherGameProps) {
  const [stage, setStage] = useState<'challenge' | 'voucher'>('challenge')
  const [timerSec, setTimerSec] = useState<number>(challenge.durationSec ?? 0)
  const [timerActive, setTimerActive] = useState(false)

  const suggestions = pickSuggestedVouchers(voucherTemplates, tier)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(suggestions[0]?.id ?? 'custom')
  const [customTitle, setCustomTitle] = useState('')
  const [customDesc, setCustomDesc] = useState('')
  const [fromIndex, setFromIndex] = useState<0 | 1>(0)

  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const sigDrawingRef = useRef(false)
  const [hasSigned, setHasSigned] = useState(false)

  useEffect(() => {
    setStage('challenge')
    setTimerSec(challenge.durationSec ?? 0)
    setTimerActive(false)
    setHasSigned(false)
  }, [challenge.id, challenge.durationSec])

  useEffect(() => {
    if (!timerActive || timerSec <= 0) return
    const id = setInterval(() => {
      setTimerSec((s) => {
        if (s <= 1) {
          setTimerActive(false)
          soundEngine.play('softChime')
          void triggerNativeHaptic('reveal')
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [timerActive, timerSec])

  function clearSignature() {
    const c = sigCanvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, c.width, c.height)
    setHasSigned(false)
  }

  async function issueSelectedVoucher() {
    const picked = suggestions.find((s) => s.id === selectedTemplateId)
    const title = selectedTemplateId === 'custom' ? customTitle : picked?.title ?? '专属约会兑换券'
    const description =
      selectedTemplateId === 'custom'
        ? customDesc || '由签发方郑重承诺，随时在双方舒适的时候撕票兑现。'
        : picked?.description ?? ''
    const accentNote =
      selectedTemplateId === 'custom' ? '手写签发 · 独家约定' : picked?.accentNote ?? '盖章生效'

    const sigUrl = hasSigned ? sigCanvasRef.current?.toDataURL('image/png') : undefined
    const voucher = createIssuedVoucher({
      title,
      description,
      accentNote,
      tier,
      fromPlayer: players[fromIndex].name,
      toPlayer: players[fromIndex === 0 ? 1 : 0].name,
      signatureDataUrl: sigUrl,
    })

    soundEngine.play('waxStamp')
    void triggerNativeHaptic('waxStamp')
    await onSaveVoucher(voucher)
    onComplete({
      voucher,
      summary: `完成了「${challenge.title}」并签发兑换券《${voucher.title}》`,
    })
  }

  if (stage === 'challenge') {
    return (
      <div className="w-full h-full flex items-center justify-center p-2">
        <div className="tactile-card max-w-2xl w-full p-7 md:p-10 flex flex-col items-center text-center gap-5">
          <span className="px-3.5 py-1 rounded-full text-xs font-semibold bg-[var(--p1-soft)] text-[var(--p1-ink)]">
            心动微挑战 · 现实拉近一厘米
          </span>

          <h3 className="font-editorial text-2xl md:text-3xl font-bold">{challenge.title}</h3>
          <p className="text-base md:text-lg leading-relaxed text-[var(--ink-primary)] max-w-xl">
            {challenge.instruction}
          </p>

          {challenge.durationSec && (
            <div className="flex items-center gap-4 py-2">
              <div className="w-20 h-20 rounded-full border-4 border-[var(--accent-glow)] flex items-center justify-center font-editorial text-2xl font-bold">
                {timerSec}s
              </div>
              <button
                type="button"
                className="tactile-btn px-5 text-sm"
                onClick={() => {
                  soundEngine.play('tap')
                  if (timerSec === 0) setTimerSec(challenge.durationSec ?? 10)
                  setTimerActive((v) => !v)
                }}
              >
                {timerActive ? '暂停倒数' : timerSec === 0 ? '再数一次' : '开始倒计时'}
              </button>
            </div>
          )}

          <p className="text-xs text-[var(--ink-muted)] italic">✦ {challenge.gentleTip}</p>

          <button
            type="button"
            className="tactile-btn tactile-btn-primary px-8 text-base mt-2"
            onClick={() => {
              soundEngine.play('spark')
              if (onlyChallenge) {
                onComplete({ summary: `完成了心动微挑战「${challenge.title}」` })
              } else {
                setStage('voucher')
              }
            }}
          >
            {onlyChallenge ? '完成这个心动瞬间 ✦' : '完成挑战，去签发约会兑换券 →'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full h-full max-w-5xl mx-auto flex flex-col justify-center gap-4 py-2 overflow-y-auto scroll-panel">
      <div className="tactile-card p-6 md:p-7 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-[var(--accent-glow)]">
              第四幕尾声 · 把今晚的心动变成下一次约会
            </span>
            <h3 className="font-editorial text-2xl font-bold mt-0.5">挑选并签发一张「约会兑换券」</h3>
          </div>

          <button
            type="button"
            className="tactile-btn px-4 min-h-[42px] text-xs"
            onClick={() => {
              soundEngine.play('tap')
              setFromIndex((i) => (i === 0 ? 1 : 0))
            }}
          >
            签发方向：{players[fromIndex].name} ➔ {players[fromIndex === 0 ? 1 : 0].name}（点击互换）
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {suggestions.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className={`p-4 rounded-2xl border-2 text-left transition-all ${
                selectedTemplateId === tpl.id
                  ? 'border-[var(--accent-glow)] bg-[var(--accent-glow-soft)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
              }`}
              onClick={() => {
                soundEngine.play('tap')
                setSelectedTemplateId(tpl.id)
              }}
            >
              <div className="font-editorial text-lg font-bold">{tpl.title}</div>
              <p className="text-xs text-[var(--ink-muted)] mt-1 leading-relaxed">{tpl.description}</p>
            </button>
          ))}

          <button
            type="button"
            className={`p-4 rounded-2xl border-2 text-left transition-all ${
              selectedTemplateId === 'custom'
                ? 'border-[var(--accent-glow)] bg-[var(--accent-glow-soft)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
            }`}
            onClick={() => {
              soundEngine.play('tap')
              setSelectedTemplateId('custom')
            }}
          >
            <div className="font-editorial text-lg font-bold">✎ 自己手写一张独家约定</div>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              写下一件你们刚才聊到最想马上去做的真实小事。
            </p>
          </button>
        </div>

        {selectedTemplateId === 'custom' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 animate-fade-slide">
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="券名（如：周六带你去吃那家小店券）"
              className="px-4 py-3 rounded-xl text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
            />
            <input
              type="text"
              value={customDesc}
              onChange={(e) => setCustomDesc(e.target.value)}
              placeholder="补充一点小条件或承诺（可选）"
              className="px-4 py-3 rounded-xl text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
            />
          </div>
        )}

        {/* Signature Mini Pad */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 pt-2 border-t border-[var(--border-hairline)]">
          <div className="flex items-center gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[var(--ink-muted)]">
                签发人简笔花押（手指或 Pencil 轻签）：
              </span>
              <div className="w-60 h-20 rounded-xl bg-[#FFFDF8] border border-[var(--border-hairline)] overflow-hidden relative">
                <canvas
                  ref={sigCanvasRef}
                  width={360}
                  height={120}
                  className="w-full h-full touch-none cursor-crosshair"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId)
                    sigDrawingRef.current = true
                    setHasSigned(true)
                    const rect = e.currentTarget.getBoundingClientRect()
                    const ctx = e.currentTarget.getContext('2d')
                    if (!ctx) return
                    ctx.strokeStyle = '#3B2F36'
                    ctx.lineWidth = 3.5
                    ctx.lineCap = 'round'
                    ctx.beginPath()
                    ctx.moveTo(
                      ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
                      ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
                    )
                  }}
                  onPointerMove={(e) => {
                    if (!sigDrawingRef.current) return
                    const rect = e.currentTarget.getBoundingClientRect()
                    const ctx = e.currentTarget.getContext('2d')
                    if (!ctx) return
                    ctx.lineTo(
                      ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
                      ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
                    )
                    ctx.stroke()
                  }}
                  onPointerUp={() => {
                    sigDrawingRef.current = false
                  }}
                />
                {!hasSigned && (
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-[#A897A3]">
                    在此签下名字或画个小爱心
                  </span>
                )}
              </div>
            </div>
            {hasSigned && (
              <button type="button" className="text-xs text-[var(--ink-muted)] underline" onClick={clearSignature}>
                重写
              </button>
            )}
          </div>

          <button
            type="button"
            className="tactile-btn tactile-btn-primary px-8 text-base shrink-0"
            onClick={() => {
              void issueSelectedVoucher()
            }}
          >
            盖下火漆并存入票夹 ✦
          </button>
        </div>
      </div>
    </div>
  )
}
