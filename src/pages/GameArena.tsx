import { useCallback, useRef, useState, type ComponentProps } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { difficultyLabels, modeLabels } from '../data/personalization'
import type { BoardWinner } from '../engines/board'
import { ChessGame } from '../games/chess/ChessGame'
import { DotsAndBoxesGame } from '../games/dotsAndBoxes/DotsAndBoxesGame'
import { GobbletGame } from '../games/gobblet/GobbletGame'
import { GomokuGame } from '../games/gomoku/GomokuGame'
import { MirrorMemoryGame } from '../games/mirrorMemory/MirrorMemoryGame'
import { QuoridorGame } from '../games/quoridor/QuoridorGame'
import { ReversiGame } from '../games/reversi/ReversiGame'
import { StroopGame } from '../games/stroop/StroopGame'
import { TargetSumGame } from '../games/targetSum/TargetSumGame'
import { XiangqiGame } from '../games/xiangqi/XiangqiGame'
import type { AppSettings, MatchRecord, MatchSetup, PersistedState } from '../types'
import { DualLayoutShell } from '../components/ui/DualLayoutShell'
import { GameIllustration } from '../components/ui/GameIllustration'
import { RuleModal } from '../components/ui/RuleModal'
import { SketchCard } from '../components/ui/SketchCard'

function newRoundId() {
  return Array.from(globalThis.crypto.getRandomValues(new Uint32Array(4)), (word) => word.toString(16).padStart(8, '0')).join('')
}

export interface ArenaTournamentProps {
  readonly seriesLabel: string
  readonly onCompleteMatch: (winner: NonNullable<BoardWinner>) => void
}

export function GameArena({ setup, state, onSettings, onBack, onRecordMatch, tournament }: {
  setup: MatchSetup
  state: PersistedState
  onSettings: (settings: Partial<AppSettings>) => void
  onBack: () => void
  onRecordMatch: (record: MatchRecord) => void
  tournament?: ArenaTournamentProps
}) {
  const { game, options, mode, difficulty } = setup
  const [ruleRotation, setRuleRotation] = useState<0 | 180 | null>(null)
  const [roundId, setRoundId] = useState(newRoundId)
  const [placeholderRestarts, setPlaceholderRestarts] = useState(0)
  const [lastWinner, setLastWinner] = useState<NonNullable<BoardWinner> | null>(null)
  const recordedRound = useRef<string | null>(null)
  const { posture, muted } = state.settings

  const onFinish = useCallback((winner: NonNullable<BoardWinner>) => {
    if (recordedRound.current === roundId) return
    recordedRound.current = roundId
    setRuleRotation(null)
    setLastWinner(winner)
    onRecordMatch({
      id: roundId,
      gameId: game.id,
      mode,
      playedAt: new Date().toISOString(),
      winner: mode === 'ai' && winner === 'p2' ? 'ai' : winner,
      tournament: Boolean(tournament),
    })
    void soundEngine.play(winner === 'draw' ? 'turn' : 'win')
  }, [game.id, mode, onRecordMatch, roundId, tournament])

  const shell: Omit<ComponentProps<typeof DualLayoutShell>, 'children'> = {
    posture,
    players: mode === 'ai' ? [state.players[0], { ...state.players[1], nickname: '麻薯 AI' }] : state.players,
    muted,
    modeLabel: mode === 'ai' ? 'AI' : 'P2',
    onBack,
    onRules: setRuleRotation,
    onPosture: () => onSettings({ posture: posture === 'face-to-face' ? 'side-by-side' : 'face-to-face' }),
    onMute: () => onSettings({ muted: !muted }),
    onRestart: () => {
      setLastWinner(null)
      setRoundId(newRoundId())
      setPlaceholderRestarts((c) => c + 1)
    },
  }

  const gameProps = {
    setup,
    shell,
    onFinish,
    seriesBanner: tournament?.seriesLabel,
    resultActions: tournament && lastWinner
      ? {
          primaryLabel: lastWinner === 'draw' ? '重赛本场 →' : '继续锦标赛 →',
          onPrimary: () => tournament.onCompleteMatch(lastWinner),
          secondaryLabel: '退出锦标赛',
          onSecondary: onBack,
        }
      : undefined,
  }

  const details = game.options.map(({ key, label, choices }) => [
    label, choices.find((choice) => choice.value === options[key])?.label ?? options[key],
  ])

  return <>
    {game.id === 'gomoku' ? <GomokuGame key={roundId} {...gameProps} />
      : game.id === 'reversi' ? <ReversiGame key={roundId} {...gameProps} />
      : game.id === 'xiangqi' ? <XiangqiGame key={roundId} {...gameProps} />
      : game.id === 'chess' ? <ChessGame key={roundId} {...gameProps} />
      : game.id === 'gobblet' ? <GobbletGame key={roundId} {...gameProps} />
      : game.id === 'quoridor' ? <QuoridorGame key={roundId} {...gameProps} />
      : game.id === 'dots-and-boxes' ? <DotsAndBoxesGame key={roundId} {...gameProps} />
      : game.id === 'stroop' ? <StroopGame key={roundId} {...gameProps} />
      : game.id === 'mirror-memory' ? <MirrorMemoryGame key={roundId} {...gameProps} />
      : game.id === 'target-sum' ? <TargetSumGame key={roundId} {...gameProps} />
      : <DualLayoutShell {...shell}>
        <SketchCard className="arena-stage" tone="cream" key={placeholderRestarts}>
          <span className="game-art" data-category={game.category}><GameIllustration id={game.id} /></span>
          <h1>{game.name}</h1>
          <p className="arena-mode">{modeLabels[mode]}{mode === 'ai' && ` · ${difficultyLabels[difficulty]}`}</p>
          {details.length > 0 && <dl className="arena-options">{details.map(([label, value]) => <div key={label}>
            <dt>{label}</dt><dd>{value}</dd>
          </div>)}</dl>}
          <p className="phase-message"><strong>游戏引擎待接入</strong><span>后续阶段将上线</span></p>
        </SketchCard>
      </DualLayoutShell>}
    {ruleRotation !== null && <RuleModal game={game} rotation={ruleRotation} onClose={() => setRuleRotation(null)} />}
  </>
}
