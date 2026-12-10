import { useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { DIMENSION_META, TIER_META } from '../data/labels'
import type { CustomCard, GameKind, InsightDimension, TemperatureTier } from '../types'

interface CustomCardModalProps {
  onSave: (card: CustomCard) => void
  onClose: () => void
}

export function CustomCardModal({ onSave, onClose }: CustomCardModalProps) {
  const [kind, setKind] = useState<GameKind | 'voucher'>('telepathy')
  const [tier, setTier] = useState<TemperatureTier>('lamp')
  const [dimension, setDimension] = useState<InsightDimension>('romance')
  const [mainText, setMainText] = useState('')
  const [subText, setSubText] = useState('')
  const [extraA, setExtraA] = useState('')
  const [extraB, setExtraB] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!mainText.trim()) return
    const now = Date.now()
    const id = `custom_${kind}_${now}`

    let payload: CustomCard['payload']
    if (kind === 'telepathy') {
      payload = {
        tier,
        dimension,
        mode: extraA.trim() && extraB.trim() ? 'either' : 'who',
        prompt: mainText.trim(),
        options: extraA.trim() && extraB.trim() ? [extraA.trim(), extraB.trim()] : undefined,
        defensePrompt: subText.trim() || '说说你选这个答案时的小心思！',
        resonanceNote: '这道专属于你们自己的问题，本身就是小浪漫。',
      }
    } else if (kind === 'spectrum') {
      payload = {
        tier,
        dimension,
        kind: '1d',
        prompt: mainText.trim(),
        leftLabel: extraA.trim() || '偏左这一端',
        rightLabel: extraB.trim() || '偏右这一端',
        followUp: subText.trim() || '揭晓后聊聊为什么落在这个位置！',
      }
    } else if (kind === 'drawing') {
      payload = {
        tier,
        dimension,
        mode: 'shared',
        title: mainText.trim(),
        hint: subText.trim() || '按你们喜欢的方式一起画下来吧！',
        durationSec: 90,
      }
    } else if (kind === 'scenario') {
      payload = {
        tier,
        dimension,
        title: mainText.trim(),
        scene: subText.trim() || mainText.trim(),
        stances: [
          extraA.trim() || '会有点感动想贴近',
          extraB.trim() || '笑着调侃过去但心里开心',
          '直接说出此刻真实的想法',
        ],
        followUp: '聊聊各自对这一题的第一直觉！',
      }
    } else if (kind === 'challenge') {
      payload = {
        tier,
        dimension,
        title: mainText.trim(),
        instruction: subText.trim() || mainText.trim(),
        gentleTip: '这是你们自己定下的独家心动动作。',
      }
    } else {
      payload = {
        tier,
        title: mainText.trim(),
        description: subText.trim() || '由其中一方签发，随时可以撕票兑现的小约定。',
        accentNote: extraA.trim() || '专属自定义约会券',
      }
    }

    soundEngine.play('waxStamp')
    onSave({
      id,
      createdAt: now,
      kind,
      tier,
      dimension,
      payload,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/55 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="tactile-card w-full max-w-xl p-6 flex flex-col gap-4 max-h-[90dvh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-editorial text-xl font-bold">写入你们的专属题卡 / 兑换券</h3>
          <button type="button" className="text-sm text-[var(--ink-muted)]" onClick={onClose}>
            取消
          </button>
        </div>

        <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
          {(
            [
              ['telepathy', '心有灵犀'],
              ['spectrum', '默契频谱'],
              ['drawing', '共绘命题'],
              ['scenario', '情境盲盒'],
              ['challenge', '微挑战'],
              ['voucher', '兑换券'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`py-2 px-2 rounded-xl text-xs font-semibold border ${
                kind === k
                  ? 'bg-[var(--accent-glow)] text-[#261b17] border-[var(--accent-glow)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
              }`}
              onClick={() => setKind(k)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-[var(--ink-muted)] block mb-1">温度档位</label>
            <div className="flex gap-1.5">
              {(['breeze', 'lamp', 'candle'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold border ${
                    tier === t
                      ? 'bg-[var(--accent-glow-soft)] border-[var(--accent-glow)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                  }`}
                  onClick={() => setTier(t)}
                >
                  {TIER_META[t].temp}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-[var(--ink-muted)] block mb-1">了解维度</label>
            <select
              value={dimension}
              onChange={(e) => setDimension(e.target.value as InsightDimension)}
              className="w-full py-2 px-3 rounded-xl text-xs bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
            >
              {Object.entries(DIMENSION_META).map(([d, meta]) => (
                <option key={d} value={d}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs text-[var(--ink-muted)] block mb-1">
            {kind === 'voucher' ? '兑换券标题' : '题目 / 标题'}
          </label>
          <input
            type="text"
            required
            value={mainText}
            onChange={(e) => setMainText(e.target.value)}
            placeholder={
              kind === 'voucher'
                ? '例如：陪我通宵拼完那盒积木券'
                : '写下只有你们俩懂的问题、梗或画面…'
            }
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
          />
        </div>

        <div>
          <label className="text-xs text-[var(--ink-muted)] block mb-1">
            {kind === 'telepathy'
              ? '追问提示（可选）'
              : kind === 'voucher'
                ? '兑现细则描述'
                : '补充情境 / 提示语（可选）'}
          </label>
          <textarea
            rows={2}
            value={subText}
            onChange={(e) => setSubText(e.target.value)}
            placeholder="补充一点细节，让对方抽到时忍不住笑出来…"
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
          />
        </div>

        {(kind === 'telepathy' || kind === 'spectrum' || kind === 'scenario' || kind === 'voucher') && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={extraA}
              onChange={(e) => setExtraA(e.target.value)}
              placeholder={
                kind === 'spectrum'
                  ? '左端刻度（如：完全冷静）'
                  : kind === 'voucher'
                    ? '票面副标（如：永久有效）'
                    : '选项 A（留空则默认谁更可能）'
              }
              className="px-3.5 py-2 rounded-xl text-xs bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
            />
            {kind !== 'voucher' && (
              <input
                type="text"
                value={extraB}
                onChange={(e) => setExtraB(e.target.value)}
                placeholder={kind === 'spectrum' ? '右端刻度（如：超级粘人）' : '选项 B（可选）'}
                className="px-3.5 py-2 rounded-xl text-xs bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
              />
            )}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button type="submit" className="tactile-btn tactile-btn-primary px-6 text-sm">
            封存进我们的匣子
          </button>
        </div>
      </form>
    </div>
  )
}
