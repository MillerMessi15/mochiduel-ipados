import { useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { ImageExportModal } from '../components/ImageExportModal'
import { PolaroidFrame } from '../components/PolaroidFrame'
import { TearableVoucher } from '../components/TearableVoucher'
import { DIMENSION_META, formatDateZh, TIER_META } from '../data/labels'
import { buildInsightStarMap } from '../engine/spectrumMath'
import { createIssuedVoucher, partitionVouchers } from '../engine/voucherEngine'
import type { CoupleProfile, IssuedVoucher, SavedDrawing, SessionGazette } from '../types'
import { composeGazettePng, composePolaroidPng } from '../utils/canvasExport'

interface ScrapbookPageProps {
  profile: CoupleProfile
  gazettes: readonly SessionGazette[]
  vouchers: readonly IssuedVoucher[]
  drawings: readonly SavedDrawing[]
  onRedeemVoucher: (id: string, reflection?: string) => Promise<void>
  onDeleteVoucher: (id: string) => Promise<void>
  onCreateVoucher: (voucher: IssuedVoucher) => Promise<void>
  onDeleteDrawing: (id: string) => Promise<void>
}

type ScrapTab = 'gazettes' | 'vouchers' | 'gallery' | 'starmap'

export function ScrapbookPage({
  profile,
  gazettes,
  vouchers,
  drawings,
  onRedeemVoucher,
  onDeleteVoucher,
  onCreateVoucher,
  onDeleteDrawing,
}: ScrapbookPageProps) {
  const [tab, setTab] = useState<ScrapTab>('gazettes')
  const [exportItem, setExportItem] = useState<{ title: string; dataUrl: string; filename: string } | null>(null)
  const [newVoucherOpen, setNewVoucherOpen] = useState(false)
  const [vTitle, setVTitle] = useState('')
  const [vDesc, setVDesc] = useState('')
  const [vFromIdx, setVFromIdx] = useState<0 | 1>(0)

  const { active, redeemed } = partitionVouchers(vouchers)
  const starItems = buildInsightStarMap(profile.dimensionCounts)

  async function handleExportGazette(g: SessionGazette) {
    soundEngine.play('tap')
    const url = await composeGazettePng(g, profile.theme)
    setExportItem({
      title: `今夜双人小报 · ${g.dateLabel}`,
      dataUrl: url,
      filename: `dusk-gazette-${g.dateLabel}.png`,
    })
  }

  async function handleExportDrawing(d: SavedDrawing) {
    soundEngine.play('tap')
    const url = await composePolaroidPng({
      artworkDataUrl: d.dataUrl,
      caption: d.caption,
      dateLabel: formatDateZh(d.createdAt),
      p1Name: d.p1Name,
      p2Name: d.p2Name,
      promptTitle: d.promptTitle,
    })
    setExportItem({
      title: d.caption || d.promptTitle,
      dataUrl: url,
      filename: `dusk-polaroid-${d.id}.png`,
    })
  }

  async function submitNewVoucher(e: React.FormEvent) {
    e.preventDefault()
    if (!vTitle.trim()) return
    const v = createIssuedVoucher({
      title: vTitle,
      description: vDesc,
      accentNote: '手账补签 · 随时兑现',
      tier: profile.defaultTier,
      fromPlayer: profile.players[vFromIdx].name,
      toPlayer: profile.players[vFromIdx === 0 ? 1 : 0].name,
    })
    soundEngine.play('waxStamp')
    await onCreateVoucher(v)
    setVTitle('')
    setVDesc('')
    setNewVoucherOpen(false)
  }

  // SVG 4-axis diamond radar coordinates (center 160,160, max radius 110)
  const cx = 160
  const cy = 160
  const rMax = 105
  const polygonPoints = [
    `${cx},${cy - rMax * starItems[0].ratio}`,
    `${cx + rMax * starItems[1].ratio},${cy}`,
    `${cx},${cy + rMax * starItems[2].ratio}`,
    `${cx - rMax * starItems[3].ratio},${cy}`,
  ].join(' ')

  return (
    <div className="max-w-6xl mx-auto w-full px-5 md:px-10 py-6 flex flex-col gap-6 pb-28">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-bold">双人回忆手账</h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            所有夜谈小报、拍立得画作与未兑现的浪漫约定，安静存在这台 iPad 里。
          </p>
        </div>

        <div className="flex flex-wrap gap-2 bg-[var(--surface-card)] p-1.5 rounded-2xl border border-[var(--border-hairline)]">
          {(
            [
              ['gazettes', `今夜小报 (${gazettes.length})`],
              ['vouchers', `约会兑换券 (${active.length})`],
              ['gallery', `拍立得画廊 (${drawings.length})`],
              ['starmap', '了解星图'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                soundEngine.play('tap')
                setTab(id)
              }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                tab === id
                  ? 'bg-[var(--accent-glow)] text-[#261b17]'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Gazettes */}
      {tab === 'gazettes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {gazettes.length === 0 ? (
            <div className="md:col-span-2 tactile-card p-10 text-center space-y-2">
              <div className="text-3xl">📰</div>
              <h3 className="font-editorial text-xl font-bold">还没有冲印出来的双人小报</h3>
              <p className="text-sm text-[var(--ink-muted)]">
                完成一轮「今夜升温局」后，这里会自动排版收藏今晚的微光时刻。
              </p>
            </div>
          ) : (
            gazettes.map((g) => (
              <div key={g.id} className="tactile-card p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--accent-glow)]">
                      {g.dateLabel} · {TIER_META[g.tier].short}
                    </span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--accent-glow-soft)] font-semibold">
                      {g.resonanceScoreLabel}
                    </span>
                  </div>

                  <h3 className="font-editorial text-xl font-bold">
                    {g.p1Name} & {g.p2Name} 的晚风夜
                  </h3>

                  {g.drawingThumbnailUrl && (
                    <img
                      src={g.drawingThumbnailUrl}
                      alt={g.drawingCaption}
                      className="w-full h-40 object-contain rounded-xl bg-[#FAF5EE] border border-[var(--border-hairline)] p-2"
                    />
                  )}

                  <ul className="space-y-1.5 text-xs text-[var(--ink-muted)]">
                    {g.highlights.slice(0, 4).map((h, i) => (
                      <li key={i}>• {h}</li>
                    ))}
                  </ul>

                  {g.voucherTitle && (
                    <div className="px-3 py-2 rounded-xl bg-[var(--p1-soft)] text-[var(--p1-ink)] text-xs font-semibold">
                      ❦ 签发约定：{g.voucherTitle}
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-2 border-t border-[var(--border-hairline)]">
                  <button
                    type="button"
                    className="tactile-btn px-4 min-h-[40px] text-xs"
                    onClick={() => {
                      void handleExportGazette(g)
                    }}
                  >
                    导出纪念小报 PNG ↗
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Vouchers */}
      {tab === 'vouchers' && (
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-xl font-bold">待兑现的浪漫约定（{active.length}）</h2>
            <button
              type="button"
              className="tactile-btn tactile-btn-primary px-5 min-h-[42px] text-xs"
              onClick={() => setNewVoucherOpen((v) => !v)}
            >
              {newVoucherOpen ? '收起' : '+ 手写一张新兑换券'}
            </button>
          </div>

          {newVoucherOpen && (
            <form onSubmit={submitNewVoucher} className="tactile-card p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold">补签一张小约定</span>
                <button
                  type="button"
                  className="text-xs px-3 py-1 rounded-lg bg-[var(--bg-surface)]"
                  onClick={() => setVFromIdx((i) => (i === 0 ? 1 : 0))}
                >
                  {profile.players[vFromIdx].name} ➔ {profile.players[vFromIdx === 0 ? 1 : 0].name}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={vTitle}
                  onChange={(e) => setVTitle(e.target.value)}
                  placeholder="兑换券标题（如：周末带你去吃海鲜大餐）"
                  className="px-4 py-2.5 rounded-xl text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
                />
                <input
                  type="text"
                  value={vDesc}
                  onChange={(e) => setVDesc(e.target.value)}
                  placeholder="补充细节（可选）"
                  className="px-4 py-2.5 rounded-xl text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
                />
              </div>
              <div className="flex justify-end">
                <button type="submit" className="tactile-btn tactile-btn-primary px-6 min-h-[42px] text-xs">
                  盖章放入票夹
                </button>
              </div>
            </form>
          )}

          {active.length === 0 ? (
            <div className="tactile-card p-8 text-center text-sm text-[var(--ink-muted)]">
              票夹里暂时空空的，完成一局或点上方按钮签发第一张约会兑换券吧。
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {active.map((v) => (
                <TearableVoucher
                  key={v.id}
                  voucher={v}
                  onRedeem={(id, note) => {
                    void onRedeemVoucher(id, note)
                  }}
                />
              ))}
            </div>
          )}

          {redeemed.length > 0 && (
            <div className="space-y-3 mt-4">
              <h2 className="font-editorial text-lg font-bold text-[var(--ink-muted)]">
                已撕票纪念存档（{redeemed.length}）
              </h2>
              {redeemed.map((v) => (
                <TearableVoucher
                  key={v.id}
                  voucher={v}
                  onDelete={(id) => {
                    void onDeleteVoucher(id)
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Polaroid Gallery */}
      {tab === 'gallery' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {drawings.length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-3 tactile-card p-10 text-center space-y-2">
              <div className="text-3xl">🖼️</div>
              <h3 className="font-editorial text-xl font-bold">拍立得画廊还是空的</h3>
              <p className="text-sm text-[var(--ink-muted)]">
                在共绘画室完成的作品会带着倾角和标题挂在这里。
              </p>
            </div>
          ) : (
            drawings.map((d, idx) => (
              <div key={d.id} className="flex flex-col gap-2">
                <PolaroidFrame
                  drawing={d}
                  tilt={idx % 2 === 0 ? -1.4 : 1.3}
                  onInspect={() => {
                    void handleExportDrawing(d)
                  }}
                  onExport={() => {
                    void handleExportDrawing(d)
                  }}
                />
                <button
                  type="button"
                  className="text-xs text-[var(--ink-muted)] self-end px-2 underline"
                  onClick={() => {
                    void onDeleteDrawing(d.id)
                  }}
                >
                  取下这幅画
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Insight Star Map */}
      {tab === 'starmap' && (
        <div className="tactile-card p-6 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5 flex flex-col items-center">
            <svg viewBox="0 0 320 320" className="w-72 h-72">
              {[0.33, 0.66, 1].map((scale) => (
                <polygon
                  key={scale}
                  points={`${cx},${cy - rMax * scale} ${cx + rMax * scale},${cy} ${cx},${cy + rMax * scale} ${cx - rMax * scale},${cy}`}
                  fill="none"
                  stroke="var(--border-hairline)"
                  strokeWidth="1.2"
                />
              ))}
              <line x1={cx} y1={cy - rMax} x2={cx} y2={cy + rMax} stroke="var(--border-hairline)" />
              <line x1={cx - rMax} y1={cy} x2={cx + rMax} y2={cy} stroke="var(--border-hairline)" />

              <polygon
                points={polygonPoints}
                fill="var(--accent-glow)"
                fillOpacity="0.28"
                stroke="var(--accent-glow)"
                strokeWidth="2.5"
              />

              <text x={cx} y={32} textAnchor="middle" fill="var(--ink-primary)" fontSize="13" fontWeight="600">
                生活节奏
              </text>
              <text x={292} y={cy + 4} textAnchor="middle" fill="var(--ink-primary)" fontSize="13" fontWeight="600">
                浪漫
              </text>
              <text x={cx} y={298} textAnchor="middle" fill="var(--ink-primary)" fontSize="13" fontWeight="600">
                沟通方式
              </text>
              <text x={28} y={cy + 4} textAnchor="middle" fill="var(--ink-primary)" fontSize="13" fontWeight="600">
                未来
              </text>
            </svg>
          </div>

          <div className="md:col-span-7 space-y-4">
            <div>
              <h2 className="font-editorial text-2xl font-bold">我们多了解彼此一点了吗？</h2>
              <p className="text-sm text-[var(--ink-muted)] mt-1">
                这里没有冰冷的“分数合格线”，只记录你们一起探索过的话题星域。
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {starItems.map((item) => (
                <div key={item.dimension} className="p-4 rounded-2xl bg-[var(--bg-surface)] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{item.label}</span>
                    <span className="text-xs font-bold text-[var(--accent-glow)]">
                      已聊 {item.count} 题
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {DIMENSION_META[item.dimension].desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {exportItem && (
        <ImageExportModal
          title={exportItem.title}
          dataUrl={exportItem.dataUrl}
          filename={exportItem.filename}
          onClose={() => setExportItem(null)}
        />
      )}
    </div>
  )
}
