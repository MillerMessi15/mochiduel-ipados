import { useCallback, useMemo, useRef, useState } from 'react'
import { soundEngine } from '../../audio/soundEngine'
import { MacaronButton } from '../../components/ui/MacaronButton'
import { ModalFrame } from '../../components/ui/ModalFrame'
import { chooseChessMove } from '../../engines/chess/ai'
import {
  CHESS_SIZE,
  agreeChessDraw,
  chessCoords,
  chessIndex,
  createChess,
  legalChessMoves,
  playChess,
  undoChessTurn,
} from '../../engines/chess/engine'
import type { ChessMove, ChessPieceType, PromotionPiece } from '../../engines/chess/types'
import { GameTable, type PlayingGameProps } from '../GameTable'
import type { AiRequest } from '../boardAiWorker'
import { useBoardAi } from '../useBoardAi'
import { ChessPieceSvg } from './ChessPieceSvg'

const PIECE_NAMES: Record<ChessPieceType, string> = {
  king: '王',
  queen: '后',
  rook: '车',
  bishop: '象',
  knight: '马',
  pawn: '兵',
}

const PROMO_OPTIONS: readonly PromotionPiece[] = ['queen', 'rook', 'bishop', 'knight']
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const

export function ChessGame(props: PlayingGameProps) {
  const { setup, shell } = props
  const { mode, difficulty } = setup
  const [state, setState] = useState(createChess)
  const current = useRef(state)
  const [selected, setSelected] = useState<number | null>(null)
  const [pendingPromo, setPendingPromo] = useState<{ from: number; to: number } | null>(null)
  const [drawOffer, setDrawOffer] = useState<'p1' | 'p2' | null>(null)

  const {
    board,
    turn,
    castling,
    enPassant,
    halfMoveClock,
    moveCount,
    lastMove,
    inCheck,
    winner,
    endReason,
    captured,
    positionCounts,
  } = state
  const aiTurn = mode === 'ai' && turn === 'p2' && !winner
  const facing = shell.posture === 'face-to-face'

  const legalForSelected = useMemo(
    () => (selected !== null && !aiTurn && !winner ? legalChessMoves(state, selected) : []),
    [aiTurn, selected, state, winner],
  )
  const legalTargetSet = useMemo(() => new Set(legalForSelected.map((m) => m.to)), [legalForSelected])

  const applyMove = useCallback((move: ChessMove) => {
    if (current.current !== state) return
    const piece = state.board[move.from]
    const isEp = piece?.type === 'pawn' && move.to === state.enPassant && !state.board[move.to]
    const hadCapture = state.board[move.to] !== null || isEp
    const next = playChess(state, move)
    if (next === state) return
    current.current = next
    setState(next)
    setSelected(null)
    setPendingPromo(null)
    setDrawOffer(null)
    if (next.inCheck && !next.winner) void soundEngine.play('check')
    else void soundEngine.play(hadCapture ? 'capture' : 'place')
  }, [state])

  const request = useMemo<AiRequest | null>(() => aiTurn ? {
    game: 'chess',
    difficulty,
    position: {
      board, turn, castling, enPassant, halfMoveClock, moveCount,
      lastMove, inCheck, winner, endReason, captured, positionCounts,
    },
  } : null, [
    aiTurn, difficulty, board, turn, castling, enPassant, halfMoveClock,
    moveCount, lastMove, inCheck, winner, endReason, captured, positionCounts,
  ])

  const fallback = useCallback(() => chooseChessMove(state, 'easy'), [state])
  useBoardAi<ChessMove>(request, applyMove, fallback)

  function handleSquareTap(sq: number) {
    if (current.current !== state || aiTurn || winner || pendingPromo) return
    if (selected !== null && legalTargetSet.has(sq)) {
      const candidates = legalForSelected.filter((m) => m.to === sq)
      if (candidates.some((m) => m.promotion)) {
        setPendingPromo({ from: selected, to: sq })
        void soundEngine.play('tap')
        return
      }
      applyMove(candidates[0])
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
    const next = undoChessTurn(current.current, mode)
    current.current = next
    setState(next)
    setSelected(null)
    setPendingPromo(null)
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
      const next = agreeChessDraw(current.current)
      current.current = next
      setState(next)
      setDrawOffer(null)
      void soundEngine.play('turn')
    }
  }

  const p1Remain = board.filter((p) => p?.side === 'p1').length
  const p2Remain = board.filter((p) => p?.side === 'p2').length
  const canUndo = mode === 'pvp' ? moveCount > 0 : state.history.some((entry) => entry.turn === 'p1')

  const endReasonMap: Record<NonNullable<typeof endReason>, string> = {
    checkmate: '将死',
    stalemate: '逼和',
    insufficient: '子力不足和棋',
    'fifty-move': '50步和棋',
    repetition: '三次重复局面和棋',
    agreement: '双方同意和棋',
  }

  const notice = winner
    ? undefined
    : drawOffer
      ? `${shell.players[drawOffer === 'p1' ? 0 : 1].nickname}提和，点「同意和棋」或继续走棋`
      : inCheck
        ? '将军！请保护王'
        : undefined

  const renderCaptured = (items: readonly ChessPieceType[], victimSide: 'p1' | 'p2') =>
    items.length > 0 ? (
      <div className="captured-tray" aria-label="已吃棋子">
        {items.slice(-8).map((type, idx) => (
          <span key={`${type}-${idx}`} className="captured-chess-chip" data-theme={shell.players[victimSide === 'p1' ? 0 : 1].colorThemeId}>
            <ChessPieceSvg type={type} side={victimSide} />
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
    <>
      <GameTable
        {...props}
        turn={turn}
        winner={winner}
        scores={[p1Remain, p2Remain]}
        summary={`${endReason ? `${endReasonMap[endReason]} · ` : ''}共 ${moveCount} 手`}
        subheading="8×8"
        canUndo={canUndo}
        onUndo={undo}
        notice={notice}
        p1Extra={renderCaptured(captured.p1, 'p2')}
        p2Extra={renderCaptured(captured.p2, 'p1')}
        controls={drawControl}
      >
        <div className="game-board-frame chess-board" data-game="chess">
          <div className="chess-grid" role="grid" aria-label="国际象棋棋盘">
            {Array.from({ length: CHESS_SIZE }, (_, row) => (
              <div className="chess-row" role="row" key={row}>
                {Array.from({ length: CHESS_SIZE }, (_, col) => {
                  const sq = chessIndex(row, col)
                  const piece = board[sq]
                  const isDark = (row + col) % 2 === 1
                  const isSelected = selected === sq
                  const isLegal = legalTargetSet.has(sq)
                  const isLast = lastMove !== null && (lastMove.from === sq || lastMove.to === sq)
                  const isCheckedKing = inCheck && piece?.type === 'king' && piece.side === turn
                  const themeId = piece ? shell.players[piece.side === 'p1' ? 0 : 1].colorThemeId : undefined
                  const rotated = Boolean(facing && piece?.side === 'p2')

                  return (
                    <div className={`chess-cell ${isDark ? 'chess-dark' : 'chess-light'}`} role="gridcell" key={col}>
                      {col === 0 && <span className="chess-coord-rank" aria-hidden="true">{8 - row}</span>}
                      {row === 7 && <span className="chess-coord-file" aria-hidden="true">{FILES[col]}</span>}
                      <button
                        type="button"
                        className="chess-point"
                        data-selected={isSelected}
                        data-last={isLast}
                        data-legal={isLegal}
                        data-check={isCheckedKing}
                        aria-label={
                          piece
                            ? `${shell.players[piece.side === 'p1' ? 0 : 1].nickname}的${PIECE_NAMES[piece.type]} ${FILES[col]}${8 - row}`
                            : `${FILES[col]}${8 - row}`
                        }
                        onClick={() => handleSquareTap(sq)}
                      >
                        {piece ? (
                          <span
                            className={`chess-piece${rotated ? ' rotate-p2' : ''}`}
                            data-theme={themeId}
                            data-selected={isSelected}
                          >
                            <ChessPieceSvg type={piece.type} side={piece.side} />
                          </span>
                        ) : isLegal ? (
                          <span
                            className="legal-move"
                            data-theme={shell.players[turn === 'p1' ? 0 : 1].colorThemeId}
                            aria-hidden="true"
                          />
                        ) : null}
                        {isLegal && piece && <span className="chess-capture-ring" aria-hidden="true" />}
                      </button>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </GameTable>

      {pendingPromo && (
        <ModalFrame
          titleId="promo-title"
          rotation={facing && turn === 'p2' ? 180 : 0}
          onClose={() => setPendingPromo(null)}
        >
          <h2 id="promo-title">兵的升变</h2>
          <p className="choice-note">选择你要变身的棋子：</p>
          <div className="promo-choices" data-theme={shell.players[turn === 'p1' ? 0 : 1].colorThemeId}>
            {PROMO_OPTIONS.map((type) => (
              <MacaronButton
                key={type}
                className="promo-btn"
                aria-label={`升变为${PIECE_NAMES[type]}`}
                onClick={() => applyMove({ ...pendingPromo, promotion: type })}
              >
                <ChessPieceSvg type={type} side={turn} />
                <span>{PIECE_NAMES[type]}</span>
              </MacaronButton>
            ))}
          </div>
        </ModalFrame>
      )}
    </>
  )
}

export { chessCoords }
