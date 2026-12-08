import { useCallback, useEffect, useRef, useState } from 'react'
import { soundEngine } from '../../audio/soundEngine'
import type { Side } from '../../engines/board'
import {
  TARGET_OVERSHOOT_MS,
  advanceTargetSumRound,
  clearTargetOvershoot,
  createTargetSumState,
  planTargetSumAi,
  toggleTargetTile,
} from '../../engines/targetSum/engine'
import type { TargetSumRounds } from '../../engines/targetSum/types'
import type { PlayingGameProps } from '../GameTable'
import { RealtimeArena } from '../RealtimeArena'

export function TargetSumGame(props: PlayingGameProps) {
  const { setup, shell } = props
  const { mode, difficulty, options } = setup
  const targetRounds: TargetSumRounds = options.targetRounds === '7' ? 7 : 5
  const [state, setState] = useState(() => createTargetSumState(targetRounds))
  const [nowMs, setNowMs] = useState(() => Date.now())
  const current = useRef(state)

  useEffect(() => {
    current.current = state
  }, [state])

  // Auto-clear overshoot selection after 350ms independently per player
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    for (const side of ['p1', 'p2'] as const) {
      if (state.overshootUntil[side] > 0) {
        const delay = Math.max(0, state.overshootUntil[side] - Date.now())
        timers.push(
          setTimeout(() => {
            const next = clearTargetOvershoot(current.current, side)
            current.current = next
            setState(next)
            setNowMs(Date.now())
          }, delay || TARGET_OVERSHOOT_MS),
        )
      }
    }
    return () => timers.forEach(clearTimeout)
  }, [state.overshootUntil.p1, state.overshootUntil.p2])

  // Between-round advance
  useEffect(() => {
    if (state.phase !== 'between') return
    const id = setTimeout(() => {
      const next = advanceTargetSumRound(current.current)
      current.current = next
      setState(next)
      setNowMs(Date.now())
    }, 650)
    return () => clearTimeout(id)
  }, [state.phase, state.round])

  const tapTile = useCallback((side: Side, idx: number) => {
    const t = Date.now()
    setNowMs(t)
    const prev = current.current
    const next = toggleTargetTile(prev, side, idx, t)
    if (next === prev) return
    current.current = next
    setState(next)
    if (next.roundWinner) void soundEngine.play('correct')
    else if (next.overshootUntil[side] > 0) void soundEngine.play('wrong')
    else void soundEngine.play('tap')
  }, [])

  // Sequential AI solution tapping
  useEffect(() => {
    if (mode !== 'ai' || state.phase !== 'playing' || state.winner) return
    const plan = planTargetSumAi(state.tiles, state.target, difficulty)
    if (!plan) return
    const timers: ReturnType<typeof setTimeout>[] = []
    plan.solution.forEach((tileIdx, step) => {
      const t = setTimeout(() => {
        tapTile('p2', tileIdx)
      }, plan.thinkMs + step * plan.stepMs)
      timers.push(t)
    })
    return () => timers.forEach(clearTimeout)
  }, [mode, difficulty, state.phase, state.round, state.winner, state.tiles, state.target, tapTile])

  const renderZone = (side: Side) => {
    const isAiZone = mode === 'ai' && side === 'p2'
    const sel = state.selected[side]
    const sum = sel.reduce((acc, idx) => acc + state.tiles[idx], 0)
    const overshot = state.overshootUntil[side] > nowMs || state.overshootUntil[side] > 0
    const wonRound = state.phase === 'between' && state.roundWinner === side
    const formula = sel.length ? `${sel.map((i) => state.tiles[i]).join(' + ')} = ${sum}` : '选择 2–3 块曲奇'

    return (
      <div className="target-zone" data-overshoot={overshot} data-won={wonRound}>
        <div className="target-header">
          <div className="target-goal">
            <small>目标和</small>
            <strong>{state.target}</strong>
          </div>
          <div className="target-formula" data-overshoot={overshot}>
            {overshot ? `超出 (${sum})！清空重选` : formula}
          </div>
        </div>

        <div className="target-grid">
          {state.tiles.map((val, idx) => {
            const isSelected = sel.includes(idx)
            return (
              <button
                key={idx}
                type="button"
                className="target-cookie"
                data-selected={isSelected}
                data-overshoot={overshot && isSelected}
                disabled={isAiZone || state.phase !== 'playing' || overshot}
                aria-pressed={isSelected}
                aria-label={`数字曲奇 ${val}`}
                onPointerDown={(e) => {
                  e.preventDefault()
                  if (!isAiZone) tapTile(side, idx)
                }}
              >
                <span>{val}</span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  const statusText = state.roundWinner
    ? `${shell.players[state.roundWinner === 'p1' ? 0 : 1].nickname} 凑齐 ${state.target}！+1 胜`
    : `第 ${state.round} 轮 · 抢先凑出 ${state.target}`

  return (
    <RealtimeArena
      {...props}
      winner={state.winner}
      scores={state.scores}
      subheading={`抢 ${targetRounds} 轮`}
      statusText={statusText}
      summary={`比分 ${state.scores[0]} : ${state.scores[1]} · 共 ${state.round} 轮`}
      p1Zone={renderZone('p1')}
      p2Zone={renderZone('p2')}
    />
  )
}
