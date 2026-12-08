import { useState } from 'react'
import { games, categories } from '../data/gamesCatalog'
import { difficultyLabels, postureLabels } from '../data/personalization'
import { aiDifficulties, type AppSettings, type GameCategory, type GameId, type GameMeta, type MatchSetup, type PersistedState } from '../types'
import { MacaronButton } from '../components/ui/MacaronButton'
import { PlayerBadge } from '../components/ui/PlayerBadge'
import { SketchCard } from '../components/ui/SketchCard'
import { GameIllustration } from '../components/ui/GameIllustration'
import { MascotAvatar } from '../components/ui/MascotAvatar'

type Filter = GameCategory | 'all'
type Options = Record<string, string>

export function HomeLobby({ state, category, setCategory, onSettings, onPlayer, onStats, onRules, onStart, onTournament }: {
  state: PersistedState
  category: Filter
  setCategory: (category: Filter) => void
  onSettings: (settings: Partial<AppSettings>) => void
  onPlayer: (index: 0 | 1) => void
  onStats: () => void
  onRules: (game: GameMeta) => void
  onStart: (setup: MatchSetup) => void
  onTournament: () => void
}) {
  const { players, settings, stats } = state
  const [overrides, setOverrides] = useState<Partial<Record<GameId, Options>>>({})
  const list = category === 'all' ? games : games.filter((game) => game.category === category)
  const filters = [['all', '全部'], ...Object.entries(categories)] as [Filter, string][]

  function optionsFor(game: GameMeta): Options {
    return {
      ...Object.fromEntries(game.options.map(({ key, defaultValue }) => [key, defaultValue])),
      ...(game.id === 'gomoku' ? { confirmPlacement: String(settings.gomokuConfirmPlacement) } : {}),
      ...overrides[game.id],
    }
  }

  return <main className="lobby">
    <div className="lobby-content">
      <header className="lobby-header">
        <div className="brand"><span className="brand-mark"><MascotAvatar mascot="bear" decorative /></span>
          <span>麻薯双人桌<small>MochiDuel</small></span>
        </div>
        <div className="header-tools">
          <MacaronButton tone="plain" aria-pressed={settings.muted} aria-label="静音"
            onClick={() => onSettings({ muted: !settings.muted })} tapSound={false}>
            <span aria-hidden="true">{settings.muted ? '♩' : '♫'}</span> {settings.muted ? '静音' : '音效开'}
          </MacaronButton>
          <MacaronButton tone="plain" onClick={onStats}><span aria-hidden="true">▥</span> 本地战绩</MacaronButton>
        </div>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">今天<span>，</span>玩点什么<span>？</span></h1>
          <p>十款同屏小游戏。面对面、肩并肩，随时开一桌。</p>
        </div>
        <div className="hero-art" aria-hidden="true">
          <svg viewBox="0 0 300 152" className="hero-board" fill="none">
            <path d="M32 113q110-31 229-3l-36 29q-97 18-193-6Z" fill="#F4CEAE" stroke="#43384D" strokeWidth="2.3" />
            <path d="M98 119q29-10 66-4l-12 17q-26 7-62-1Z" fill="#FFF3DD" stroke="#43384D" strokeWidth="2" />
            <path d="M114 117l-9 14m26-16-8 17m24-17-8 16m-41-8 59-2m-62 6 57-3" stroke="#BF9178" strokeWidth="1.2" />
            <circle cx="120" cy="122" r="4" fill="#FF7AA2" /><circle cx="139" cy="125" r="3.3" fill="#4ECDC4" />
            <path d="M22 46l3-8 4 8 8 3-8 3-4 8-3-8-8-3Zm228-21 3-9 4 9 9 4-9 3-4 9-3-9-8-3Z" fill="#FFD166" stroke="#43384D" strokeWidth="1.9"/>
            <path d="M119 27q-5-9-11-11m16 9q2-10 6-14m97 40 7-7m1 15 10-1M55 22l-5-6m12 2-1-8" stroke="#A16E8F" strokeWidth="2.5" strokeLinecap="round"/>
          </svg>
          <MascotAvatar className="hero-pet hero-bear" mascot="bear" decorative />
          <MascotAvatar className="hero-pet hero-cat" mascot="cat" decorative />
        </div>
      </section>

      <section className="table-settings" aria-label="开桌设置">
        <div className="lobby-players">
          <PlayerBadge player={players[0]} label="P1" onClick={() => onPlayer(0)} />
          <PlayerBadge player={players[1]} label="P2" onClick={() => onPlayer(1)} />
        </div>
        <div className="lobby-modes">
          <div className="segmented" role="group" aria-label="对战模式">
            <MacaronButton aria-pressed={settings.playMode === 'pvp'} onClick={() => onSettings({ playMode: 'pvp' })}>2P 双人</MacaronButton>
            <MacaronButton aria-pressed={settings.playMode === 'ai'} onClick={() => onSettings({ playMode: 'ai' })}>1P vs AI</MacaronButton>
          </div>
          {settings.playMode === 'ai' && <label className="field difficulty-field">
            <span className="sr-only">AI 难度</span><select value={settings.aiDifficulty}
              onChange={(event) => {
                const value = aiDifficulties.find((item) => item === event.target.value)
                if (value) onSettings({ aiDifficulty: value })
              }}>{aiDifficulties.map((id) => <option key={id} value={id}>{difficultyLabels[id]}</option>)}
            </select>
          </label>}
          <MacaronButton tone="plain" className="posture-button" onClick={() => onSettings({
            posture: settings.posture === 'face-to-face' ? 'side-by-side' : 'face-to-face',
          })} aria-label={`切换姿势，当前${postureLabels[settings.posture]}`}>
            <span aria-hidden="true">{settings.posture === 'face-to-face' ? '⇅' : '⇄'}</span> {postureLabels[settings.posture]}
          </MacaronButton>
        </div>
      </section>

      <section className="games-section" aria-labelledby="games-heading">
        <div className="games-heading">
          <h2 id="games-heading">挑一款游戏</h2>
          <MacaronButton tone="plain" className="tournament-button" onClick={onTournament}>
            <span aria-hidden="true">♕</span> 锦标赛模式
          </MacaronButton>
        </div>
        <div className="category-tabs" role="group" aria-label="游戏分类">
          {filters.map(([id, label]) => <MacaronButton key={id} data-category={id} aria-pressed={category === id}
            onClick={() => setCategory(id)}>
            {label} <span>{id === 'all' ? games.length : games.filter((game) => game.category === id).length}</span>
          </MacaronButton>)}
        </div>
        <div className="games-grid">
          {list.map((game) => {
            const values = optionsFor(game)
            const totals = stats[game.id]
            return <SketchCard className="game-card" key={game.id} data-category={game.category}>
              <div className="game-top">
                <span className="game-art" data-category={game.category}><GameIllustration id={game.id} /></span>
                <MacaronButton className="rule-button" aria-label={`${game.name}规则`} onClick={() => onRules(game)}>?</MacaronButton>
              </div>
              <div className="game-kicker"><span className="game-category">{categories[game.category]}</span><span>{game.duration}</span></div>
              <h3>{game.name}</h3>
              <p className="game-subtitle">{game.subtitle}</p>
              <ul className="game-tags">{game.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
              <p className="game-wins">胜场 <strong>P1 {totals.p1Wins}</strong> · <strong>P2 {totals.p2Wins}</strong>{settings.playMode === 'ai' && ` · AI ${totals.aiWins}`}</p>
              <div className="game-controls">
                {game.options.map(({ key, choices, label }) => <label className="field game-option" key={key}>
                  <span className="sr-only">{game.name}{label}</span>
                  <select value={values[key]} onChange={(event) => {
                    const value = event.target.value
                    setOverrides((previous) => ({ ...previous, [game.id]: { ...previous[game.id], [key]: value } }))
                  }}>{choices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}</select>
                </label>)}
                {game.id === 'gomoku' && <label className="check-option">
                  <input type="checkbox" checked={settings.gomokuConfirmPlacement}
                    onChange={(event) => onSettings({ gomokuConfirmPlacement: event.target.checked })} />
                  二次确认落子
                </label>}
                <MacaronButton className="start-button" aria-label={`开始对局 · ${game.name}`}
                  onClick={() => onStart({ game, options: values, mode: settings.playMode, difficulty: settings.aiDifficulty })}>
                  开始对局 <span aria-hidden="true">→</span>
                </MacaronButton>
              </div>
            </SketchCard>
          })}
        </div>
      </section>
    </div>
  </main>
}
