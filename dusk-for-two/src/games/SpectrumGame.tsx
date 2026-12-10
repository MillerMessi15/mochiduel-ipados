import { useEffect, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { clampCoord, evaluate1DSpectrum, evaluate2DSpectrum } from '../engine/spectrumMath'
import { triggerNativeHaptic } from '../native/nativeBridge'
import type { PlayerIdentity, PostureMode, SpectrumPrompt } from '../types'

interface SpectrumGameProps {
  prompt: SpectrumPrompt
  players: [PlayerIdentity, PlayerIdentity]
  posture: PostureMode
  setterIndex: 0 | 1
  actionLabel?: string
  onComplete: (result: { proximity: number; summary: string }) => void
}

type Phase = 'setter' | 'handoff' | 'guesser' | 'revealed'

export function SpectrumGame({
  prompt,
  players,
  posture,
  setterIndex,
  actionLabel = '下一题',
  onComplete,
}: SpectrumGameProps) {
  const setter = players[setterIndex]
  const guesser = players[setterIndex === 0 ? 1 : 0]

  const [phase, setPhase] = useState<Phase>('setter')
  const [target1D, setTarget1D] = useState(50)
  const [guess1D, setGuess1D] = useState(50)
  const [target2D, setTarget2D] = useState({ x: 50, y: 50 })
  const [guess2D, setGuess2D] = useState({ x: 50, y: 50 })

  useEffect(() => {
    setPhase('setter')
    setTarget1D(50)
    setGuess1D(50)
    setTarget2D({ x: 50, y: 50 })
    setGuess2D({ x: 50, y: 50 })
  }, [prompt.id, setterIndex])

  const evaluation =
    prompt.kind === '1d'
      ? evaluate1DSpectrum(target1D, guess1D)
      : evaluate2DSpectrum(target2D, guess2D)

  // In face-to-face mode, if player index 1 (top side) is currently acting, rotate board 180 deg for ergonomic touch
  const activePlayerIndex = phase === 'setter' ? setterIndex : phase === 'guesser' ? (setterIndex === 0 ? 1 : 0) : null
  const shouldRotatePanel = posture === 'face-to-face' && activePlayerIndex === 1

  function handle2DPointer(
    e: React.PointerEvent<HTMLDivElement>,
    isSetter: boolean,
  ) {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = clampCoord(((e.clientX - rect.left) / rect.width) * 100)
    const ny = clampCoord(((rect.bottom - e.clientY) / rect.height) * 100)
    if (isSetter) setTarget2D({ x: nx, y: ny })
    else setGuess2D({ x: nx, y: ny })
  }

  return (
    <div className="w-full h-full max-w-5xl mx-auto flex flex-col justify-center gap-4 py-2">
      <div
        className={`tactile-card p-6 md:p-8 flex flex-col gap-5 transition-transform duration-300 ${
          shouldRotatePanel ? 'rotate-180-player' : ''
        }`}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[var(--accent-glow-soft)] text-[var(--ink-primary)]">
            {prompt.kind === '1d' ? '一维默契频谱' : '二维灵魂星图'}
          </span>
          <span className="text-xs text-[var(--ink-muted)]">
            {phase === 'setter' && `请 ${setter.name} 悄悄定下自己的真实坐标`}
            {phase === 'handoff' && `已火漆封存，请交给 ${guesser.name} 来猜`}
            {phase === 'guesser' && `${guesser.name}，猜猜 ${setter.name} 的心落在哪里？`}
            {phase === 'revealed' && `揭晓！共鸣度 ${evaluation.proximity}%`}
          </span>
        </div>

        <h3 className="font-editorial text-2xl md:text-3xl font-bold leading-snug text-center">
          {prompt.prompt}
        </h3>

        {phase === 'handoff' ? (
          <div className="py-10 flex flex-col items-center justify-center gap-4 text-center animate-fade-slide">
            <div className="w-20 h-20 wax-seal-btn flex items-center justify-center text-2xl font-bold">
              封
            </div>
            <div className="space-y-1">
              <div className="font-editorial text-xl font-bold">
                {setter.name} 的坐标已隐去
              </div>
              <p className="text-sm text-[var(--ink-muted)]">
                请将屏幕转向 {guesser.name}，由 TA 来猜你落在哪里
              </p>
            </div>
            <button
              type="button"
              className="tactile-btn tactile-btn-primary px-8 text-base"
              onClick={() => {
                soundEngine.play('paperFlip')
                setPhase('guesser')
              }}
            >
              我准备好了，开始猜 →
            </button>
          </div>
        ) : prompt.kind === '1d' ? (
          /* 1D Spectrum Slider */
          <div className="py-4 px-2 flex flex-col gap-5">
            <div className="relative pt-10 pb-6">
              {/* Track */}
              <div className="h-5 rounded-full bg-gradient-to-r from-[var(--p1-soft)] via-[var(--accent-glow-soft)] to-[var(--p2-soft)] border border-[var(--border-hairline)] relative">
                {phase === 'revealed' && (
                  <div
                    className="absolute top-0 bottom-0 rounded-full opacity-75"
                    style={{
                      left: `${Math.min(target1D, guess1D)}%`,
                      width: `${Math.max(2, Math.abs(target1D - guess1D))}%`,
                      background: 'linear-gradient(90deg, var(--p1-accent), var(--accent-glow), var(--p2-accent))',
                    }}
                  />
                )}

                {/* Setter marker */}
                {(phase === 'setter' || phase === 'revealed') && (
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full border-2 border-white shadow-md flex items-center justify-center text-xs font-bold pointer-events-none"
                    style={{
                      left: `${target1D}%`,
                      backgroundColor: 'var(--p1-accent)',
                      color: '#fff',
                    }}
                  >
                    真
                  </div>
                )}

                {/* Guesser marker */}
                {(phase === 'guesser' || phase === 'revealed') && (
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full border-2 border-white shadow-md flex items-center justify-center text-xs font-bold pointer-events-none"
                    style={{
                      left: `${guess1D}%`,
                      backgroundColor: 'var(--p2-accent)',
                      color: '#fff',
                    }}
                  >
                    猜
                  </div>
                )}
              </div>

              {phase !== 'revealed' && (
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={phase === 'setter' ? target1D : guess1D}
                  onChange={(e) => {
                    const val = Number(e.target.value)
                    if (phase === 'setter') setTarget1D(val)
                    else setGuess1D(val)
                  }}
                  className="absolute inset-x-0 top-6 h-14 w-full opacity-0 cursor-pointer touch-none"
                />
              )}
            </div>

            <div className="flex items-start justify-between gap-4 text-sm md:text-base font-medium">
              <div className="max-w-[42%] text-left px-3 py-2 rounded-xl bg-[var(--bg-surface)]">
                ◀ {prompt.leftLabel}
              </div>
              <div className="max-w-[42%] text-right px-3 py-2 rounded-xl bg-[var(--bg-surface)]">
                {prompt.rightLabel} ▶
              </div>
            </div>
          </div>
        ) : (
          /* 2D Coordinate Quadrant */
          <div className="flex flex-col items-center gap-3">
            <div className="text-xs font-semibold text-[var(--ink-muted)]">
              ▲ {prompt.topLabel ?? '高'}
            </div>
            <div className="flex items-center gap-3 w-full justify-center">
              <div className="w-24 text-right text-xs font-semibold text-[var(--ink-muted)]">
                ◀ {prompt.leftLabel}
              </div>

              <div
                className="relative w-full max-w-[380px] aspect-square rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-hairline)] touch-none cursor-crosshair overflow-hidden"
                onPointerDown={(e) => {
                  if (phase === 'revealed') return
                  e.currentTarget.setPointerCapture(e.pointerId)
                  handle2DPointer(e, phase === 'setter')
                }}
                onPointerMove={(e) => {
                  if (phase === 'revealed' || e.buttons === 0) return
                  handle2DPointer(e, phase === 'setter')
                }}
              >
                {/* Crosshair Grid */}
                <div className="absolute inset-y-0 left-1/2 w-px bg-[var(--border-hairline)]" />
                <div className="absolute inset-x-0 top-1/2 h-px bg-[var(--border-hairline)]" />

                {/* Ribbon on Reveal */}
                {phase === 'revealed' && (
                  <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100">
                    <line
                      x1={target2D.x}
                      y1={100 - target2D.y}
                      x2={guess2D.x}
                      y2={100 - guess2D.y}
                      stroke="var(--accent-glow)"
                      strokeWidth="2.2"
                      strokeDasharray="3 2"
                    />
                  </svg>
                )}

                {(phase === 'setter' || phase === 'revealed') && (
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-2 border-white shadow-md flex items-center justify-center text-xs font-bold pointer-events-none"
                    style={{
                      left: `${target2D.x}%`,
                      top: `${100 - target2D.y}%`,
                      backgroundColor: 'var(--p1-accent)',
                      color: '#fff',
                    }}
                  >
                    真
                  </div>
                )}

                {(phase === 'guesser' || phase === 'revealed') && (
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-2 border-white shadow-md flex items-center justify-center text-xs font-bold pointer-events-none"
                    style={{
                      left: `${guess2D.x}%`,
                      top: `${100 - guess2D.y}%`,
                      backgroundColor: 'var(--p2-accent)',
                      color: '#fff',
                    }}
                  >
                    猜
                  </div>
                )}
              </div>

              <div className="w-24 text-left text-xs font-semibold text-[var(--ink-muted)]">
                {prompt.rightLabel} ▶
              </div>
            </div>
            <div className="text-xs font-semibold text-[var(--ink-muted)]">
              ▼ {prompt.bottomLabel ?? '低'}
            </div>
          </div>
        )}

        {/* Footer Actions / Result */}
        {phase === 'setter' && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              className="tactile-btn tactile-btn-primary px-8 text-base"
              onClick={() => {
                soundEngine.play('waxStamp')
                void triggerNativeHaptic('waxStamp')
                setPhase('handoff')
              }}
            >
              火漆封存，别让 TA 偷看
            </button>
          </div>
        )}

        {phase === 'guesser' && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              className="tactile-btn tactile-btn-primary px-8 text-base"
              onClick={() => {
                soundEngine.play('reveal')
                void triggerNativeHaptic('reveal')
                setPhase('revealed')
              }}
            >
              落定猜测，立刻揭晓 ✦
            </button>
          </div>
        )}

        {phase === 'revealed' && (
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] flex flex-col md:flex-row items-center justify-between gap-4 animate-fade-slide">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-editorial text-lg font-bold text-[var(--accent-glow)]">
                  {evaluation.title}
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--surface-card)] font-semibold">
                  契合 {evaluation.proximity}%
                </span>
              </div>
              <p className="text-sm text-[var(--ink-muted)]">{evaluation.subtitle}</p>
              <p className="text-sm font-medium mt-1">💬 延伸聊一句：{prompt.followUp}</p>
            </div>
            <button
              type="button"
              className="tactile-btn tactile-btn-primary px-7 shrink-0 text-sm md:text-base"
              onClick={() => {
                soundEngine.play('paperFlip')
                onComplete({
                  proximity: evaluation.proximity,
                  summary: `在「${prompt.prompt.slice(0, 16)}…」达到 ${evaluation.proximity}% 同频（${evaluation.title}）`,
                })
              }}
            >
              {actionLabel} →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
