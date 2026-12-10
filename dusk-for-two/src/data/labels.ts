import type { InsightDimension, SealColorId, SensitiveTag, StickerType, TemperatureTier } from '../types'

export const TIER_META: Record<
  TemperatureTier,
  { label: string; short: string; temp: string; tagline: string; badgeBg: string; badgeText: string }
> = {
  breeze: {
    label: '22°C 微风 · 暧昧破冰',
    short: '22°C 微风',
    temp: '22°C',
    tagline: '轻快试探、笑出声、拉近第一步距离',
    badgeBg: 'var(--p2-soft)',
    badgeText: 'var(--p2-ink)',
  },
  lamp: {
    label: '36°C 暖灯 · 热恋升温',
    short: '36°C 暖灯',
    temp: '36°C',
    tagline: '习惯对齐、甜感心意、解锁浪漫小约定',
    badgeBg: 'var(--accent-glow-soft)',
    badgeText: 'var(--ink-primary)',
  },
  candle: {
    label: '42°C 烛火 · 深度交心',
    short: '42°C 烛火',
    temp: '42°C',
    tagline: '脆弱倾听、边界共识、共同想象未来',
    badgeBg: 'var(--p1-soft)',
    badgeText: 'var(--p1-ink)',
  },
}

export const SENSITIVE_TAG_META: Record<SensitiveTag, { label: string; hint: string }> = {
  ex: { label: '前任经历', hint: '跳过一切过去感情话题' },
  family: { label: '原生家庭与催婚', hint: '跳过父母期望与长辈相关' },
  finance: { label: '财务消费观', hint: '跳过花钱与储蓄相关话题' },
  regret: { label: '过往遗憾', hint: '跳过挫败或愧疚回忆' },
  physical: { label: '肢体亲密', hint: '仅保留纯精神沟通与对视' },
}

export const SEAL_COLOR_META: Record<SealColorId, { label: string; hex: string }> = {
  rose: { label: '落日玫瑰', hex: '#E07A8B' },
  seasalt: { label: '晚风海盐', hex: '#6B9AC4' },
  amber: { label: '暖光琥珀', hex: '#D99B52' },
  plum: { label: '微醺梅子', hex: '#9E7BB5' },
  sage: { label: '鼠尾草绿', hex: '#6BA389' },
}

export const STICKER_META: Record<StickerType, { label: string; icon: string }> = {
  understood: { label: '狠狠懂了', icon: '✦' },
  surprised: { label: '原来你是这样', icon: '☀' },
  flutter: { label: '有点心动', icon: '♡' },
  noted: { label: '记在小本本上', icon: '✎' },
}

export const DIMENSION_META: Record<InsightDimension, { label: string; desc: string }> = {
  rhythm: { label: '生活节奏', desc: '作息、旅行、吃喝与独处习惯' },
  romance: { label: '浪漫偏好', desc: '心动瞬间、仪式感与爱的表达' },
  communication: { label: '沟通方式', desc: '情绪安抚、争执修复与边界感' },
  future: { label: '未来想象', desc: '小窝画面、长远约定与安全感' },
}

export function formatDateZh(ts: number): string {
  const d = new Date(ts)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}.${m}.${day}`
}
