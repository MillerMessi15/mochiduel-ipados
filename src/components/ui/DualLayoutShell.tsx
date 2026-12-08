import type { ReactNode } from 'react'
import { postureLabels } from '../../data/personalization'
import type { LayoutPosture, Players } from '../../types'
import { MacaronButton } from './MacaronButton'
import { PlayerBadge } from './PlayerBadge'

export function DualLayoutShell({ posture, players, muted, modeLabel, onBack, onPosture, onMute, onRestart,
  onRules, scores = [0, 0], activePlayer = null, p1Extra, p2Extra, banner, extras, children }: {
  posture: LayoutPosture
  players: Players
  muted: boolean
  modeLabel: string
  onBack: () => void
  onPosture: () => void
  onMute: () => void
  onRestart: () => void
  onRules: (rotation: 0 | 180) => void
  scores?: readonly [number | string, number | string]
  activePlayer?: 'p1' | 'p2' | null
  p1Extra?: ReactNode
  p2Extra?: ReactNode
  banner?: ReactNode
  extras?: ReactNode
  children: ReactNode
}) {
  const facing = posture === 'face-to-face'
  return <main className="arena-shell" data-posture={posture} data-playing={Boolean(banner)}>
    <section className="arena-hud hud-p1" aria-label="P1 操作区">
      <PlayerBadge player={players[0]} label="P1" score={scores[0]} active={activePlayer === 'p1'} />
      {p1Extra}
    </section>
    <section className={`arena-hud hud-p2 ${facing ? 'rotate-p2' : ''}`} aria-label="P2 操作区">
      <PlayerBadge player={players[1]} label={modeLabel} score={scores[1]} active={activePlayer === 'p2'} />
      {p2Extra}
      {facing && <MacaronButton className="hud-rule" aria-label="P2 规则卡" onClick={() => onRules(180)}>?</MacaronButton>}
    </section>
    <div className={`arena-center${banner ? ' arena-center-playing' : ''}`}>
      {banner ? <><div className="arena-banner">{banner}</div><div className="arena-playfield">{children}</div></> : children}
    </div>
    <nav className="arena-utilities" aria-label="对局工具">
      <MacaronButton aria-label="返回大厅" onClick={onBack}><span aria-hidden="true">⌂</span><small>大厅</small></MacaronButton>
      <MacaronButton aria-label={`切换姿势，当前${postureLabels[posture]}`} onClick={onPosture}>
        <span aria-hidden="true">{facing ? '⇅' : '⇄'}</span><small>{postureLabels[posture]}</small>
      </MacaronButton>
      <MacaronButton aria-pressed={muted} aria-label="静音" onClick={onMute} tapSound={false}>
        <span aria-hidden="true">{muted ? '♩' : '♫'}</span><small>{muted ? '静音' : '音效'}</small>
      </MacaronButton>
      <MacaronButton aria-label="重开本局" onClick={onRestart}><span aria-hidden="true">↻</span><small>重开</small></MacaronButton>
      <MacaronButton aria-label="规则卡" onClick={() => onRules(0)}><span aria-hidden="true">?</span><small>规则</small></MacaronButton>
      {extras}
    </nav>
  </main>
}
