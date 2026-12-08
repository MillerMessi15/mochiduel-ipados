import { useCallback, useMemo, useRef, useState } from 'react'
import { soundEngine } from '../../audio/soundEngine'
import { MascotAvatar } from '../../components/ui/MascotAvatar'
import { themes } from '../../data/personalization'
import { chooseDotsMove } from '../../engines/dotsAndBoxes/ai'
import {
  boxIndex,
  createDotsAndBoxes,
  hEdgeIndex,
  playDotsAndBoxes,
  undoDotsTurn,
  vEdgeIndex,
} from '../../engines/dotsAndBoxes/engine'
import type { DotsBoxSize, DotsMove } from '../../engines/dotsAndBoxes/types'
import { GameTable, type PlayingGameProps } from '../GameTable'
import type { AiRequest } from '../boardAiWorker'
import { useBoardAi } from '../useBoardAi'

export function DotsAndBoxesGame(props: PlayingGameProps) {
  const { setup, shell } = props
  const { mode, difficulty, options } = setup
  const boxSize: DotsBoxSize = options.boardSize === '5' ? 5 : 4
  const [state, setState] = useState(() => createDotsAndBoxes(boxSize))
  const current = useRef(state)

  const { hEdges, vEdges, boxes, scores, turn, moveCount, lastMove, lastClosedBoxes, winner } = state
  const aiTurn = mode === 'ai' && turn === 'p2' && !winner
  const lastClosedSet = useMemo(() => new Set(lastClosedBoxes), [lastClosedBoxes])

  const applyMove = useCallback((move: DotsMove) => {
    if (current.current !== state) return
    const next = playDotsAndBoxes(state, move)
    if (next === state) return
    current.current = next
    setState(next)
    void soundEngine.play(next.lastClosedBoxes.length > 0 ? 'box' : 'place')
  }, [state])

  const request = useMemo<AiRequest | null>(() => aiTurn ? {
    game: 'dots-and-boxes',
    difficulty,
    position: { boxSize, hEdges, vEdges, boxes, scores, turn, moveCount, lastMove, lastClosedBoxes, winner },
  } : null, [aiTurn, difficulty, boxSize, hEdges, vEdges, boxes, scores, turn, moveCount, lastMove, lastClosedBoxes, winner])

  const fallback = useCallback(() => chooseDotsMove(state, 'easy'), [state])
  useBoardAi<DotsMove>(request, applyMove, fallback)

  function handleEdgeTap(move: DotsMove) {
    if (current.current !== state || aiTurn || winner) return
    applyMove(move)
  }

  function undo() {
    const next = undoDotsTurn(current.current, mode)
    current.current = next
    setState(next)
    void soundEngine.play('tap')
  }

  const canUndo = mode === 'pvp' ? moveCount > 0 : state.history.some((entry) => entry.turn === 'p1')
  const totalTracks = boxSize * 2 + 1
  const trackTemplate = Array.from({ length: totalTracks }, (_, idx) => (idx % 2 === 0 ? '20px' : '1fr')).join(' ')
  const notice = !winner && lastClosedBoxes.length > 0
    ? `${shell.players[turn === 'p1' ? 0 : 1].nickname}封格得 ${lastClosedBoxes.length} 分，继续连线！`
    : undefined

  return (
    <GameTable
      {...props}
      turn={turn}
      winner={winner}
      scores={scores}
      summary={`比分 ${scores[0]} : ${scores[1]} · 共 ${moveCount} 笔`}
      subheading={`${boxSize}×${boxSize} 格`}
      canUndo={canUndo}
      onUndo={undo}
      notice={notice}
    >
      <div className="game-board-frame dots-board" data-game="dots-and-boxes">
        <div
          className="dots-matrix"
          style={{ gridTemplateColumns: trackTemplate, gridTemplateRows: trackTemplate }}
          role="grid"
          aria-label="点格棋棋盘"
        >
          {Array.from({ length: totalTracks }, (_, gr) =>
            Array.from({ length: totalTracks }, (_, gc) => {
              const evenR = gr % 2 === 0
              const evenC = gc % 2 === 0
              const row = Math.floor(gr / 2)
              const col = Math.floor(gc / 2)

              if (evenR && evenC) {
                return <span key={`${gr}-${gc}`} className="dots-peg" aria-hidden="true" />
              }

              if (evenR && !evenC) {
                const owner = hEdges[hEdgeIndex(boxSize, row, col)]
                const isLast = lastMove?.kind === 'h' && lastMove.row === row && lastMove.col === col
                const themeId = owner ? shell.players[owner === 'p1' ? 0 : 1].colorThemeId : shell.players[turn === 'p1' ? 0 : 1].colorThemeId
                return (
                  <button
                    key={`${gr}-${gc}`}
                    type="button"
                    className="dots-edge dots-edge-h"
                    data-claimed={Boolean(owner)}
                    data-last={isLast}
                    data-theme={themeId}
                    disabled={Boolean(owner) || aiTurn || Boolean(winner)}
                    aria-label={`横边 (${row + 1},${col + 1})`}
                    onClick={() => handleEdgeTap({ kind: 'h', row, col })}
                  >
                    <span className="dots-line" aria-hidden="true" />
                  </button>
                )
              }

              if (!evenR && evenC) {
                const owner = vEdges[vEdgeIndex(boxSize, row, col)]
                const isLast = lastMove?.kind === 'v' && lastMove.row === row && lastMove.col === col
                const themeId = owner ? shell.players[owner === 'p1' ? 0 : 1].colorThemeId : shell.players[turn === 'p1' ? 0 : 1].colorThemeId
                return (
                  <button
                    key={`${gr}-${gc}`}
                    type="button"
                    className="dots-edge dots-edge-v"
                    data-claimed={Boolean(owner)}
                    data-last={isLast}
                    data-theme={themeId}
                    disabled={Boolean(owner) || aiTurn || Boolean(winner)}
                    aria-label={`竖边 (${row + 1},${col + 1})`}
                    onClick={() => handleEdgeTap({ kind: 'v', row, col })}
                  >
                    <span className="dots-line" aria-hidden="true" />
                  </button>
                )
              }

              const bIdx = boxIndex(boxSize, row, col)
              const boxOwner = boxes[bIdx]
              const boxTheme = boxOwner ? shell.players[boxOwner === 'p1' ? 0 : 1].colorThemeId : undefined
              const justClosed = lastClosedSet.has(bIdx)
              return (
                <div
                  key={`${gr}-${gc}`}
                  className="dots-box"
                  data-owned={Boolean(boxOwner)}
                  data-just-closed={justClosed}
                  data-theme={boxTheme}
                >
                  {boxOwner && (
                    <span className="dots-stamp" aria-label={`${shell.players[boxOwner === 'p1' ? 0 : 1].nickname}占领`}>
                      <MascotAvatar mascot={shell.players[boxOwner === 'p1' ? 0 : 1].mascotId} decorative />
                      <small>{themes[boxTheme!].shape}</small>
                    </span>
                  )}
                </div>
              )
            }),
          )}
        </div>
      </div>
    </GameTable>
  )
}
