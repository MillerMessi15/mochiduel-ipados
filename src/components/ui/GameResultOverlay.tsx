import { themes } from '../../data/personalization'
import type { Players, PlayMode } from '../../types'
import type { BoardWinner } from '../../engines/board'
import { MacaronButton } from './MacaronButton'
import { MascotAvatar } from './MascotAvatar'
import { ModalFrame } from './ModalFrame'

export function GameResultOverlay({
  winner,
  players,
  mode,
  gameName,
  summary,
  primaryLabel = '再来一局',
  secondaryLabel = '返回大厅',
  onClose,
  onRestart,
  onBack,
}: {
  winner: NonNullable<BoardWinner>
  players: Players
  mode: PlayMode
  gameName: string
  summary: string
  primaryLabel?: string
  secondaryLabel?: string
  onClose: () => void
  onRestart: () => void
  onBack: () => void
}) {
  const celebrated = winner === 'draw' ? players : [players[winner === 'p1' ? 0 : 1]]
  const title = winner === 'draw' ? '握手言和'
    : mode === 'ai' ? winner === 'p1' ? '你赢啦！' : '麻薯 AI 获胜'
      : `${celebrated[0].nickname}获胜！`

  return <ModalFrame titleId="result-title" onClose={onClose}>
    <div className="game-result">
      <p className="result-game">{gameName} · 本局结束</p>
      <div className="result-art">
        <svg className="result-confetti" viewBox="0 0 344 142" fill="none" aria-hidden="true" strokeWidth="3.2" strokeLinecap="round">
          <path d="m28 71 11-8M47 25l8 7m24 84-2 11m211-77 9-10m19 31 10 1m-60 38 8 13" stroke="#C9456E" />
          <path d="M15 97q27-5 30 21m225-95q28-12 26 8" stroke="#26968E" />
          <path d="m92 20 3 7 7 3-7 3-3 7-3-7-7-3 7-3zm146 93 3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#FFD166" stroke="#43384D" strokeWidth="1.8" />
          <path d="m63 52 6-8m237 51-1 10m-42-68-8 3M107 95l-9 8" stroke="#6D51C7" />
        </svg>
        {celebrated.map((player) => <div className="result-mascot" key={player.colorThemeId} data-theme={player.colorThemeId}>
          <MascotAvatar mascot={player.mascotId} decorative />
          <span>{themes[player.colorThemeId].shape} {player.nickname}</span>
        </div>)}
      </div>
      <h2 id="result-title">{title}</h2>
      <p className="result-summary">{summary}</p>
      <div className="result-actions">
        <MacaronButton onClick={onBack}>{secondaryLabel}</MacaronButton>
        <MacaronButton tone="pink" onClick={onRestart}>{primaryLabel}</MacaronButton>
      </div>
    </div>
  </ModalFrame>
}
