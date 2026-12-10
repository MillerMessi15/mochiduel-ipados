import { useEffect, useRef, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { triggerNativeHaptic } from '../native/nativeBridge'

interface DualWaxSealStartProps {
  p1Name: string
  p2Name: string
  onComplete: () => void
}

export function DualWaxSealStart({ p1Name, p2Name, onComplete }: DualWaxSealStartProps) {
  const [p1Down, setP1Down] = useState(false)
  const [p2Down, setP2Down] = useState(false)
  const [progress, setProgress] = useState(0)
  const p1PointerRef = useRef<number | null>(null)
  const p2PointerRef = useRef<number | null>(null)
  const completedRef = useRef(false)

  useEffect(() => {
    if (!p1Down || !p2Down) {
      setProgress(0)
      return
    }
    const start = performance.now()
    const duration = 850
    let raf = 0
    const step = (now: number) => {
      const ratio = Math.min(1, (now - start) / duration)
      setProgress(ratio)
      if (ratio >= 1 && !completedRef.current) {
        completedRef.current = true
        soundEngine.play('waxStamp')
        void triggerNativeHaptic('waxStamp')
        onComplete()
        return
      }
      if (ratio < 1) {
        raf = requestAnimationFrame(step)
      }
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [p1Down, p2Down, onComplete])

  const renderRing = (active: boolean) => {
    const r = 46
    const circ = 2 * Math.PI * r
    const offset = circ * (1 - (p1Down && p2Down ? progress : active ? 0.12 : 0))
    return (
      <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 104 104">
        <circle cx="52" cy="52" r={r} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="4" />
        <circle
          cx="52"
          cy="52"
          r={r}
          fill="none"
          stroke="#FFFDF8"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      </svg>
    )
  }

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="flex items-center justify-center gap-8 md:gap-14 w-full">
        <button
          type="button"
          className={`wax-seal-btn w-28 h-28 md:w-32 md:h-32 flex flex-col items-center justify-center touch-none ${
            p1Down ? 'scale-95' : 'animate-gentle-pulse'
          }`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            p1PointerRef.current = e.pointerId
            setP1Down(true)
            soundEngine.play('tap')
          }}
          onPointerUp={(e) => {
            if (p1PointerRef.current === e.pointerId) {
              p1PointerRef.current = null
              setP1Down(false)
            }
          }}
          onPointerCancel={() => {
            p1PointerRef.current = null
            setP1Down(false)
          }}
        >
          {renderRing(p1Down)}
          <span className="text-xs font-semibold opacity-80">{p1Name}</span>
          <span className="font-editorial text-lg font-bold mt-0.5">
            {p1Down ? '已按住' : '按住印章'}
          </span>
        </button>

        <div className="flex flex-col items-center text-center max-w-[160px]">
          <span className="text-2xl">✦</span>
          <span className="text-xs md:text-sm font-medium text-[var(--ink-muted)] mt-1">
            {p1Down && p2Down
              ? '正在盖下今夜火漆…'
              : '两人同时按住左右印章 1 秒开启'}
          </span>
        </div>

        <button
          type="button"
          className={`wax-seal-btn w-28 h-28 md:w-32 md:h-32 flex flex-col items-center justify-center touch-none ${
            p2Down ? 'scale-95' : 'animate-gentle-pulse'
          }`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            p2PointerRef.current = e.pointerId
            setP2Down(true)
            soundEngine.play('tap')
          }}
          onPointerUp={(e) => {
            if (p2PointerRef.current === e.pointerId) {
              p2PointerRef.current = null
              setP2Down(false)
            }
          }}
          onPointerCancel={() => {
            p2PointerRef.current = null
            setP2Down(false)
          }}
        >
          {renderRing(p2Down)}
          <span className="text-xs font-semibold opacity-80">{p2Name}</span>
          <span className="font-editorial text-lg font-bold mt-0.5">
            {p2Down ? '已按住' : '按住印章'}
          </span>
        </button>
      </div>

      <button
        type="button"
        className="text-xs text-[var(--ink-muted)] underline underline-offset-4 py-1 px-3"
        onClick={() => {
          soundEngine.play('waxStamp')
          onComplete()
        }}
      >
        单指轻点代为开启 →
      </button>
    </div>
  )
}
