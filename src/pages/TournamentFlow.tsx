import { useEffect, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { GameIllustration } from '../components/ui/GameIllustration'
import { MacaronButton } from '../components/ui/MacaronButton'
import { MascotAvatar } from '../components/ui/MascotAvatar'
import { PlayerBadge } from '../components/ui/PlayerBadge'
import { SketchCard } from '../components/ui/SketchCard'
import { categories, games, gamesById } from '../data/gamesCatalog'
import { difficultyLabels, modeLabels, themes } from '../data/personalization'
import type { BoardWinner } from '../engines/board'
import {
  buildTournamentMatchSetup,
  createTournament,
  recordTournamentResult,
  startTournamentMatch,
} from '../engines/tournament/engine'
import type { TournamentBestOf, TournamentState } from '../engines/tournament/types'
import type { AppSettings, GameCategory, GameId, MatchRecord, PersistedState, TournamentConfig } from '../types'
import { GameArena } from './GameArena'

export function TournamentFlow({
  state,
  onSettings,
  onRecordMatch,
  onExit,
}: {
  state: PersistedState
  onSettings: (settings: Partial<AppSettings>) => void
  onRecordMatch: (record: MatchRecord) => void
  onExit: () => void
}) {
  const [bestOf, setBestOf] = useState<TournamentBestOf>(3)
  const [selection, setSelection] = useState<'random' | 'custom'>('random')
  const [categoryFilter, setCategoryFilter] = useState<GameCategory | 'all'>('all')
  const [customLineup, setCustomLineup] = useState<GameId[]>(['gomoku', 'gobblet', 'stroop'])
  const [tournament, setTournament] = useState<TournamentState | null>(null)

  const { mode, difficulty } = { mode: state.settings.playMode, difficulty: state.settings.aiDifficulty }
  const players = mode === 'ai'
    ? [state.players[0], { ...state.players[1], nickname: '麻薯 AI' }] as const
    : state.players

  useEffect(() => {
    if (tournament?.status === 'champion') {
      void soundEngine.play('win')
    }
  }, [tournament?.status])

  function toggleCustomGame(id: GameId) {
    setCustomLineup((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id)
      if (prev.length >= bestOf) return [...prev.slice(1), id]
      return [...prev, id]
    })
  }

  function startSeries() {
    const config: TournamentConfig =
      selection === 'random'
        ? { bestOf, selection: 'random', ...(categoryFilter === 'all' ? {} : { category: categoryFilter }) }
        : { bestOf, selection: 'custom', lineup: customLineup }
    setTournament(createTournament(config))
  }

  function handleMatchComplete(winner: NonNullable<BoardWinner>) {
    if (!tournament) return
    setTournament(recordTournamentResult(tournament, winner))
  }

  // Playing active tournament match inside GameArena
  if (tournament && tournament.status === 'playing') {
    const setup = buildTournamentMatchSetup(tournament, mode, difficulty)
    const seriesLabel = `BO${tournament.bestOf} (${tournament.scores[0]}:${tournament.scores[1]})`
    return (
      <GameArena
        key={`${tournament.currentIndex}-${tournament.results.length}`}
        setup={setup}
        state={state}
        onSettings={onSettings}
        onBack={onExit}
        onRecordMatch={onRecordMatch}
        tournament={{
          seriesLabel,
          onCompleteMatch: handleMatchComplete,
        }}
      />
    )
  }

  // Champion podium
  if (tournament && tournament.status === 'champion' && tournament.champion) {
    const champ = players[tournament.champion === 'p1' ? 0 : 1]
    return (
      <main className="tournament-page">
        <SketchCard className="tournament-card tournament-podium" tone="cream">
          <div className="podium-confetti" aria-hidden="true">🎉 🏆 ✨ 🎊</div>
          <p className="minor-label">锦标赛总冠军 · BO{tournament.bestOf}</p>
          <div className="podium-hero" data-theme={champ.colorThemeId}>
            <MascotAvatar mascot={champ.mascotId} decorative />
            <h1>{champ.nickname} 夺冠！</h1>
            <p className="podium-score">
              总比分 {tournament.scores[0]} : {tournament.scores[1]}
            </p>
          </div>

          <ol className="podium-recap">
            {tournament.results.map((res, idx) => {
              const g = gamesById[res.gameId]
              const winText =
                res.winner === 'draw'
                  ? '和棋重赛'
                  : `${players[res.winner === 'p1' ? 0 : 1].nickname} 胜`
              return (
                <li key={idx}>
                  <span>第 {idx + 1} 战 · {g.name}</span>
                  <strong>{winText}</strong>
                </li>
              )
            })}
          </ol>

          <div className="tournament-actions">
            <MacaronButton onClick={onExit}>返回大厅</MacaronButton>
            <MacaronButton tone="pink" onClick={() => setTournament(null)}>
              再开一届锦标赛
            </MacaronButton>
          </div>
        </SketchCard>
      </main>
    )
  }

  // Intermission between matches
  if (tournament && tournament.status === 'intermission') {
    const nextGame = gamesById[tournament.lineup[tournament.currentIndex]]
    return (
      <main className="tournament-page">
        <SketchCard className="tournament-card">
          <header className="tournament-header">
            <span className="minor-label">BO{tournament.bestOf} 系列赛 · 先胜 {tournament.winsNeeded} 场夺冠</span>
            <div className="tournament-scoreboard">
              <PlayerBadge player={players[0]} label="P1" score={tournament.scores[0]} />
              <span className="tournament-vs">VS</span>
              <PlayerBadge player={players[1]} label={mode === 'ai' ? 'AI' : 'P2'} score={tournament.scores[1]} />
            </div>
          </header>

          {tournament.lastMatchWasDraw && (
            <p className="tournament-draw-banner" role="status">
              上一场战成平局！按赛制本场「{nextGame.name}」加赛重开。
            </p>
          )}

          <ol className="tournament-lineup">
            {tournament.lineup.map((gid, idx) => {
              const g = gamesById[gid]
              const done = tournament.results.find((r) => r.matchIndex === idx && r.winner !== 'draw')
              const isCurrent = idx === tournament.currentIndex
              return (
                <li key={`${gid}-${idx}`} data-current={isCurrent} data-done={Boolean(done)}>
                  <span className="game-art" data-category={g.category}>
                    <GameIllustration id={g.id} />
                  </span>
                  <div className="lineup-copy">
                    <small>第 {idx + 1} 场</small>
                    <strong>{g.name}</strong>
                  </div>
                  <span className="lineup-status">
                    {done
                      ? `${players[done.winner === 'p1' ? 0 : 1].nickname} 胜`
                      : isCurrent
                        ? '即将开战'
                        : '待定'}
                  </span>
                </li>
              )
            })}
          </ol>

          <div className="tournament-actions">
            <MacaronButton onClick={onExit}>退出锦标赛</MacaronButton>
            <MacaronButton tone="pink" onClick={() => setTournament(startTournamentMatch(tournament))}>
              开始「{nextGame.name}」→
            </MacaronButton>
          </div>
        </SketchCard>
      </main>
    )
  }

  // Setup page
  return (
    <main className="tournament-page">
      <SketchCard className="tournament-card">
        <header className="tournament-setup-head">
          <div>
            <p className="minor-label">多款串联 · 捧杯决战</p>
            <h1>锦标赛模式</h1>
          </div>
          <MacaronButton tone="plain" onClick={onExit}>← 返回大厅</MacaronButton>
        </header>

        <div className="tournament-players-row">
          <PlayerBadge player={players[0]} label="P1" score={0} />
          <span className="tournament-mode-chip">
            {modeLabels[mode]}{mode === 'ai' ? ` · ${difficultyLabels[difficulty]}` : ''}
          </span>
          <PlayerBadge player={players[1]} label={mode === 'ai' ? 'AI' : 'P2'} score={0} />
        </div>

        <section className="tournament-section">
          <h2>1. 选择赛制</h2>
          <div className="segmented">
            <MacaronButton aria-pressed={bestOf === 3} onClick={() => { setBestOf(3); setCustomLineup((p) => p.slice(0, 3)) }}>
              三局两胜（BO3）
            </MacaronButton>
            <MacaronButton aria-pressed={bestOf === 5} onClick={() => setBestOf(5)}>
              五局三胜（BO5）
            </MacaronButton>
          </div>
        </section>

        <section className="tournament-section">
          <h2>2. 选图方式</h2>
          <div className="segmented">
            <MacaronButton aria-pressed={selection === 'random'} onClick={() => setSelection('random')}>
              🎲 随机盲盒抽签
            </MacaronButton>
            <MacaronButton aria-pressed={selection === 'custom'} onClick={() => setSelection('custom')}>
              🧩 自选串烧阵容（{customLineup.length}/{bestOf}）
            </MacaronButton>
          </div>

          {selection === 'random' ? (
            <div className="tournament-category-pills">
              {([['all', '全部分类混抽'], ...Object.entries(categories)] as [GameCategory | 'all', string][]).map(([id, label]) => (
                <MacaronButton key={id} aria-pressed={categoryFilter === id} onClick={() => setCategoryFilter(id)}>
                  {label}
                </MacaronButton>
              ))}
            </div>
          ) : (
            <div className="tournament-picker-grid">
              {games.map((g) => {
                const order = customLineup.indexOf(g.id)
                const picked = order >= 0
                return (
                  <button
                    key={g.id}
                    type="button"
                    className="tournament-pick-tile"
                    data-picked={picked}
                    data-category={g.category}
                    onClick={() => toggleCustomGame(g.id)}
                  >
                    {picked && <span className="pick-order">{order + 1}</span>}
                    <strong>{g.name}</strong>
                    <small>{categories[g.category]}</small>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        <div className="tournament-actions">
          <MacaronButton
            tone="pink"
            disabled={selection === 'custom' && customLineup.length === 0}
            onClick={startSeries}
          >
            开启锦标赛 🏆
          </MacaronButton>
        </div>
      </SketchCard>
    </main>
  )
}
