import { soundEngine } from '../audio/soundEngine'
import { DualWaxSealStart } from '../components/DualWaxSealStart'
import { SENSITIVE_TAG_META, TIER_META } from '../data/labels'
import type { CoupleProfile, SensitiveTag, TemperatureTier } from '../types'

interface HomePageProps {
  profile: CoupleProfile
  activeVoucherCount: number
  gazetteCount: number
  onChangeTier: (tier: TemperatureTier) => void
  onToggleAutoEscalate: () => void
  onToggleBlockedTag: (tag: SensitiveTag) => void
  onTogglePosture: () => void
  onStartTonightSession: () => void
  onNavigate: (tab: 'home' | 'playroom' | 'scrapbook' | 'studio') => void
}

export function HomePage({
  profile,
  activeVoucherCount,
  gazetteCount,
  onChangeTier,
  onToggleAutoEscalate,
  onToggleBlockedTag,
  onTogglePosture,
  onStartTonightSession,
  onNavigate,
}: HomePageProps) {
  return (
    <div className="max-w-6xl mx-auto w-full px-5 md:px-10 py-6 flex flex-col gap-6 pb-28">
      {/* Editorial Hero Header */}
      <section className="tactile-card p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-glow)]">
            <span>晚风双人匣 · DuskForTwo</span>
            <span>·</span>
            <span>{profile.players[0].name} × {profile.players[1].name}</span>
          </div>
          <h1 className="font-editorial text-3xl md:text-4xl font-bold leading-tight">
            今夜把手机调静音，留二十分钟给彼此。
          </h1>
          <p className="text-sm md:text-base text-[var(--ink-muted)] leading-relaxed">
            从轻快破冰到灵魂对齐，再到写下一张真正会兑现的约会券——4 幕渐进升温，不尴尬、不冷场。
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            className="tactile-btn px-4 text-sm flex items-center gap-2"
            onClick={() => {
              soundEngine.play('tap')
              onNavigate('scrapbook')
            }}
          >
            <span>📖 回忆手账</span>
            <span className="px-2 py-0.5 rounded-full text-xs bg-[var(--accent-glow-soft)]">
              {gazetteCount} 晚 · {activeVoucherCount} 券
            </span>
          </button>
          <button
            type="button"
            className="tactile-btn px-4 text-sm"
            onClick={() => {
              soundEngine.play('tap')
              onNavigate('playroom')
            }}
          >
            🎲 自由单玩
          </button>
        </div>
      </section>

      {/* Tonight Setup Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Temperature & Escalation */}
        <section className="lg:col-span-7 tactile-card p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-editorial text-xl font-bold">1. 选择今夜温度</h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                随时可在局内换题，默认从舒适温度自然起步
              </p>
            </div>
            <button
              type="button"
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                profile.autoEscalate
                  ? 'bg-[var(--accent-glow-soft)] border-[var(--accent-glow)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--ink-muted)]'
              }`}
              onClick={() => {
                soundEngine.play('tap')
                onToggleAutoEscalate()
              }}
            >
              {profile.autoEscalate ? '✦ 四幕自动微升温：开' : '固定本档温度'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(['breeze', 'lamp', 'candle'] as const).map((tier) => {
              const meta = TIER_META[tier]
              const active = profile.defaultTier === tier
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => {
                    soundEngine.play('tap')
                    onChangeTier(tier)
                  }}
                  className={`p-4 rounded-2xl border-2 text-left transition-all flex flex-col justify-between gap-2 ${
                    active
                      ? 'border-[var(--accent-glow)] bg-[var(--accent-glow-soft)] shadow-sm'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-editorial text-lg font-bold">{meta.short}</span>
                    {active && <span className="text-xs font-bold text-[var(--accent-glow)]">● 当前</span>}
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed">{meta.tagline}</p>
                </button>
              )
            })}
          </div>
        </section>

        {/* Posture & Safety Exclusions */}
        <section className="lg:col-span-5 tactile-card p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-bold">2. 坐姿与话题安全阀</h2>
              <button
                type="button"
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
                onClick={() => {
                  soundEngine.play('tap')
                  onTogglePosture()
                }}
              >
                {profile.posture === 'side-by-side' ? '🪑 并排同向' : '🥂 面对面 180°'}
              </button>
            </div>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              点亮不想聊的话题标签，系统将在抽题时 100% 自动避开：
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(Object.keys(SENSITIVE_TAG_META) as SensitiveTag[]).map((tag) => {
              const blocked = profile.blockedTags.includes(tag)
              return (
                <button
                  key={tag}
                  type="button"
                  title={SENSITIVE_TAG_META[tag].hint}
                  onClick={() => {
                    soundEngine.play('tap')
                    onToggleBlockedTag(tag)
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    blocked
                      ? 'bg-[var(--p1-soft)] border-[var(--p1-accent)] text-[var(--p1-ink)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--ink-primary)]'
                  }`}
                >
                  {blocked ? `✕ 已避开 #${SENSITIVE_TAG_META[tag].label}` : `#${SENSITIVE_TAG_META[tag].label}`}
                </button>
              )
            })}
          </div>
        </section>
      </div>

      {/* Dual Wax Seal Start Ritual */}
      <section className="tactile-card p-6 md:p-8 flex flex-col items-center gap-5">
        <div className="text-center space-y-1">
          <div className="text-xs font-semibold text-[var(--accent-glow)]">
            四幕完整约会节奏（约 20–25 分钟）
          </div>
          <h2 className="font-editorial text-2xl font-bold">
            第一幕破冰 → 第二幕对齐 → 第三幕深聊 → 第四幕盖章兑换券
          </h2>
        </div>

        <DualWaxSealStart
          p1Name={profile.players[0].name}
          p2Name={profile.players[1].name}
          onComplete={onStartTonightSession}
        />
      </section>
    </div>
  )
}
