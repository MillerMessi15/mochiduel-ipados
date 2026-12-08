import { useCallback, useMemo, useRef, useState } from 'react'
import { soundEngine } from '../../audio/soundEngine'
import { MacaronButton } from '../../components/ui/MacaronButton'
import { MascotAvatar } from '../../components/ui/MascotAvatar'
import type { Coord } from '../../engines/board'
import { chooseQuoridorMove } from '../../engines/quoridor/ai'
import {
  canPlaceWall,
  createQuoridor,
  legalPawnMoves,
  playQuoridor,
  undoQuoridorTurn,
} from '../../engines/quoridor/engine'
import type { QuoridorMove, QuoridorSize, QuoridorWall, WallOrientation } from '../../engines/quoridor/types'
import { GameTable, type PlayingGameProps } from '../GameTable'
import type { AiRequest } from '../boardAiWorker'
import { useBoardAi } from '../useBoardAi'

type ActionMode = 'pawn' | 'wall-h' | 'wall-v'

function sameCoord(a: Coord, b: Coord): boolean {
  return a[0] === b[0] && a[1] === b[1]
}

export function QuoridorGame(props: PlayingGameProps) {
  const { setup, shell } = props
  const { mode, difficulty, options } = setup
  const boardSize: QuoridorSize = options.boardSize === '9' ? 9 : 7
  const [state, setState] = useState(() => createQuoridor(boardSize))
  const current = useRef(state)
  const [actionMode, setActionMode] = useState<ActionMode>('pawn')
  const [errorBanner, setErrorBanner] = useState<string | null>(null)

  const { size, pawns, walls, wallsLeft, turn, moveCount, lastMove, winner } = state
  const aiTurn = mode === 'ai' && turn === 'p2' && !winner
  const sideBySide = shell.posture === 'side-by-side'

  const pawnTargets = useMemo(
    () => (!aiTurn && !winner ? legalPawnMoves(state) : []),
    [aiTurn, state, winner],
  )

  const applyMove = useCallback((move: QuoridorMove) => {
    if (current.current !== state) return
    const next = playQuoridor(state, move)
    if (next === state) return
    current.current = next
    setState(next)
    setErrorBanner(null)
    if (next.wallsLeft[next.turn === 'p1' ? 'p2' : 'p1'] < state.wallsLeft[state.turn]) {
      setActionMode('pawn')
    }
    void soundEngine.play(move.kind === 'wall' ? 'wall' : 'place')
  }, [state])

  const request = useMemo<AiRequest | null>(() => aiTurn ? {
    game: 'quoridor',
    difficulty,
    position: { size, pawns, walls, wallsLeft, turn, moveCount, lastMove, winner },
  } : null, [aiTurn, difficulty, size, pawns, walls, wallsLeft, turn, moveCount, lastMove, winner])

  const fallback = useCallback(() => chooseQuoridorMove(state, 'easy'), [state])
  useBoardAi<QuoridorMove>(request, applyMove, fallback)

  // Map canonical (row, col) to visual (vr, vc) so side-by-side rotates 90° clockwise:
  // P1 starts left (vc=0) -> moves right (vc=size-1); P2 starts right -> moves left.
  const toVisual = (r: number, c: number): readonly [number, number] =>
    sideBySide ? [c, size - 1 - r] : [r, c]
  const fromVisual = (vr: number, vc: number): Coord =>
    sideBySide ? [size - 1 - vc, vr] : [vr, vc]

  // Map visual wall anchor & orientation to canonical wall
  const visualWallToCanonical = (vr: number, vc: number, visualOrientation: WallOrientation): QuoridorWall => {
    if (!sideBySide) return { row: vr, col: vc, orientation: visualOrientation }
    if (visualOrientation === 'h') {
      // Visual horizontal across (vc, vc+1) between vr and vr+1 corresponds to canonical vertical at (row: size-2-vc, col: vr)
      return { row: size - 2 - vc, col: vr, orientation: 'v' }
    }
    // Visual vertical across (vr, vr+1) between vc and vc+1 corresponds to canonical horizontal at (row: size-2-vc, col: vr)
    return { row: size - 2 - vc, col: vr, orientation: 'h' }
  }

  const canonicalWallToVisual = (w: QuoridorWall): { x: number; y: number; width: number; height: number } => {
    if (!sideBySide) {
      return w.orientation === 'h'
        ? { x: w.col + 0.08, y: w.row + 0.92, width: 1.84, height: 0.16 }
        : { x: w.col + 0.92, y: w.row + 0.08, width: 0.16, height: 1.84 }
    }
    if (w.orientation === 'h') {
      const x = size - 1 - w.row - 0.08
      const y = w.col + 0.08
      return { x, y, width: 0.16, height: 1.84 }
    }
    const x = size - 2 - w.row + 0.08
    const y = w.col + 0.92
    return { x, y, width: 1.84, height: 0.16 }
  }

  function handleCellTap(vr: number, vc: number) {
    if (current.current !== state || aiTurn || winner) return
    if (actionMode !== 'pawn') return
    const target = fromVisual(vr, vc)
    if (!pawnTargets.some((c) => sameCoord(c, target))) return
    applyMove({ kind: 'pawn', to: target })
  }

  function handleJunctionTap(vr: number, vc: number) {
    if (current.current !== state || aiTurn || winner || actionMode === 'pawn') return
    const visualOrient: WallOrientation = actionMode === 'wall-h' ? 'h' : 'v'
    const wall = visualWallToCanonical(vr, vc, visualOrient)
    const check = canPlaceWall(state, wall)
    if (!check.ok) {
      void soundEngine.play('wrong')
      setErrorBanner(
        check.reason === 'blocks-path'
          ? '不能彻底封死通路哦'
          : check.reason === 'no-walls'
            ? '剩余挡板已用完'
            : '此处不能放置挡板',
      )
      return
    }
    applyMove({ kind: 'wall', wall })
  }

  function undo() {
    const next = undoQuoridorTurn(current.current, mode)
    current.current = next
    setState(next)
    setErrorBanner(null)
    setActionMode('pawn')
    void soundEngine.play('tap')
  }

  const canUndo = mode === 'pvp' ? moveCount > 0 : state.history.some((entry) => entry.turn === 'p1')
  const wallNotice = errorBanner ?? (actionMode !== 'pawn' ? '点击棋盘交点放置 2 格曲奇挡板' : undefined)

  const renderModeDock = (side: 'p1' | 'p2') => {
    const isActive = !winner && !aiTurn && turn === side
    const left = wallsLeft[side]
    return (
      <div className="quoridor-dock">
        <span className="quoridor-wall-count">🧱 ×{left}</span>
        {isActive && (
          <div className="quoridor-mode-pills">
            <MacaronButton
              aria-pressed={actionMode === 'pawn'}
              className="quoridor-pill"
              onClick={() => { setActionMode('pawn'); setErrorBanner(null) }}
            >
              走棋
            </MacaronButton>
            <MacaronButton
              aria-pressed={actionMode === 'wall-h'}
              disabled={left <= 0}
              className="quoridor-pill"
              onClick={() => { setActionMode('wall-h'); setErrorBanner(null) }}
            >
              横墙
            </MacaronButton>
            <MacaronButton
              aria-pressed={actionMode === 'wall-v'}
              disabled={left <= 0}
              className="quoridor-pill"
              onClick={() => { setActionMode('wall-v'); setErrorBanner(null) }}
            >
              竖墙
            </MacaronButton>
          </div>
        )}
      </div>
    )
  }

  const p1Visual = toVisual(pawns.p1[0], pawns.p1[1])
  const p2Visual = toVisual(pawns.p2[0], pawns.p2[1])

  return (
    <GameTable
      {...props}
      turn={turn}
      winner={winner}
      scores={[`墙 ${wallsLeft.p1}`, `墙 ${wallsLeft.p2}`]}
      summary={`${size}×${size} 棋盘 · 共 ${moveCount} 手`}
      subheading={`${size}×${size}`}
      canUndo={canUndo}
      onUndo={undo}
      notice={wallNotice}
      p1Extra={renderModeDock('p1')}
      p2Extra={mode === 'pvp' ? renderModeDock('p2') : <span className="quoridor-wall-count">🧱 ×{wallsLeft.p2}</span>}
    >
      <div className="game-board-frame quoridor-board" data-game="quoridor" data-sidebyside={sideBySide}>
        {/* Goal edge highlight strips */}
        <div className="quoridor-cells" style={{ gridTemplateColumns: `repeat(${size}, 1fr)`, gridTemplateRows: `repeat(${size}, 1fr)` }}>
          {Array.from({ length: size }, (_, vr) =>
            Array.from({ length: size }, (_, vc) => {
              const canon = fromVisual(vr, vc)
              const isP1 = sameCoord(p1Visual, [vr, vc])
              const isP2 = sameCoord(p2Visual, [vr, vc])
              const isLegal = actionMode === 'pawn' && pawnTargets.some((c) => sameCoord(c, canon))
              const isP1Goal = canon[0] === 0
              const isP2Goal = canon[0] === size - 1

              return (
                <button
                  key={`${vr}-${vc}`}
                  type="button"
                  className="quoridor-cell"
                  data-p1-goal={isP1Goal}
                  data-p2-goal={isP2Goal}
                  data-legal={isLegal}
                  aria-label={`格 (${canon[0] + 1},${canon[1] + 1})`}
                  onClick={() => handleCellTap(vr, vc)}
                >
                  {isP1 && (
                    <span className="quoridor-pawn" data-theme={shell.players[0].colorThemeId}>
                      <MascotAvatar mascot={shell.players[0].mascotId} decorative />
                    </span>
                  )}
                  {isP2 && (
                    <span
                      className={`quoridor-pawn${!sideBySide ? ' rotate-p2' : ''}`}
                      data-theme={shell.players[1].colorThemeId}
                    >
                      <MascotAvatar mascot={shell.players[1].mascotId} decorative />
                    </span>
                  )}
                  {isLegal && !isP1 && !isP2 && (
                    <span
                      className="legal-move"
                      data-theme={shell.players[turn === 'p1' ? 0 : 1].colorThemeId}
                      aria-hidden="true"
                    />
                  )}
                </button>
              )
            }),
          )}
        </div>

        {/* Placed walls overlay */}
        <svg viewBox={`0 0 ${size} ${size}`} className="quoridor-walls-svg" aria-hidden="true">
          {walls.map((w, i) => {
            const box = canonicalWallToVisual(w)
            return (
              <rect
                key={`${w.row}-${w.col}-${w.orientation}-${i}`}
                x={box.x}
                y={box.y}
                width={box.width}
                height={box.height}
                rx=".07"
                className="quoridor-wall-rect"
              />
            )
          })}
        </svg>

        {/* Interactive wall junction buttons when wall mode is active */}
        {actionMode !== 'pawn' && !aiTurn && !winner && (
          <div
            className="quoridor-junctions"
            style={{
              gridTemplateColumns: `repeat(${size - 1}, 1fr)`,
              gridTemplateRows: `repeat(${size - 1}, 1fr)`,
              inset: `${50 / size}%`,
            }}
          >
            {Array.from({ length: size - 1 }, (_, vr) =>
              Array.from({ length: size - 1 }, (_, vc) => {
                const visualOrient: WallOrientation = actionMode === 'wall-h' ? 'h' : 'v'
                const wall = visualWallToCanonical(vr, vc, visualOrient)
                const check = canPlaceWall(state, wall)
                return (
                  <button
                    key={`j-${vr}-${vc}`}
                    type="button"
                    className="quoridor-junction"
                    data-valid={check.ok}
                    data-orient={visualOrient}
                    aria-label={`放置${visualOrient === 'h' ? '横' : '竖'}挡板 (${vr + 1},${vc + 1})`}
                    onClick={() => handleJunctionTap(vr, vc)}
                  />
                )
              }),
            )}
          </div>
        )}
      </div>
    </GameTable>
  )
}
