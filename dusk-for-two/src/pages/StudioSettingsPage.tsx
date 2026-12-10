import { useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { CustomCardModal } from '../components/CustomCardModal'
import { SEAL_COLOR_META, SENSITIVE_TAG_META } from '../data/labels'
import type {
  AmbientMode,
  CoupleProfile,
  CustomCard,
  SealColorId,
  SensitiveTag,
  ThemeMode,
} from '../types'

interface StudioSettingsPageProps {
  profile: CoupleProfile
  customCards: readonly CustomCard[]
  onUpdateProfile: (patch: Partial<CoupleProfile>) => void
  onToggleBlockedTag: (tag: SensitiveTag) => void
  onAddCustomCard: (card: CustomCard) => Promise<void>
  onDeleteCustomCard: (id: string) => Promise<void>
  onResetAll: () => Promise<void>
}

export function StudioSettingsPage({
  profile,
  customCards,
  onUpdateProfile,
  onToggleBlockedTag,
  onAddCustomCard,
  onDeleteCustomCard,
  onResetAll,
}: StudioSettingsPageProps) {
  const [showCustomModal, setShowCustomModal] = useState(false)
  const [pinDraft, setPinDraft] = useState(profile.pinCode || '')
  const [confirmClear, setConfirmClear] = useState(false)

  function updatePlayer(index: 0 | 1, patch: { name?: string; sealColor?: SealColorId }) {
    const next: [CoupleProfile['players'][0], CoupleProfile['players'][1]] = [
      { ...profile.players[0] },
      { ...profile.players[1] },
    ]
    next[index] = { ...next[index], ...patch }
    onUpdateProfile({ players: next })
  }

  return (
    <div className="max-w-5xl mx-auto w-full px-5 md:px-10 py-6 flex flex-col gap-6 pb-28">
      <div>
        <h1 className="font-editorial text-3xl font-bold">我们的匣子 · 专属设置与题库工坊</h1>
        <p className="text-sm text-[var(--ink-muted)] mt-1">
          所有档案、自制题卡与回忆手账仅保存于这台 iPad 本地，零联网上传。
        </p>
      </div>

      {/* Player Names & Seals */}
      <section className="tactile-card p-6 space-y-4">
        <h2 className="font-editorial text-xl font-bold">双人称呼与火漆印色</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {([0, 1] as const).map((idx) => (
            <div key={idx} className="p-4 rounded-2xl bg-[var(--bg-surface)] space-y-3">
              <label className="text-xs text-[var(--ink-muted)] block">
                {idx === 0 ? '左侧席位昵称' : '右侧席位昵称'}
              </label>
              <input
                type="text"
                maxLength={12}
                value={profile.players[idx].name}
                onChange={(e) => updatePlayer(idx, { name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--surface-card)] border border-[var(--border-hairline)]"
              />
              <div className="flex items-center gap-2 pt-1">
                {(Object.keys(SEAL_COLOR_META) as SealColorId[]).map((cid) => (
                  <button
                    key={cid}
                    type="button"
                    title={SEAL_COLOR_META[cid].label}
                    onClick={() => updatePlayer(idx, { sealColor: cid })}
                    className={`w-7 h-7 rounded-full border-2 ${
                      profile.players[idx].sealColor === cid
                        ? 'border-[var(--ink-primary)] scale-110'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: SEAL_COLOR_META[cid].hex }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Visual Theme & Audio */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="tactile-card p-6 space-y-4">
          <h2 className="font-editorial text-xl font-bold">氛围视觉主题</h2>
          <div className="grid grid-cols-2 gap-3">
            {([
              ['afternoon', '☀️ 午后暖纸', '适合白天咖啡厅与午后日光'],
              ['candlelight', '🕯️ 微光烛火', '夜晚沙发/床边护眼柔光'],
            ] as [ThemeMode, string, string][]).map(([mode, title, desc]) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  soundEngine.play('tap')
                  onUpdateProfile({ theme: mode, themeAuto: false })
                }}
                className={`p-4 rounded-2xl border-2 text-left ${
                  profile.theme === mode
                    ? 'border-[var(--accent-glow)] bg-[var(--accent-glow-soft)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                }`}
              >
                <div className="font-bold text-sm">{title}</div>
                <div className="text-xs text-[var(--ink-muted)] mt-1">{desc}</div>
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--ink-muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={profile.themeAuto}
              onChange={(e) => onUpdateProfile({ themeAuto: e.target.checked })}
            />
            <span>19:00 后自动切入微光烛火护眼模式</span>
          </label>
        </div>

        <div className="tactile-card p-6 space-y-4">
          <h2 className="font-editorial text-xl font-bold">音效与氛围底噪</h2>
          <div className="flex items-center justify-between">
            <span className="text-sm">翻纸 / 火漆 / 撕票音效</span>
            <button
              type="button"
              className="tactile-btn px-4 min-h-[40px] text-xs"
              onClick={() => onUpdateProfile({ soundEnabled: !profile.soundEnabled })}
            >
              {profile.soundEnabled ? '已开启 🔊' : '已静音 🔇'}
            </button>
          </div>
          <div>
            <div className="text-xs text-[var(--ink-muted)] mb-2">夜晚陪伴白噪音（纯本地实时合成）</div>
            <div className="grid grid-cols-3 gap-2">
              {([
                ['off', '关闭'],
                ['rain', '🌧 夜晚细雨'],
                ['fireplace', '🔥 暖炉微火'],
              ] as [AmbientMode, string][]).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    soundEngine.play('tap')
                    onUpdateProfile({ ambientMode: mode })
                  }}
                  className={`py-2.5 rounded-xl text-xs font-semibold border ${
                    profile.ambientMode === mode
                      ? 'bg-[var(--accent-glow)] text-[#261b17] border-[var(--accent-glow)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Topic Exclusions */}
      <section className="tactile-card p-6 space-y-3">
        <h2 className="font-editorial text-xl font-bold">长期话题安全阀</h2>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(SENSITIVE_TAG_META) as SensitiveTag[]).map((tag) => {
            const blocked = profile.blockedTags.includes(tag)
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onToggleBlockedTag(tag)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                  blocked
                    ? 'bg-[var(--p1-soft)] border-[var(--p1-accent)] text-[var(--p1-ink)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                }`}
              >
                {blocked ? `✕ 已屏蔽 #${SENSITIVE_TAG_META[tag].label}` : `#${SENSITIVE_TAG_META[tag].label}`}
              </button>
            )
          })}
        </div>
      </section>

      {/* Custom Card Workshop */}
      <section className="tactile-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-bold">自定义题卡工坊（{customCards.length}）</h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              偷偷加几道只有你们俩懂的问题、画题或兑换券，下次抽题会优先出现。
            </p>
          </div>
          <button
            type="button"
            className="tactile-btn tactile-btn-primary px-5 min-h-[42px] text-xs"
            onClick={() => setShowCustomModal(true)}
          >
            + 写入新题卡
          </button>
        </div>

        {customCards.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {customCards.map((c) => {
              const title =
                'prompt' in c.payload
                  ? c.payload.prompt
                  : c.payload.title
              return (
                <div
                  key={c.id}
                  className="p-3.5 rounded-2xl bg-[var(--bg-surface)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-[var(--accent-glow)]">
                      {c.kind}
                    </span>
                    <div className="text-sm font-semibold truncate">{title}</div>
                  </div>
                  <button
                    type="button"
                    className="text-xs text-[var(--ink-muted)] underline shrink-0"
                    onClick={() => {
                      void onDeleteCustomCard(c.id)
                    }}
                  >
                    删除
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Privacy PIN & Data Reset */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="tactile-card p-6 space-y-3">
          <h2 className="font-editorial text-xl font-bold">回忆手账私密锁（可选）</h2>
          <p className="text-xs text-[var(--ink-muted)]">
            开启后，每次点击进入「回忆手账」需要输入 4 位数字密码。
          </p>
          <div className="flex items-center gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinDraft}
              onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="输入 4 位数字密码"
              className="flex-1 px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
            />
            <button
              type="button"
              className="tactile-btn px-4 min-h-[42px] text-xs"
              onClick={() => {
                if (profile.pinEnabled) {
                  onUpdateProfile({ pinEnabled: false, pinCode: '' })
                  setPinDraft('')
                } else if (pinDraft.length === 4) {
                  onUpdateProfile({ pinEnabled: true, pinCode: pinDraft })
                }
              }}
            >
              {profile.pinEnabled ? '关闭密码锁' : '启用密码锁'}
            </button>
          </div>
        </div>

        <div className="tactile-card p-6 space-y-3">
          <h2 className="font-editorial text-xl font-bold">本机数据管理</h2>
          <p className="text-xs text-[var(--ink-muted)]">
            如需重新开始或清理体验测试记录，可一键清空本机全部存档。
          </p>
          {!confirmClear ? (
            <button
              type="button"
              className="tactile-btn px-5 min-h-[42px] text-xs text-[var(--p1-ink)]"
              onClick={() => setConfirmClear(true)}
            >
              清空全部本地手账与档案
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--p1-accent)] text-white"
                onClick={async () => {
                  await onResetAll()
                  setConfirmClear(false)
                }}
              >
                确认彻底清空
              </button>
              <button
                type="button"
                className="px-3 py-2 text-xs text-[var(--ink-muted)]"
                onClick={() => setConfirmClear(false)}
              >
                取消
              </button>
            </div>
          )}
        </div>
      </section>

      {showCustomModal && (
        <CustomCardModal
          onSave={async (card) => {
            await onAddCustomCard(card)
            setShowCustomModal(false)
          }}
          onClose={() => setShowCustomModal(false)}
        />
      )}
    </div>
  )
}
