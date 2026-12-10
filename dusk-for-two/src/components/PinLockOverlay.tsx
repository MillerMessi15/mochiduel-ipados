import { useState } from 'react'
import { soundEngine } from '../audio/soundEngine'

interface PinLockOverlayProps {
  expectedPin: string
  onUnlock: () => void
  onCancel?: () => void
}

export function PinLockOverlay({ expectedPin, onUnlock, onCancel }: PinLockOverlayProps) {
  const [digits, setDigits] = useState('')
  const [error, setError] = useState(false)

  function pushDigit(d: string) {
    soundEngine.play('tap')
    if (digits.length >= 4) return
    const next = digits + d
    setDigits(next)
    setError(false)
    if (next.length === 4) {
      if (next === expectedPin) {
        soundEngine.play('reveal')
        onUnlock()
      } else {
        setError(true)
        setTimeout(() => setDigits(''), 320)
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/65 backdrop-blur-md">
      <div className="tactile-card w-full max-w-sm p-7 flex flex-col items-center gap-5">
        <div className="text-center">
          <div className="text-2xl">🔐</div>
          <h3 className="font-editorial text-xl font-bold mt-1">打开双人私密匣</h3>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            {error ? '密码不对哦，再试一次' : '输入 4 位数字密码进入回忆手账'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full border-2 transition-all ${
                digits.length > idx
                  ? 'bg-[var(--accent-glow)] border-[var(--accent-glow)] scale-110'
                  : error
                    ? 'border-[var(--p1-accent)]'
                    : 'border-[var(--border-hairline)]'
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3 w-full">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              className="tactile-btn text-lg font-bold"
              onClick={() => pushDigit(n)}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            className="tactile-btn text-xs text-[var(--ink-muted)]"
            onClick={() => {
              soundEngine.play('tap')
              if (onCancel) onCancel()
              else setDigits('')
            }}
          >
            {onCancel ? '返回' : '清空'}
          </button>
          <button type="button" className="tactile-btn text-lg font-bold" onClick={() => pushDigit('0')}>
            0
          </button>
          <button
            type="button"
            className="tactile-btn text-sm"
            onClick={() => {
              soundEngine.play('tap')
              setDigits((s) => s.slice(0, -1))
            }}
          >
            ⌫
          </button>
        </div>
      </div>
    </div>
  )
}
