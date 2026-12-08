import { StrictMode, useCallback, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { soundEngine } from './audio/soundEngine'
import { initNativeApp, isNativeApp } from './native/nativeBridge'
import { PlayerConfigModal } from './components/ui/PlayerConfigModal'
import { RuleModal } from './components/ui/RuleModal'
import { StatsDrawer } from './components/ui/StatsDrawer'
import { GameArena } from './pages/GameArena'
import { HomeLobby } from './pages/HomeLobby'
import { TournamentFlow } from './pages/TournamentFlow'
import { clearHistory, loadState, recordMatchResult, updatePlayers, updateSettings } from './storage/storage'
import type { AppSettings, GameCategory, GameMeta, MatchRecord, MatchSetup } from './types'
import './styles/theme.css'
import './styles/boardGames.css'
import './styles/classicChess.css'
import './styles/strategyGames.css'
import './styles/realtimeGames.css'
import './styles/tournament.css'

type LobbyModal = { type: 'players'; index: 0 | 1 } | { type: 'rules'; game: GameMeta } | { type: 'stats' }

const initialState = loadState()
soundEngine.setMuted(initialState.settings.muted)

function App() {
  const [state, setState] = useState(initialState)
  const [match, setMatch] = useState<MatchSetup | null>(null)
  const [inTournament, setInTournament] = useState(false)
  const [category, setCategory] = useState<GameCategory | 'all'>('all')
  const [modal, setModal] = useState<LobbyModal | null>(null)
  const close = () => setModal(null)
  const recordMatch = useCallback((record: MatchRecord) => setState(recordMatchResult(record)), [])

  function changeSettings(patch: Partial<AppSettings>) {
    const next = updateSettings(patch)
    soundEngine.setMuted(next.settings.muted)
    if (patch.muted === false) void soundEngine.unlock().then(() => soundEngine.play('tap'))
    setState(next)
  }

  return <div className="app-frame" onPointerDownCapture={() => { void soundEngine.unlock() }}
    onClickCapture={() => { void soundEngine.unlock() }}>
    {inTournament ? (
      <TournamentFlow state={state} onSettings={changeSettings} onRecordMatch={recordMatch}
        onExit={() => setInTournament(false)} />
    ) : match ? (
      <GameArena setup={match} state={state} onSettings={changeSettings} onBack={() => setMatch(null)}
        onRecordMatch={recordMatch} />
    ) : null}
    <div className="lobby-view" hidden={match !== null || inTournament}>
      <HomeLobby state={state} category={category} setCategory={setCategory} onSettings={changeSettings}
        onPlayer={(index) => setModal({ type: 'players', index })}
        onStats={() => setModal({ type: 'stats' })}
        onRules={(game) => setModal({ type: 'rules', game })}
        onTournament={() => { close(); setInTournament(true) }}
        onStart={setMatch} />
    </div>
    {modal?.type === 'players' && <PlayerConfigModal players={state.players} initialPlayer={modal.index}
      onSave={(players) => { setState(updatePlayers(players)); close() }} onClose={close} />}
    {modal?.type === 'rules' && <RuleModal game={modal.game} onClose={close} />}
    {modal?.type === 'stats' && <StatsDrawer state={state} onClear={() => setState(clearHistory())} onClose={close} />}
  </div>
}

const root = document.getElementById('root')
if (root) createRoot(root).render(<StrictMode><App /></StrictMode>)

void initNativeApp()

if (import.meta.env.PROD && !isNativeApp() && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('./sw.js').catch((error: unknown) => {
    console.warn('MochiDuel 离线缓存注册失败', error)
  })
}
