import { useState, type ReactNode } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { TIER_META } from '../data/labels'
import type { AmbientMode, PostureMode, TemperatureTier, ThemeMode } from '../types'

interface StageShellProps {
  title: string
  subtitle?: string
  tier: TemperatureTier
  posture: PostureMode
  theme: ThemeMode
  soundEnabled: boolean
  ambientMode: AmbientMode
  progressText?: string
  canSkip?: boolean
  onBack: () => void
  onTogglePosture: () => void
  onToggleTheme: () => void
  onToggleSound: () => void
  onSelectAmbient: (mode: AmbientMode) => void
  onGentleSkip?: () => void
  children: ReactNode
}

export function StageShell({
  title,
  subtitle,
  tier,
  posture,
  theme,
  soundEnabled,
  ambientMode,
  progressText,
  canSkip = false,
  onBack,
  onTogglePosture,
  onToggleTheme,
  onToggleSound,
  onSelectAmbient,
  onGentleSkip,
  children,
}: StageShellProps) {
  const [confirmExit, setConfirmExit] = useState(false)
  const [showAudioMenu, setShowAudioMenu] = useState(false)
  const tierInfo = TIER_META[tier]

  return (
    <div className="stage-lock flex flex-col w-full h-full px-5 py-3 md:px-8 md:py-4 relative z-10">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-3 shrink-0 min-h-[56px]">
        <div className="flex items-center gap-3 min-w-0">
          {!confirmExit ? (
            <button
              type="button"
              className="tactile-btn px-4 flex items-center gap-1.5 text-sm"
              onClick={() => {
                soundEngine.play('tap')
                setConfirmExit(true)
              }}
            >
              <span>←</span>
              <span>收起</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-2xl px-3 py-1.5 shadow-sm">
              <span className="text-xs text-[var(--ink-muted)]">确定返回？</span>
              <button
                type="button"
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--p1-soft)] text-[var(--p1-ink)]"
                onClick={() => {
                  soundEngine.play('tap')
                  onBack()
                }}
              >
                确认退出
              </button>
              <button
                type="button"
                className="px-2.5 py-1.5 rounded-xl text-xs text-[var(--ink-muted)]"
                onClick={() => setConfirmExit(false)}
              >
                继续玩
              </button>
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-editorial text-lg md:text-xl font-bold truncate">{title}</h2>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0"
                style={{ backgroundColor: tierInfo.badgeBg, color: tierInfo.badgeText }}
              >
                {tierInfo.short}
              </span>
              {progressText && (
                <span className="text-xs text-[var(--ink-muted)] font-medium shrink-0">
                  {progressText}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-xs text-[var(--ink-muted)] truncate mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 relative">
          <button
            type="button"
            className="tactile-btn px-3.5 text-xs md:text-sm flex items-center gap-1.5"
            title="切换坐姿视角"
            onClick={() => {
              soundEngine.play('tap')
              onTogglePosture()
            }}
          >
            <span>{posture === 'side-by-side' ? '🪑 并排同向' : '🥂 面对面 180°'}</span>
          </button>

          <button
            type="button"
            className="tactile-btn px-3 text-xs md:text-sm"
            onClick={() => {
              soundEngine.play('tap')
              onToggleTheme()
            }}
          >
            {theme === 'afternoon' ? '☀️ 暖纸' : '🕯️ 烛火'}
          </button>

          <button
            type="button"
            className="tactile-btn px-3 text-xs md:text-sm"
            onClick={() => {
              soundEngine.play('tap')
              setShowAudioMenu((v) => !v)
            }}
          >
            {soundEnabled ? '🔊 声音' : '🔇 静音'}
          </button>

          {canSkip && onGentleSkip && (
            <button
              type="button"
              className="tactile-btn px-3.5 text-xs md:text-sm text-[var(--ink-muted)]"
              onClick={() => {
                soundEngine.play('paperFlip')
                onGentleSkip()
              }}
            >
              换一题 ↻
            </button>
          )}

          {showAudioMenu && (
            <div className="absolute right-0 top-14 z-50 w-56 tactile-card p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">交互音效</span>
                <button
                  type="button"
                  className="px-3 py-1 rounded-lg text-xs font-semibold bg-[var(--bg-surface)]"
                  onClick={() => {
                    onToggleSound()
                  }}
                >
                  {soundEnabled ? '已开启' : '已关闭'}
                </button>
              </div>
              <div className="border-t border-[var(--border-hairline)] pt-2">
                <div className="text-xs text-[var(--ink-muted)] mb-1.5">氛围白噪音</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {([
                    ['off', '关闭'],
                    ['rain', '细雨'],
                    ['fireplace', '暖炉'],
                  ] as const).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      className={`py-1.5 rounded-lg text-xs font-medium ${
                        ambientMode === mode
                          ? 'bg-[var(--accent-glow)] text-[#261b17]'
                          : 'bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                      }`}
                      onClick={() => {
                        soundEngine.play('tap')
                        onSelectAmbient(mode)
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Play Stage */}
      <main className="flex-1 min-h-0 flex flex-col justify-center mt-2">{children}</main>
    </div>
  )
}
