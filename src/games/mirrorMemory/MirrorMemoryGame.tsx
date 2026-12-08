import { useCallback, useEffect, useRef, useState } from 'react'
import { soundEngine } from '../../audio/soundEngine'
import type { Side } from '../../engines/board'
import {
  advanceMirrorRound,
  createMirrorMemoryState,
  planMirrorAiStep,
  startMirrorRecall,
  tapMirrorCell,
} from '../../engines/mirrorMemory/engine'
import type { PlayingGameProps } from '../GameTable'
import { RealtimeArena } from '../RealtimeArena'

export function MirrorMemoryGame(props: PlayingGameProps) {
  const { setup, shell } = props
  const { mode, difficulty } = setup
  const [state, setState] = useState(() => createMirrorMemoryState(3))
  const [nowMs, setNowMs] = useState(() => Date.now())
  const current = useRef(state)

  useEffect(() => {
    current.current = state
  }, [state])

  // Reveal phase countdown -> recall phase
  useEffect(() => {
    if (state.phase !== 'reveal') return
    void soundEngine.play('countdown')
    const id = setTimeout(() => {
      const next = startMirrorRecall(current.current)
      current.current = next
      setState(next)
      setNowMs(Date.now())
      void soundEngine.play('turn')
    }, state.revealMs)
    return () => clearTimeout(id)
  }, [state.phase, state.round, state.revealMs])

  // Between-rounds transition
  useEffect(() => {
    if (state.phase !== 'between') return
    const id = setTimeout(() => {
      const next = advanceMirrorRound(current.current)
      current.current = next
      setState(next)
      setNowMs(Date.now())
    }, 850)
    return () => clearTimeout(id)
  }, [state.phase, state.round])

  // Clear wrong-cell highlight after 400ms cooldown
  const anyCooling = nowMs < state.cooldownUntil.p1 || nowMs < state.cooldownUntil.p2
  useEffect(() => {
    if (!anyCooling) return
    const id = setInterval(() => setNowMs(Date.now()), 70)
    return () => clearInterval(id)
  }, [anyCooling])

  const handleCellTap = useCallback((side: Side, idx: number) => {
    const t = Date.now()
    setNowMs(t)
    const prev = current.current
    const next = tapMirrorCell(prev, side, idx, t)
    if (next === prev) return
    current.current = next
    setState(next)
    if (next.roundWinner) void soundEngine.play('correct')
    else if (next.found[side].length > prev.found[side].length) void soundEngine.play('tap')
    else void soundEngine.play('wrong')
  }, [])

  // Sequential AI memory recall
  useEffect(() => {
    if (mode !== 'ai' || state.phase !== 'recall' || state.winner) return
    const step = planMirrorAiStep(state, difficulty)
    if (!step) return
    const waitCooldown = Math.max(0, state.cooldownUntil.p2 - Date.now())
    const id = setTimeout(() => {
      handleCellTap('p2', step.cellIndex)
    }, waitCooldown + step.delayMs)
    return () => clearTimeout(id)
  }, [mode, difficulty, state, handleCellTap])

  const renderZone = (side: Side) => {
    const isAiZone = mode === 'ai' && side === 'p2'
    const isCooling = nowMs < state.cooldownUntil[side]
    const foundSet = new Set(state.found[side])
    const targetSet = new Set(state.targets)
    const wonRound = state.phase === 'between' && state.roundWinner === side

    return (
      <div className="mirror-zone" data-phase={state.phase} data-won={wonRound}>
        <div className="mirror-header">
          <span className="mirror-pill">
            {state.phase === 'reveal'
              ? '👀 记住星星位置'
              : state.phase === 'recall'
                ? `✨ 已找到 ${state.found[side].length}/${state.targets.length}`
                : wonRound
                  ? '🌟 率先还原！+1 胜'
                  : '⏳ 等待下一轮'}
          </span>
        </div>

        <div
          className="mirror-grid"
          style={{
            gridTemplateColumns: `repeat(${state.gridSize}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${state.gridSize}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: state.gridSize * state.gridSize }, (_, idx) => {
            const isTarget = targetSet.has(idx)
            const isFound = foundSet.has(idx)
            const showStar = (state.phase === 'reveal' && isTarget) || isFound || (state.phase === 'between' && isTarget)
            const isWrong = isCooling && state.wrongCell[side] === idx

            return (
              <button
                key={idx}
                type="button"
                className="mirror-cell"
                data-lit={showStar}
                data-found={isFound}
                data-wrong={isWrong}
                disabled={isAiZone || state.phase !== 'recall' || isCooling || isFound}
                aria-label={`星格 ${idx + 1}`}
                onPointerDown={(e) => {
                  e.preventDefault()
                  if (!isAiZone) handleCellTap(side, idx)
                }}
              >
                {showStar && <span className="mirror-star" aria-hidden="true">★</span>}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  const statusText =
    state.phase === 'reveal'
      ? `第 ${state.round} 轮 · 观察星阵（${state.targets.length} 颗星）`
      : state.phase === 'between' && state.roundWinner
        ? `${shell.players[state.roundWinner === 'p1' ? 0 : 1].nickname} 率先还原全部星星！`
        : `第 ${state.round} 轮 · 点击还原 ${state.targets.length} 颗星`

  return (
    <RealtimeArena
      {...props}
      winner={state.winner}
      scores={state.scores}
      subheading="五局三胜"
      statusText={statusText}
      summary={`比分 ${state.scores[0]} : ${state.scores[1]} · 第 ${state.round} 轮结束`}
      p1Zone={renderZone('p1')}
      p2Zone={renderZone('p2')}
    />
  )
}
