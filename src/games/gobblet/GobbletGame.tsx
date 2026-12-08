import { useCallback, useMemo, useRef, useState } from 'react'
import { soundEngine } from '../../audio/soundEngine'
import { themes } from '../../data/personalization'
import type { Side } from '../../engines/board'
import { chooseGobbletMove } from '../../engines/gobblet/ai'
import {
  createGobblet,
  isValidGobbletMove,
  playGobblet,
  topPiece,
  undoGobbletTurn,
} from '../../engines/gobblet/engine'
import type { GobbletMove, GobbletSize } from '../../engines/gobblet/types'
import { GameTable, type PlayingGameProps } from '../GameTable'
import type { AiRequest } from '../boardAiWorker'
import { useBoardAi } from '../useBoardAi'

type Selection =
  | { kind: 'reserve'; side: Side; size: GobbletSize }
  | { kind: 'board'; from: number; size: GobbletSize }
  | null

const SIZE_LABELS: Record<GobbletSize, string> = { 1: '小', 2: '中', 3: '大' }

function MochiGobblet({
  side,
  size,
  themeId,
  stackDepth = 1,
  selected = false,
  isLast = false,
}: {
  side: Side
  size: GobbletSize
  themeId: string
  stackDepth?: number
  selected?: boolean
  isLast?: boolean
}) {
  return (
    <span
      className="gobblet-mochi"
      data-side={side}
      data-size={size}
      data-theme={themeId}
      data-selected={selected}
      data-last={isLast}
    >
      <span className="gobblet-face" aria-hidden="true">
        <span className="gobblet-eyes">• ◡ •</span>
      </span>
      <span className="gobblet-mark" aria-hidden="true">{themes[themeId as keyof typeof themes].shape}</span>
      {stackDepth > 1 && <span className="gobblet-stack-badge">×{stackDepth}</span>}
    </span>
  )
}

export function GobbletGame(props: PlayingGameProps) {
  const { setup, shell } = props
  const { mode, difficulty } = setup
  const [state, setState] = useState(createGobblet)
  const current = useRef(state)
  const [selection, setSelection] = useState<Selection>(null)

  const { cells, reserves, turn, moveCount, lastMove, winner, winningLine, endReason, positionCounts } = state
  const aiTurn = mode === 'ai' && turn === 'p2' && !winner
  const winSet = useMemo(() => new Set(winningLine), [winningLine])

  const applyMove = useCallback((move: GobbletMove) => {
    if (current.current !== state) return
    const hadPiece = state.cells[move.to].length > 0
    const next = playGobblet(state, move)
    if (next === state) return
    current.current = next
    setState(next)
    setSelection(null)
    void soundEngine.play(hadPiece ? 'eat' : 'place')
  }, [state])

  const request = useMemo<AiRequest | null>(() => aiTurn ? {
    game: 'gobblet',
    difficulty,
    position: { cells, reserves, turn, moveCount, lastMove, winner, winningLine, endReason, positionCounts },
  } : null, [aiTurn, difficulty, cells, reserves, turn, moveCount, lastMove, winner, winningLine, endReason, positionCounts])

  const fallback = useCallback(() => chooseGobbletMove(state, 'easy'), [state])
  useBoardAi<GobbletMove>(request, applyMove, fallback)

  function canTargetCell(idx: number): boolean {
    if (!selection || aiTurn || winner) return false
    const move: GobbletMove =
      selection.kind === 'reserve'
        ? { kind: 'place', size: selection.size, to: idx }
        : { kind: 'move', from: selection.from, to: idx }
    return isValidGobbletMove(state, move)
  }

  function handleReserveTap(side: Side, size: GobbletSize) {
    if (current.current !== state || aiTurn || winner || side !== turn) return
    if (reserves[side][size] <= 0) return
    const same = selection?.kind === 'reserve' && selection.side === side && selection.size === size
    setSelection(same ? null : { kind: 'reserve', side, size })
    void soundEngine.play('tap')
  }

  function handleCellTap(idx: number) {
    if (current.current !== state || aiTurn || winner) return
    if (selection && canTargetCell(idx)) {
      const move: GobbletMove =
        selection.kind === 'reserve'
          ? { kind: 'place', size: selection.size, to: idx }
          : { kind: 'move', from: selection.from, to: idx }
      applyMove(move)
      return
    }
    const top = topPiece(cells[idx])
    if (top && top.side === turn) {
      const same = selection?.kind === 'board' && selection.from === idx
      setSelection(same ? null : { kind: 'board', from: idx, size: top.size })
      void soundEngine.play('tap')
    } else if (selection) {
      setSelection(null)
    }
  }

  function undo() {
    const next = undoGobbletTurn(current.current, mode)
    current.current = next
    setState(next)
    setSelection(null)
    void soundEngine.play('tap')
  }

  const p1Remain = reserves.p1[1] + reserves.p1[2] + reserves.p1[3]
  const p2Remain = reserves.p2[1] + reserves.p2[2] + reserves.p2[3]
  const canUndo = mode === 'pvp' ? moveCount > 0 : state.history.some((entry) => entry.turn === 'p1')

  const renderDock = (side: Side) => {
    const themeId = shell.players[side === 'p1' ? 0 : 1].colorThemeId
    const isMyTurn = !winner && !aiTurn && turn === side
    return (
      <div className="gobblet-dock" aria-label={`${side === 'p1' ? 'P1' : 'P2'} 备用麻薯`}>
        {([3, 2, 1] as const).map((size) => {
          const count = reserves[side][size]
          const isSelected = selection?.kind === 'reserve' && selection.side === side && selection.size === size
          return (
            <button
              key={size}
              type="button"
              className="gobblet-dock-btn"
              data-theme={themeId}
              data-selected={isSelected}
              disabled={!isMyTurn || count <= 0}
              aria-label={`${SIZE_LABELS[size]}麻薯 剩余${count}`}
              onClick={() => handleReserveTap(side, size)}
            >
              <MochiGobblet side={side} size={size} themeId={themeId} selected={isSelected} />
              <span className="gobblet-count">×{count}</span>
            </button>
          )
        })}
      </div>
    )
  }

  const endSummary =
    endReason === 'uncover-loss'
      ? `揭露对手三连 · 共 ${moveCount} 手`
      : endReason === 'repetition'
        ? `三次重复局面和棋 · 共 ${moveCount} 手`
        : `三连获胜 · 共 ${moveCount} 手`

  const notice = !winner && selection
    ? `已选${SIZE_LABELS[selection.size]}麻薯，点击空格或更小棋子落子`
    : undefined

  return (
    <GameTable
      {...props}
      turn={turn}
      winner={winner}
      scores={[p1Remain, p2Remain]}
      summary={endSummary}
      subheading="3×3 套娃"
      canUndo={canUndo}
      onUndo={undo}
      notice={notice}
      p1Extra={renderDock('p1')}
      p2Extra={mode === 'pvp' ? renderDock('p2') : undefined}
    >
      <div className="game-board-frame gobblet-board" data-game="gobblet">
        <div className="gobblet-grid" role="grid" aria-label="套娃井字棋棋盘">
          {cells.map((stack, idx) => {
            const top = topPiece(stack)
            const targetable = canTargetCell(idx)
            const isSelected = selection?.kind === 'board' && selection.from === idx
            const isWinCell = winSet.has(idx)
            const isLast = lastMove?.to === idx
            const themeId = top ? shell.players[top.side === 'p1' ? 0 : 1].colorThemeId : undefined

            return (
              <button
                key={idx}
                type="button"
                className="gobblet-cell"
                data-target={targetable}
                data-selected={isSelected}
                data-win={isWinCell}
                aria-label={
                  top
                    ? `格子 ${idx + 1}，${shell.players[top.side === 'p1' ? 0 : 1].nickname}的${SIZE_LABELS[top.size]}麻薯`
                    : `空格 ${idx + 1}`
                }
                onClick={() => handleCellTap(idx)}
              >
                {top && (
                  <MochiGobblet
                    side={top.side}
                    size={top.size}
                    themeId={themeId!}
                    stackDepth={stack.length}
                    selected={isSelected}
                    isLast={isLast}
                  />
                )}
                {targetable && (
                  <span
                    className="gobblet-target-ring"
                    data-theme={shell.players[turn === 'p1' ? 0 : 1].colorThemeId}
                    aria-hidden="true"
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>
    </GameTable>
  )
}
