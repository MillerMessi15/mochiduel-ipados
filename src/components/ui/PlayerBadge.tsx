import { themes } from '../../data/personalization'
import type { PlayerProfile } from '../../types'
import { MacaronButton } from './MacaronButton'
import { MascotAvatar } from './MascotAvatar'

export function PlayerBadge({ player, label, onClick, score, active = false }: {
  player: PlayerProfile
  label: string
  onClick?: () => void
  score?: number | string
  active?: boolean
}) {
  const contents = <>
    <MascotAvatar className="player-avatar" mascot={player.mascotId} />
    {active && <span className="player-turn">当前执子</span>}
    <span className="player-copy"><small>{label} <span aria-hidden="true">{themes[player.colorThemeId].shape}</span></small>
      <strong>{player.nickname}</strong></span>
    {score === undefined ? <span className="player-edit" aria-hidden="true">✎</span> : <span className="player-score">{score}</span>}
  </>
  return onClick
    ? <MacaronButton data-theme={player.colorThemeId} className="player-badge" aria-label={`编辑 ${label} ${player.nickname}`} onClick={onClick}>{contents}</MacaronButton>
    : <div data-theme={player.colorThemeId} className="player-badge" data-active={active}>{contents}</div>
}
