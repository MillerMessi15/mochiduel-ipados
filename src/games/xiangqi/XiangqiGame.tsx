import { useCallback, useMemo, useRef, useState } from 'react'
import { soundEngine } from '../../audio/soundEngine'
import { MacaronButton } from '../../components/ui/MacaronButton'
import { themes } from '../../data/personalization'
import { chooseXiangqiMove } from '../../engines/xiangqi/ai'
import {
  XIANGQI_COLS,
  XIANGQI_ROWS,
  agreeXiangqiDraw,
  createXiangqi,
  legalXiangqiMoves,
  playXiangqi,
  undoXiangqiTurn,
  xiangqiCoords,
  xiangqiIndex,
} from '../../engines/xiangqi/engine'
import type { XiangqiMove, XiangqiPiece, XiangqiPieceType } from '../../engines/xiangqi/types'
import { GameTable, type PlayingGameProps } from '../GameTable'
import type { AiRequest } from '../boardAiWorker'
import { useBoardAi } from '../useBoardAi'

const PIECE_CHAR_P1: Record<XiangqiPieceType, string> = {
  general: '帅',
  advisor: '仕',
  elephant: '相',
  horse: '马',
  chariot: '车',
  cannon: '炮',
  soldier: '兵',
}

const PIECE_CHAR_P2: Record<XiangqiPieceType, string> = {
  general: '将',
  advisor: '士',
  elephant: '象',
  horse: '馬',
  chariot: '車',
  cannon: '砲',
  soldier: '卒',
}

function pieceLabel(piece: XiangqiPiece): string {
  return piece.side === 'p1' ? PIECE_CHAR_P1[piece.type] : PIECE_CHAR_P2[piece.type]
}

export function XiangqiGame(props: PlayingGameProps) {
  const { setup, shell } = props
  const { mode, difficulty } = setup
  const [state, setState] = useState(createXiangqi)
  const current = useRef(state)
  const [selected, setSelected] = useState<number | null>(null)
  const [drawOffer, setDrawOffer] = useState<'p1' | 'p2' | null>(null)
  const { board, turn, moveCount, lastMove, inCheck, winner, endReason, captured } = state
  const aiTurn = mode === 'ai' && turn === 'p2' && !winner
  const facing = shell.posture === 'face-to-face'

  const legalForSelected = useMemo(
    () => (selected !== null && !aiTurn && !winner ? legalXiangqiMoves(state, selected) : []),
    [aiTurn, selected, state, winner],
  )
  const legalTargets = useMemo(() => new Set(legalForSelected.map((m) => m.to)), [legalForSelected])

  const applyMove = useCallback((move: XiangqiMove) => {
    if (current.current !== state) return
    const hadTarget = state.board[move.to] !== null
    const next = playXiangqi(state, move)
    if (next === state) return
    current.current = next
    setState(next)
    setSelected(null)
    setDrawOffer(null)
    if (next.inCheck && !next.winner) void soundEngine.play('check')
    else void soundEngine.play(hadTarget ? 'capture' : 'place')
  }, [state])

  const request = useMemo<AiRequest | null>(() => aiTurn ? {
    game: 'xiangqi',
    difficulty,
    position: { board, turn, moveCount, lastMove, inCheck, winner, endReason, captured },
  } : null, [aiTurn, difficulty, board, turn, moveCount, lastMove, inCheck, winner, endReason, captured])

  const fallback = useCallback(() => chooseXiangqiMove(state, 'easy'), [state])
  useBoardAi<XiangqiMove>(request, applyMove, fallback)

  function handleSquareTap(sq: number) {
    if (current.current !== state || aiTurn || winner) return
    if (selected !== null && legalTargets.has(sq)) {
      applyMove({ from: selected, to: sq })
      return
    }
    const piece = board[sq]
    if (piece && piece.side === turn) {
      setSelected(selected === sq ? null : sq)
      void soundEngine.play('tap')
    } else if (selected !== null) {
      setSelected(null)
    }
  }

  function undo() {
    const next = undoXiangqiTurn(current.current, mode)
    current.current = next
    setState(next)
    setSelected(null)
    setDrawOffer(null)
    void soundEngine.play('tap')
  }

  function handleDrawOffer() {
    if (winner || aiTurn) return
    if (mode === 'ai') return
    if (drawOffer === null) {
      setDrawOffer(turn)
      void soundEngine.play('tap')
    } else if (drawOffer === turn) {
      setDrawOffer(null)
    } else {
      const next = agreeXiangqiDraw(current.current)
      current.current = next
      setState(next)
      setDrawOffer(null)
      void soundEngine.play('turn')
    }
  }

  const p1Remain = board.filter((p) => p?.side === 'p1').length
  const p2Remain = board.filter((p) => p?.side === 'p2').length
  const canUndo = mode === 'pvp' ? moveCount > 0 : state.history.some((entry) => entry.turn === 'p1')
  const reasonLabel = endReason === 'checkmate'
    ? '绝杀'
    : endReason === 'stalemate'
      ? '困毙'
      : endReason === 'agreement'
        ? '双方和棋'
        : ''

  const notice = winner
    ? undefined
    : drawOffer
      ? `${shell.players[drawOffer === 'p1' ? 0 : 1].nickname}提和，点「同意和棋」或继续走棋`
      : inCheck
        ? '将军！请应将'
        : undefined

  const renderCaptured = (items: readonly XiangqiPieceType[], ownerSide: 'p1' | 'p2') =>
    items.length > 0 ? (
      <div className="captured-tray" aria-label="已吃棋子">
        {items.slice(-8).map((t, i) => (
          <span key={`${t}-${i}`} className="captured-chip">
            {ownerSide === 'p1' ? PIECE_CHAR_P2[t] : PIECE_CHAR_P1[t]}
          </span>
        ))}
        {items.length > 8 && <span className="captured-more">+{items.length - 8}</span>}
      </div>
    ) : undefined

  const drawControl = mode === 'pvp' ? (
    <MacaronButton
      aria-label={drawOffer && drawOffer !== turn ? '同意和棋' : '提和'}
      aria-pressed={drawOffer !== null}
      disabled={Boolean(winner)}
      onClick={handleDrawOffer}
    >
      <span aria-hidden="true">🤝</span>
      <small>{drawOffer && drawOffer !== turn ? '同意和棋' : drawOffer === turn ? '取消提和' : '提和'}</small>
    </MacaronButton>
  ) : undefined

  return (
    <GameTable
      {...props}
      turn={turn}
      winner={winner}
      scores={[p1Remain, p2Remain]}
      summary={`${reasonLabel ? `${reasonLabel} · ` : ''}共 ${moveCount} 手`}
      subheading="9×10"
      canUndo={canUndo}
      onUndo={undo}
      notice={notice}
      p1Extra={renderCaptured(captured.p1, 'p1')}
      p2Extra={renderCaptured(captured.p2, 'p2')}
      controls={drawControl}
    >
      <div className="xiangqi-board-frame" data-game="xiangqi">
        <svg viewBox="0 0 9 10" className="xiangqi-gridlines" aria-hidden="true">
          {/* Outer frame */}
          <rect x=".46" y=".46" width="8.08" height="9.08" rx=".06" className="xq-outer" />
          {/* Horizontal lines */}
          {Array.from({ length: XIANGQI_ROWS }, (_, r) => (
            <line key={`h-${r}`} x1=".5" y1={r + 0.5} x2="8.5" y2={r + 0.5} />
          ))}
          {/* Top half & bottom half vertical lines (columns 1..7 split at river) */}
          {Array.from({ length: XIANGQI_COLS }, (_, c) =>
            c === 0 || c === 8 ? (
              <line key={`v-${c}`} x1={c + 0.5} y1=".5" x2={c + 0.5} y2="9.5" />
            ) : (
              <g key={`v-${c}`}>
                <line x1={c + 0.5} y1=".5" x2={c + 0.5} y2="4.5" />
                <line x1={c + 0.5} y1="5.5" x2={c + 0.5} y2="9.5" />
              </g>
            ),
          )}
          {/* Palaces */}
          <line x1="3.5" y1=".5" x2="5.5" y2="2.5" />
          <line x1="5.5" y1=".5" x2="3.5" y2="2.5" />
          <line x1="3.5" y1="7.5" x2="5.5" y2="9.5" />
          <line x1="5.5" y1="7.5" x2="3.5" y2="9.5" />
          {/* River text */}
          <text x="2.5" y="5.17" className="xq-river">楚河</text>
          <text x="6.5" y="5.17" className="xq-river">汉界</text>
          {/* Star position dots */}
          {[
            [2, 1], [2, 7], [7, 1], [7, 7],
            [3, 0], [3, 2], [3, 4], [3, 6], [3, 8],
            [6, 0], [6, 2], [6, 4], [6, 6], [6, 8],
          ].map(([r, c]) => (
            <circle key={`star-${r}-${c}`} cx={c + 0.5} cy={r + 0.5} r=".065" className="xq-star" />
          ))}
        </svg>

        <div className="xiangqi-grid" role="grid" aria-label="中国象棋棋盘">
          {Array.from({ length: XIANGQI_ROWS }, (_, row) => (
            <div className="xq-row" role="row" key={row}>
              {Array.from({ length: XIANGQI_COLS }, (_, col) => {
                const sq = xiangqiIndex(row, col)
                const piece = board[sq]
                const isSelected = selected === sq
                const isLegal = legalTargets.has(sq)
                const isLast = lastMove !== null && (lastMove.from === sq || lastMove.to === sq)
                const isCheckedGeneral = inCheck && piece?.type === 'general' && piece.side === turn
                const themeId = piece ? shell.players[piece.side === 'p1' ? 0 : 1].colorThemeId : undefined
                const rotated = Boolean(facing && piece?.side === 'p2')

                return (
                  <div className="xq-cell" role="gridcell" key={col}>
                    <button
                      type="button"
                      className="xq-point"
                      data-selected={isSelected}
                      data-last={isLast}
                      data-legal={isLegal}
                      data-check={isCheckedGeneral}
                      aria-label={
                        piece
                          ? `${shell.players[piece.side === 'p1' ? 0 : 1].nickname}的${pieceLabel(piece)} (${row + 1},${col + 1})`
                          : `空交叉点 (${row + 1},${col + 1})`
                      }
                      onClick={() => handleSquareTap(sq)}
                    >
                      {piece ? (
                        <span
                          className={`xq-piece${rotated ? ' rotate-p2' : ''}`}
                          data-side={piece.side}
                          data-theme={themeId}
                          data-selected={isSelected}
                          data-check={isCheckedGeneral}
                        >
                          <span className="xq-piece-char">{pieceLabel(piece)}</span>
                          <span className="xq-piece-mark" aria-hidden="true">
                            {themes[themeId!].shape}
                          </span>
                        </span>
                      ) : isLegal ? (
                        <span className="xq-dot" data-theme={shell.players[turn === 'p1' ? 0 : 1].colorThemeId} aria-hidden="true" />
                      ) : null}
                      {isLegal && piece && <span className="xq-capture-ring" aria-hidden="true" />}
                    </button>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </GameTable>
  )
}

export { xiangqiCoords }
