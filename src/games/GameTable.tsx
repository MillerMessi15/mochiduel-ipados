import { useEffect, useState, type ComponentProps, type ReactNode } from 'react'
import { DualLayoutShell } from '../components/ui/DualLayoutShell'
import { GameResultOverlay } from '../components/ui/GameResultOverlay'
import { MacaronButton } from '../components/ui/MacaronButton'
import type { BoardWinner, Side } from '../engines/board'
import { difficultyLabels } from '../data/personalization'
import type { MatchSetup } from '../types'

type TableShell = Omit<ComponentProps<typeof DualLayoutShell>, 'children' | 'scores' | 'activePlayer' | 'p1Extra' | 'p2Extra' | 'extras' | 'banner'>

export interface ResultActionsConfig {
  primaryLabel: string
  onPrimary: () => void
  secondaryLabel?: string
  onSecondary?: () => void
}

export interface PlayingGameProps {
  setup: MatchSetup
  shell: TableShell
  onFinish: (winner: NonNullable<BoardWinner>) => void
  seriesBanner?: string
  resultActions?: ResultActionsConfig
}

export function GameTable({ setup, shell, onFinish, seriesBanner, resultActions, winner, turn, summary, canUndo, onUndo,
  scores, p1Extra, p2Extra, controls, notice, subheading, children }: PlayingGameProps & {
  winner: BoardWinner
  turn: Side
  summary: string
  canUndo: boolean
  onUndo: () => void
  scores: readonly [number | string, number | string]
  p1Extra?: ReactNode
  p2Extra?: ReactNode
  controls?: ReactNode
  notice?: string
  subheading: string
  children: ReactNode
}) {
  const [dismissed, setDismissed] = useState(false)
  const { game, mode, difficulty } = setup
  const turnLabel = shell.players[turn === 'p1' ? 0 : 1].nickname
  const status = winner ? '本局结束' : notice ?? (mode === 'ai' && turn === 'p2' ? 'AI 思考中…' : `轮到 ${turnLabel}`)

  useEffect(() => {
    if (winner) onFinish(winner)
  }, [winner, onFinish])

  return <>
    <DualLayoutShell {...shell} scores={scores} activePlayer={winner ? null : turn} p1Extra={p1Extra} p2Extra={p2Extra}
      banner={<header className="game-title">
        <div className="game-title-line"><h1>{game.name}</h1><span>{seriesBanner ? `${seriesBanner} · ` : ''}{subheading} · {mode === 'ai' ? `人机 ${difficultyLabels[difficulty]}` : '双人对战'}</span></div>
        <p role="status" data-notice={Boolean(notice)}>{status}</p>
      </header>}
      extras={<>
        <MacaronButton aria-label="悔棋" disabled={!canUndo || Boolean(winner)} onClick={onUndo}>
          <span aria-hidden="true">↶</span><small>悔棋</small>
        </MacaronButton>
        {controls}
        {winner && <MacaronButton aria-label="查看对局结果" onClick={() => setDismissed(false)}>
          <span aria-hidden="true">✦</span><small>结果</small>
        </MacaronButton>}
      </>}>
      {children}
    </DualLayoutShell>
    {winner && !dismissed && <GameResultOverlay winner={winner} players={shell.players} mode={mode}
      gameName={game.name} summary={summary}
      primaryLabel={resultActions?.primaryLabel}
      secondaryLabel={resultActions?.secondaryLabel}
      onClose={() => setDismissed(true)}
      onRestart={resultActions?.onPrimary ?? shell.onRestart}
      onBack={resultActions?.onSecondary ?? shell.onBack} />}
  </>
}
