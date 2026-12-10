import type { IssuedVoucher, TemperatureTier } from '../types'

export interface CreateVoucherInput {
  title: string
  description: string
  accentNote: string
  tier: TemperatureTier
  fromPlayer: string
  toPlayer: string
  signatureDataUrl?: string
  now?: number
}

export function createIssuedVoucher(input: CreateVoucherInput): IssuedVoucher {
  const now = input.now ?? Date.now()
  return {
    id: `voucher_${now}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: now,
    title: input.title.trim() || '一次专属于我们的约会约定',
    description: input.description.trim() || '在双方都舒适的夜晚，认真兑现这一次约定。',
    accentNote: input.accentNote.trim() || '盖章生效，随时撕票兑现',
    tier: input.tier,
    fromPlayer: input.fromPlayer,
    toPlayer: input.toPlayer,
    signatureDataUrl: input.signatureDataUrl,
  }
}

export function redeemVoucher(
  voucher: IssuedVoucher,
  reflectionNote?: string,
  now = Date.now(),
): IssuedVoucher {
  if (voucher.redeemedAt) return voucher
  return {
    ...voucher,
    redeemedAt: now,
    reflectionNote: reflectionNote?.trim() || undefined,
  }
}

export function partitionVouchers(vouchers: readonly IssuedVoucher[]): {
  active: IssuedVoucher[]
  redeemed: IssuedVoucher[]
} {
  const active: IssuedVoucher[] = []
  const redeemed: IssuedVoucher[] = []
  for (const v of vouchers) {
    if (v.redeemedAt) redeemed.push(v)
    else active.push(v)
  }
  active.sort((a, b) => b.createdAt - a.createdAt)
  redeemed.sort((a, b) => (b.redeemedAt ?? b.createdAt) - (a.redeemedAt ?? a.createdAt))
  return { active, redeemed }
}
