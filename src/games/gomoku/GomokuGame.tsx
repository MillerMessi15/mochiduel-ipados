import { useCallback, useMemo, useRef, useState } from 'react'
import { soundEngine } from '../../audio/soundEngine'
import { MacaronButton } from '../../components/ui/MacaronButton'
import { coords, type Coord } from '../../engines/board'
import { chooseGomokuMove } from '../../engines/gomoku/ai'
import { createGomoku, playGomoku, undoGomokuTurn } from '../../engines/gomoku/engine'
import { BoardGrid } from '../BoardGrid'
import { BoardStone } from '../BoardStone'
import { GameTable, type PlayingGameProps } from '../GameTable'
import { useBoardAi } from '../useBoardAi'
import type { AiRequest } from '../boardAiWorker'

export function GomokuGame(props: PlayingGameProps) {
  const { setup, shell } = props
  const { mode, difficulty, options } = setup
  const [state, setState] = useState(() => createGomoku(options.boardSize === '13' ? 13 : 15))
  const current = useRef(state)
  const [confirmation, setConfirmation] = useState(options.confirmPlacement === 'true')
  const [preview, setPreview] = useState<number | null>(null)
  const { boardSize: size, board, turn, winner, moveCount, lastMove, winningLine } = state
  const aiTurn = mode === 'ai' && turn === 'p2' && !winner

  const applyMove = useCallback((point: Coord) => {
    if (current.current !== state) return
    const next = playGomoku(state, point)
    if (next === state) return
    current.current = next
    setState(next)
    setPreview(null)
    void soundEngine.play('place')
  }, [state])

  const request = useMemo<AiRequest | null>(() => aiTurn ? {
    game: 'gomoku', difficulty, position: { boardSize: size, board, turn, moveCount, lastMove, winner, winningLine },
  } : null, [aiTurn, difficulty, size, board, turn, moveCount, lastMove, winner, winningLine])
  const fallback = useCallback(() => chooseGomokuMove(state, 'easy'), [state])
  useBoardAi(request, applyMove, fallback)

  function select(point: Coord) {
    const index = point[0] * size + point[1]
    if (current.current !== state || aiTurn || winner || board[index]) return
    if (confirmation && preview !== index) {
      setPreview(index)
      void soundEngine.play('tap')
    } else applyMove(point)
  }

  function undo() {
    const next = undoGomokuTurn(current.current, mode)
    current.current = next
    setState(next)
    setPreview(null)
  }

  const confirmationButton = confirmation && !winner ? <MacaronButton className="confirm-stone" tone="mint"
    disabled={preview === null || aiTurn} onClick={() => { if (preview !== null) applyMove(coords(size, preview)) }}>
    确认落子
  </MacaronButton> : undefined

  const starOffset = 3
  const starCoordinates = [starOffset, size - 1 - starOffset]
  const stars = [...starCoordinates.flatMap((row) => starCoordinates.map((col) => [row, col] as const)),
    [Math.floor(size / 2), Math.floor(size / 2)] as const]
  const last = lastMove ? lastMove[0] * size + lastMove[1] : -1
  const numberOfP1Stones = Math.ceil(moveCount / 2)
  const canUndo = mode === 'pvp' ? moveCount > 0 : state.history.some(({ turn }) => turn === 'p1')

  return <GameTable {...props} turn={turn} winner={winner} summary={`${size}×${size} 棋盘 · 共 ${moveCount} 手`}
    scores={[numberOfP1Stones, moveCount - numberOfP1Stones]} canUndo={canUndo} onUndo={undo} subheading={`${size}×${size}`}
    p1Extra={confirmation && turn === 'p1' ? confirmationButton : undefined}
    p2Extra={confirmation && turn === 'p2' && mode === 'pvp' ? confirmationButton : undefined}
    notice={preview === null ? undefined : '再点一次预览点，或按「确认落子」'}
    controls={<MacaronButton aria-label="二次确认落子" aria-pressed={confirmation}
      onClick={() => { setConfirmation(!confirmation); setPreview(null) }}>
      <span aria-hidden="true">{confirmation ? '✓' : '◌'}</span><small>二次确认</small>
    </MacaronButton>}>
    <div className="game-board-frame gomoku-board" data-game="gomoku">
      <svg viewBox={`0 0 ${size} ${size}`} className="gomoku-gridlines" aria-hidden="true">
        {Array.from({ length: size }, (_, i) => <path key={i}
          d={`M.5 ${i + .5}H${size - .5}M${i + .5} .5V${size - .5}`} />)}
        {stars.map(([row, col]) => <circle key={row * size + col} cx={col + .5} cy={row + .5} r=".079" />)}
      </svg>
      <BoardGrid size={size} name="五子棋棋盘"
        available={(index) => !aiTurn && !winner && !board[index]}
        description={(index) => {
          const side = board[index]
          return side ? `${shell.players[side === 'p1' ? 0 : 1].nickname}的棋子${index === last ? '，最后一手' : ''}`
            : preview === index ? '预览，再点确认' : '空交叉点'
        }}
        cell={(index) => {
          const side = board[index] ?? (index === preview ? turn : null)
          return side && <BoardStone side={side} players={shell.players} last={index === last} preview={index === preview} />
        }}
        onSelect={select} />
      {winningLine.length > 0 && <svg className="gomoku-win-line" viewBox={`0 0 ${size} ${size}`}
        data-theme={shell.players[winner === 'p1' ? 0 : 1].colorThemeId} aria-hidden="true">
        <polyline pathLength="1" points={winningLine.map(([row, col]) => `${col + .5},${row + .5}`).join(' ')} />
        {winningLine.map(([row, col]) => <circle key={row * size + col} cx={col + .5} cy={row + .5} r=".42" />)}
      </svg>}
    </div>
  </GameTable>
}
