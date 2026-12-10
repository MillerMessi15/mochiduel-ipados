import { describe, expect, it } from 'vitest'
import { createIssuedVoucher, partitionVouchers, redeemVoucher } from '../voucherEngine'

describe('voucherEngine', () => {
  it('creates, redeems, and partitions vouchers cleanly', () => {
    const v1 = createIssuedVoucher({
      title: '深夜散步券',
      description: '去江边散步',
      accentNote: '有效期一年',
      tier: 'breeze',
      fromPlayer: '左席',
      toPlayer: '右席',
      now: 1000,
    })
    const v2 = createIssuedVoucher({
      title: '抱抱和好券',
      description: '十秒钟抱抱',
      accentNote: '高优先级',
      tier: 'lamp',
      fromPlayer: '右席',
      toPlayer: '左席',
      now: 2000,
    })

    const redeemedV1 = redeemVoucher(v1, '吹了很舒服的晚风', 3000)
    expect(redeemedV1.redeemedAt).toBe(3000)
    expect(redeemedV1.reflectionNote).toBe('吹了很舒服的晚风')

    const { active, redeemed } = partitionVouchers([redeemedV1, v2])
    expect(active.map((v) => v.id)).toEqual([v2.id])
    expect(redeemed.map((v) => v.id)).toEqual([v1.id])
  })
})
