import { useCallback, useEffect, useState } from 'react'
import { soundEngine } from './audio/soundEngine'
import { PinLockOverlay } from './components/PinLockOverlay'
import { redeemVoucher } from './engine/voucherEngine'
import { initNativeApp, syncNativeTheme } from './native/nativeBridge'
import { HomePage } from './pages/HomePage'
import { PlayroomPage } from './pages/PlayroomPage'
import { ScrapbookPage } from './pages/ScrapbookPage'
import { SessionRunner } from './pages/SessionRunner'
import { StudioSettingsPage } from './pages/StudioSettingsPage'
import {
  incrementSessionCounter,
  loadProfile,
  recordCardPlay,
  resetProfile,
  toggleBlockedTag,
  updateProfile,
} from './storage/profileStore'
import { scrapbookDb } from './storage/scrapbookDb'
import type {
  AmbientMode,
  CoupleProfile,
  CustomCard,
  InsightDimension,
  IssuedVoucher,
  SavedDrawing,
  SensitiveTag,
  SessionGazette,
} from './types'

type NavTab = 'home' | 'playroom' | 'scrapbook' | 'studio'

export function App() {
  const [profile, setProfile] = useState<CoupleProfile>(() => loadProfile())
  const [activeTab, setActiveTab] = useState<NavTab>('home')
  const [inSession, setInSession] = useState(false)
  const [scrapUnlocked, setScrapUnlocked] = useState(false)
  const [pinPromptOpen, setPinPromptOpen] = useState(false)

  const [drawings, setDrawings] = useState<SavedDrawing[]>([])
  const [vouchers, setVouchers] = useState<IssuedVoucher[]>([])
  const [gazettes, setGazettes] = useState<SessionGazette[]>([])
  const [customCards, setCustomCards] = useState<CustomCard[]>([])

  const refreshDb = useCallback(async () => {
    const [d, v, g, c] = await Promise.all([
      scrapbookDb.getDrawings(),
      scrapbookDb.getVouchers(),
      scrapbookDb.getGazettes(),
      scrapbookDb.getCustomCards(),
    ])
    setDrawings(d)
    setVouchers(v)
    setGazettes(g)
    setCustomCards(c)
  }, [])

  useEffect(() => {
    void refreshDb()
    void initNativeApp(profile.theme)
  }, [refreshDb]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', profile.theme)
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute('content', profile.theme === 'candlelight' ? '#18131A' : '#FAF5EE')
    }
    void syncNativeTheme(profile.theme)
  }, [profile.theme])

  useEffect(() => {
    soundEngine.setEnabled(profile.soundEnabled)
    soundEngine.setAmbient(profile.ambientMode)
  }, [profile.soundEnabled, profile.ambientMode])

  function patchProfile(patch: Partial<CoupleProfile>) {
    setProfile((cur) => updateProfile(cur, patch))
  }

  function handleTogglePosture() {
    patchProfile({
      posture: profile.posture === 'side-by-side' ? 'face-to-face' : 'side-by-side',
    })
  }

  function handleToggleTheme() {
    patchProfile({
      theme: profile.theme === 'afternoon' ? 'candlelight' : 'afternoon',
      themeAuto: false,
    })
  }

  function handleToggleSound() {
    const next = !profile.soundEnabled
    patchProfile({ soundEnabled: next })
    if (next) void soundEngine.unlock().then(() => soundEngine.play('tap'))
  }

  function handleSelectAmbient(mode: AmbientMode) {
    patchProfile({ ambientMode: mode })
  }

  function handleToggleBlockedTag(tag: SensitiveTag) {
    setProfile((cur) => toggleBlockedTag(cur, tag))
  }

  function handleRecordCardPlay(cardId: string, skipped: boolean, dimension?: InsightDimension) {
    setProfile((cur) => recordCardPlay(cur, cardId, skipped, dimension))
  }

  function navigateTo(tab: NavTab) {
    if (tab === 'scrapbook' && profile.pinEnabled && profile.pinCode.length === 4 && !scrapUnlocked) {
      setPinPromptOpen(true)
      return
    }
    setActiveTab(tab)
  }

  const activeVoucherCount = vouchers.filter((v) => !v.redeemedAt).length

  return (
    <div
      className="app-root paper-grain"
      onPointerDownCapture={() => {
        void soundEngine.unlock()
      }}
    >
      {inSession ? (
        <SessionRunner
          profile={profile}
          customCards={customCards}
          onTogglePosture={handleTogglePosture}
          onToggleTheme={handleToggleTheme}
          onToggleSound={handleToggleSound}
          onSelectAmbient={handleSelectAmbient}
          onTogglePencilOnly={() => patchProfile({ pencilOnly: !profile.pencilOnly })}
          onRecordCardPlay={handleRecordCardPlay}
          onSaveDrawing={async (d) => {
            await scrapbookDb.saveDrawing(d)
            await refreshDb()
          }}
          onSaveVoucher={async (v) => {
            await scrapbookDb.saveVoucher(v)
            await refreshDb()
          }}
          onSaveGazette={async (g) => {
            await scrapbookDb.saveGazette(g)
            await refreshDb()
          }}
          onExit={() => setInSession(false)}
        />
      ) : (
        <div className="min-h-dvh flex flex-col relative z-10">
          {/* Top Subtle Utility Bar */}
          <div className="max-w-6xl mx-auto w-full px-5 md:px-10 pt-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
              <span className="w-2 h-2 rounded-full bg-[var(--accent-glow)]" />
              <span>iPad Pro 12.9&quot; · 纯离线双人空间</span>
            </div>
            <button
              type="button"
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--surface-card)] border border-[var(--border-hairline)]"
              onClick={() => {
                soundEngine.play('tap')
                handleToggleTheme()
              }}
            >
              {profile.theme === 'afternoon' ? '☀️ 午后暖纸' : '🕯️ 微光烛火'}
            </button>
          </div>

          <div className="flex-1">
            {activeTab === 'home' && (
              <HomePage
                profile={profile}
                activeVoucherCount={activeVoucherCount}
                gazetteCount={gazettes.length}
                onChangeTier={(tier) => patchProfile({ defaultTier: tier })}
                onToggleAutoEscalate={() => patchProfile({ autoEscalate: !profile.autoEscalate })}
                onToggleBlockedTag={handleToggleBlockedTag}
                onTogglePosture={handleTogglePosture}
                onStartTonightSession={() => {
                  setProfile((cur) => incrementSessionCounter(cur))
                  setInSession(true)
                }}
                onNavigate={navigateTo}
              />
            )}

            {activeTab === 'playroom' && (
              <PlayroomPage
                profile={profile}
                customCards={customCards}
                onTogglePosture={handleTogglePosture}
                onToggleTheme={handleToggleTheme}
                onToggleSound={handleToggleSound}
                onSelectAmbient={handleSelectAmbient}
                onTogglePencilOnly={() => patchProfile({ pencilOnly: !profile.pencilOnly })}
                onRecordCardPlay={handleRecordCardPlay}
                onSaveDrawing={async (d) => {
                  await scrapbookDb.saveDrawing(d)
                  await refreshDb()
                }}
                onSaveVoucher={async (v) => {
                  await scrapbookDb.saveVoucher(v)
                  await refreshDb()
                }}
              />
            )}

            {activeTab === 'scrapbook' && (
              <ScrapbookPage
                profile={profile}
                gazettes={gazettes}
                vouchers={vouchers}
                drawings={drawings}
                onRedeemVoucher={async (id, reflection) => {
                  const target = vouchers.find((v) => v.id === id)
                  if (!target) return
                  await scrapbookDb.saveVoucher(redeemVoucher(target, reflection))
                  await refreshDb()
                }}
                onDeleteVoucher={async (id) => {
                  await scrapbookDb.deleteVoucher(id)
                  await refreshDb()
                }}
                onCreateVoucher={async (v) => {
                  await scrapbookDb.saveVoucher(v)
                  await refreshDb()
                }}
                onDeleteDrawing={async (id) => {
                  await scrapbookDb.deleteDrawing(id)
                  await refreshDb()
                }}
              />
            )}

            {activeTab === 'studio' && (
              <StudioSettingsPage
                profile={profile}
                customCards={customCards}
                onUpdateProfile={patchProfile}
                onToggleBlockedTag={handleToggleBlockedTag}
                onAddCustomCard={async (card) => {
                  await scrapbookDb.saveCustomCard(card)
                  await refreshDb()
                }}
                onDeleteCustomCard={async (id) => {
                  await scrapbookDb.deleteCustomCard(id)
                  await refreshDb()
                }}
                onResetAll={async () => {
                  await scrapbookDb.clearAll()
                  setProfile(resetProfile())
                  setScrapUnlocked(false)
                  await refreshDb()
                }}
              />
            )}
          </div>

          {/* Floating Bottom Tab Bar */}
          <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-2xl tactile-card px-3 py-2 flex items-center justify-around gap-1 backdrop-blur-md">
            {(
              [
                ['home', '🕯️', '今夜升温局'],
                ['playroom', '🎲', '自由单玩'],
                ['scrapbook', '📖', '回忆手账'],
                ['studio', '❦', '我们的匣子'],
              ] as const
            ).map(([tab, icon, label]) => {
              const active = activeTab === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    soundEngine.play('tap')
                    navigateTo(tab)
                  }}
                  className={`flex-1 py-2.5 px-3 rounded-2xl flex items-center justify-center gap-2 text-xs md:text-sm font-semibold transition-all ${
                    active
                      ? 'bg-[var(--accent-glow)] text-[#261b17] shadow-sm'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span>{icon}</span>
                  <span>{label}</span>
                </button>
              )
            })}
          </nav>
        </div>
      )}

      {pinPromptOpen && (
        <PinLockOverlay
          expectedPin={profile.pinCode}
          onUnlock={() => {
            setScrapUnlocked(true)
            setPinPromptOpen(false)
            setActiveTab('scrapbook')
          }}
          onCancel={() => setPinPromptOpen(false)}
        />
      )}
    </div>
  )
}

export default App
