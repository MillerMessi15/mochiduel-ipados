import { useRef, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { formatDateZh, TIER_META } from '../data/labels'
import { triggerNativeHaptic } from '../native/nativeBridge'
import type { IssuedVoucher } from '../types'

interface TearableVoucherProps {
  voucher: IssuedVoucher
  onRedeem?: (id: string, reflectionNote?: string) => void
  onDelete?: (id: string) => void
}

export function TearableVoucher({ voucher, onRedeem, onDelete }: TearableVoucherProps) {
  const [tearProgress, setTearProgress] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [reflection, setReflection] = useState(voucher.reflectionNote ?? '')
  const dragStartY = useRef<number | null>(null)
  const isRedeemed = Boolean(voucher.redeemedAt)
  const tierInfo = TIER_META[voucher.tier]

  const triggerTear = () => {
    soundEngine.play('ticketTear')
    void triggerNativeHaptic('ticketTear')
    setConfirming(true)
    setTearProgress(0)
  }

  return (
    <div className="tactile-card overflow-hidden flex flex-col md:flex-row relative">
      {/* Main Ticket Body */}
      <div className="flex-1 p-5 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span
              className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
              style={{ backgroundColor: tierInfo.badgeBg, color: tierInfo.badgeText }}
            >
              {tierInfo.short}
            </span>
            <span className="text-xs text-[var(--ink-muted)]">
              {formatDateZh(voucher.createdAt)} 签发
            </span>
          </div>

          <h3 className="font-editorial text-xl font-bold mt-2.5">{voucher.title}</h3>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed mt-1">
            {voucher.description}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
          <div className="text-xs text-[var(--ink-muted)]">
            <span className="font-semibold text-[var(--ink-primary)]">{voucher.fromPlayer}</span>
            <span className="mx-1.5">→</span>
            <span className="font-semibold text-[var(--ink-primary)]">{voucher.toPlayer}</span>
            <span className="ml-2 opacity-80">· {voucher.accentNote}</span>
          </div>
          {voucher.signatureDataUrl && (
            <img
              src={voucher.signatureDataUrl}
              alt="手写签名"
              className="h-9 w-24 object-contain bg-[#FFFDF8] rounded-md border border-[var(--border-hairline)] px-1"
            />
          )}
        </div>

        {isRedeemed && (
          <div className="mt-1 px-3 py-2 rounded-xl bg-[var(--bg-surface)] text-xs flex items-center justify-between gap-2">
            <span>
              ✦ 已于 {formatDateZh(voucher.redeemedAt!)} 撕票兑现
              {voucher.reflectionNote ? ` · 「${voucher.reflectionNote}」` : ''}
            </span>
          </div>
        )}
      </div>

      {/* Perforated Tearable Stub */}
      <div className="perforated-divider md:w-44 p-4 flex flex-col items-center justify-center gap-2 bg-[var(--bg-surface)]">
        {isRedeemed ? (
          <div className="flex flex-col items-center text-center gap-1.5">
            <span className="px-3 py-1 rounded-full text-xs font-bold border-2 border-[var(--accent-success)] text-[var(--accent-success)] rotate-[-6deg]">
              已兑现纪念
            </span>
            {onDelete && (
              <button
                type="button"
                className="text-xs text-[var(--ink-muted)] mt-2 underline"
                onClick={() => onDelete(voucher.id)}
              >
                移除记录
              </button>
            )}
          </div>
        ) : confirming && onRedeem ? (
          <div className="flex flex-col gap-2 w-full">
            <input
              type="text"
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="写一句兑现感想(可选)"
              className="w-full px-2.5 py-2 rounded-xl text-xs bg-[var(--surface-card)] border border-[var(--border-hairline)]"
            />
            <button
              type="button"
              className="tactile-btn tactile-btn-primary text-xs px-3 min-h-[40px]"
              onClick={() => {
                soundEngine.play('spark')
                onRedeem(voucher.id, reflection)
                setConfirming(false)
              }}
            >
              确认撕票兑现
            </button>
            <button
              type="button"
              className="text-xs text-[var(--ink-muted)]"
              onClick={() => setConfirming(false)}
            >
              先留着
            </button>
          </div>
        ) : onRedeem ? (
          <div
            className="w-full h-full min-h-[92px] flex flex-col items-center justify-center gap-2 touch-none cursor-grab select-none"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              dragStartY.current = e.clientY
            }}
            onPointerMove={(e) => {
              if (dragStartY.current === null) return
              const delta = Math.abs(e.clientY - dragStartY.current)
              const ratio = Math.min(1, delta / 56)
              setTearProgress(ratio)
              if (ratio >= 1) {
                dragStartY.current = null
                triggerTear()
              }
            }}
            onPointerUp={() => {
              dragStartY.current = null
              setTearProgress(0)
            }}
            onPointerCancel={() => {
              dragStartY.current = null
              setTearProgress(0)
            }}
          >
            <div className="w-full h-1.5 rounded-full bg-[var(--border-hairline)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-glow)] transition-all duration-75"
                style={{ width: `${Math.round(tearProgress * 100)}%` }}
              />
            </div>
            <span className="text-xs text-[var(--ink-muted)] text-center">
              ↕ 上下滑动虚线撕票
            </span>
            <button
              type="button"
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--surface-card)] border border-[var(--border-hairline)]"
              onClick={triggerTear}
            >
              点此兑现 ✂
            </button>
          </div>
        ) : (
          <span className="text-xs text-[var(--ink-muted)]">等待未来兑现</span>
        )}
      </div>
    </div>
  )
}
