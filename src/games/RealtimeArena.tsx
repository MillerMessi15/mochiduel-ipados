import { useEffect, useState, type ReactNode } from 'react'
import { DualLayoutShell } from '../components/ui/DualLayoutShell'
import { GameResultOverlay } from '../components/ui/GameResultOverlay'
import { MacaronButton } from '../components/ui/MacaronButton'
import { difficultyLabels } from '../data/personalization'
import type { Side } from '../engines/board'
import type { PlayingGameProps } from './GameTable'

export function RealtimeArena({
  setup,
  shell,
  onFinish,
  seriesBanner,
  resultActions,
  winner,
  scores,
  subheading,
  statusText,
  summary,
  p1Zone,
  p2Zone,
}: PlayingGameProps & {
  winner: Side | null
  scores: readonly [number, number]
  subheading: string
  statusText: string
  summary: string
  p1Zone: ReactNode
  p2Zone: ReactNode
}) {
  const [dismissed, setDismissed] = useState(false)
  const { game, mode, difficulty } = setup
  const facing = shell.posture === 'face-to-face'

  useEffect(() => {
    if (winner) onFinish(winner)
  }, [winner, onFinish])

  return (
    <>
      <DualLayoutShell
        {...shell}
        scores={scores}
        activePlayer={null}
        banner={
          <header className="game-title">
            <div className="game-title-line">
              <h1>{game.name}</h1>
              <span>{seriesBanner ? `${seriesBanner} · ` : ''}{subheading} · {mode === 'ai' ? `人机 ${difficultyLabels[difficulty]}` : '双人同屏竞速'}</span>
            </div>
            <p role="status">{winner ? '本局结束' : statusText}</p>
          </header>
        }
        extras={
          winner ? (
            <MacaronButton aria-label="查看对局结果" onClick={() => setDismissed(false)}>
              <span aria-hidden="true">✦</span>
              <small>结果</small>
            </MacaronButton>
          ) : undefined
        }
      >
        <div className="realtime-split" data-posture={shell.posture}>
          <section
            className={`rt-zone rt-zone-p2${facing ? ' rotate-p2' : ''}`}
            data-theme={shell.players[1].colorThemeId}
            aria-label="P2 竞速操控区"
          >
            {p2Zone}
          </section>
          <div className="rt-divider" aria-hidden="true">
            <span>VS</span>
          </div>
          <section
            className="rt-zone rt-zone-p1"
            data-theme={shell.players[0].colorThemeId}
            aria-label="P1 竞速操控区"
          >
            {p1Zone}
          </section>
        </div>
      </DualLayoutShell>

      {winner && !dismissed && (
        <GameResultOverlay
          winner={winner}
          players={shell.players}
          mode={mode}
          gameName={game.name}
          summary={summary}
          primaryLabel={resultActions?.primaryLabel}
          secondaryLabel={resultActions?.secondaryLabel}
          onClose={() => setDismissed(true)}
          onRestart={resultActions?.onPrimary ?? shell.onRestart}
          onBack={resultActions?.onSecondary ?? shell.onBack}
        />
      )}
    </>
  )
}
