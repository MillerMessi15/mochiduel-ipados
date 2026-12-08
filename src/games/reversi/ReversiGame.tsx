import { useCallback, useMemo, useRef, useState } from 'react'
import { soundEngine } from '../../audio/soundEngine'
import type { Coord } from '../../engines/board'
import { createReversi, legalReversiMoves, playReversi, reversiSize, undoReversiTurn } from '../../engines/reversi/engine'
import { BoardGrid } from '../BoardGrid'
import { BoardStone } from '../BoardStone'
import { GameTable, type PlayingGameProps } from '../GameTable'
import { useBoardAi } from '../useBoardAi'
import type { AiRequest } from '../boardAiWorker'

export function ReversiGame(props: PlayingGameProps) {
  const { setup, shell } = props
  const { difficulty, mode } = setup
  const [state, setState] = useState(createReversi)
  const current = useRef(state)
  const { turn, winner, board, scores, moveCount, lastMove, lastFlipped, passedPlayer } = state
  const aiTurn = mode === 'ai' && turn === 'p2' && !winner
  const legalMoves = useMemo(() => legalReversiMoves(state), [state])
  const legal = new Set(legalMoves.map(([row, col]) => row * reversiSize + col))
  const flipped = new Set(lastFlipped.map(([row, col]) => row * reversiSize + col))
  const last = lastMove ? lastMove[0] * reversiSize + lastMove[1] : -1

  const applyMove = useCallback((point: Coord) => {
    if (current.current !== state) return
    const next = playReversi(state, point)
    if (next === state) return
    current.current = next
    setState(next)
    void soundEngine.play('flip')
    if (next.passedPlayer) void soundEngine.play('turn')
  }, [state])

  const request = useMemo<AiRequest | null>(() => aiTurn ? {
    game: 'reversi', difficulty, position: { turn, winner, board, scores, moveCount, lastMove, lastFlipped, passedPlayer },
  } : null, [aiTurn, difficulty, turn, winner, board, scores, moveCount, lastMove, lastFlipped, passedPlayer])
  const fallback = useCallback(() => legalMoves[0] ?? null, [legalMoves])
  useBoardAi(request, applyMove, fallback)

  function undo() {
    const next = undoReversiTurn(current.current, mode)
    current.current = next
    setState(next)
  }

  const name = passedPlayer ? shell.players[passedPlayer === 'p1' ? 0 : 1].nickname : ''
  const pass = passedPlayer ? `${name}无子可下，跳过回合${aiTurn ? ' · AI 思考中…' : ''}` : undefined
  const theme = shell.players[turn === 'p1' ? 0 : 1].colorThemeId
  const canUndo = mode === 'pvp' ? moveCount > 0 : state.history.some((entry) => entry.turn === 'p1')

  return <GameTable {...props} turn={turn} winner={winner} scores={scores}
    summary={`比分 ${scores[0]} : ${scores[1]} · 共 ${moveCount} 手`} subheading="8×8"
    canUndo={canUndo} onUndo={undo} notice={pass}>
    <div className="game-board-frame reversi-board" data-game="reversi">
      <BoardGrid size={reversiSize} name="黑白棋棋盘"
        available={(index) => !aiTurn && legal.has(index)}
        description={(index) => {
          const side = board[index]
          return side ? `${shell.players[side === 'p1' ? 0 : 1].nickname}的棋子${index === last ? '，最后一手' : ''}`
            : !aiTurn && legal.has(index) ? '可落子' : '空格'
        }}
        cell={(index) => {
          const side = board[index]
          if (side) return <BoardStone key={flipped.has(index) ? moveCount : 'stone'} side={side}
            players={shell.players} last={index === last} flipped={flipped.has(index)} />
          return (!aiTurn && legal.has(index)) ? <span className="legal-move" data-theme={theme} aria-hidden="true" /> : null
        }}
        onSelect={applyMove} />
    </div>
  </GameTable>
}
