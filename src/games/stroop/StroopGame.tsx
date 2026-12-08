import { useCallback, useEffect, useRef, useState } from 'react'
import { soundEngine } from '../../audio/soundEngine'
import type { Side } from '../../engines/board'
import {
  STROOP_COLORS,
  STROOP_FREEZE_MS,
  STROOP_ROUND_DELAY_MS,
  advanceStroopRound,
  createStroopState,
  planStroopAiAttempt,
  submitStroopAnswer,
} from '../../engines/stroop/engine'
import type { StroopColor, StroopTargetScore } from '../../engines/stroop/types'
import type { PlayingGameProps } from '../GameTable'
import { RealtimeArena } from '../RealtimeArena'

const COLOR_META: Record<StroopColor, { label: string; shape: string; hex: string; border: string; light: string }> = {
  red: { label: '红', shape: '●', hex: '#FF6B78', border: '#C93B4A', light: '#FFE6E9' },
  blue: { label: '蓝', shape: '▲', hex: '#4D96FF', border: '#2765C2', light: '#E6F0FF' },
  green: { label: '绿', shape: '■', hex: '#3EC9A7', border: '#228F74', light: '#E2FAF3' },
  yellow: { label: '黄', shape: '★', hex: '#FFD166', border: '#C28B12', light: '#FFF7DD' },
}

export function StroopGame(props: PlayingGameProps) {
  const { setup, shell } = props
  const { mode, difficulty, options } = setup
  const targetScore: StroopTargetScore = options.targetScore === '7' ? 7 : options.targetScore === '15' ? 15 : 10
  const [state, setState] = useState(() => createStroopState(targetScore))
  const [nowMs, setNowMs] = useState(() => Date.now())
  const current = useRef(state)

  useEffect(() => {
    current.current = state
  }, [state])

  // Keep a short tick while anyone is frozen so freeze state clears automatically in UI
  const anyFrozen = nowMs < state.frozenUntil.p1 || nowMs < state.frozenUntil.p2
  useEffect(() => {
    if (!anyFrozen) return
    const id = setInterval(() => setNowMs(Date.now()), 80)
    return () => clearInterval(id)
  }, [anyFrozen])

  // Advance to next question after brief celebration
  useEffect(() => {
    if (state.phase !== 'between') return
    const id = setTimeout(() => {
      const next = advanceStroopRound(current.current)
      current.current = next
      setState(next)
      setNowMs(Date.now())
    }, STROOP_ROUND_DELAY_MS)
    return () => clearTimeout(id)
  }, [state.phase, state.round])

  const submitTap = useCallback((side: Side, color: StroopColor) => {
    const t = Date.now()
    setNowMs(t)
    const prev = current.current
    const next = submitStroopAnswer(prev, side, color, t)
    if (next === prev) return
    current.current = next
    setState(next)
    if (next.roundWinner) void soundEngine.play('correct')
    else void soundEngine.play('wrong')
  }, [])

  // AI reaction loop (re-plans on each new round or after AI unfreezes)
  useEffect(() => {
    if (mode !== 'ai' || state.phase !== 'playing' || state.winner) return
    const t = Date.now()
    const waitFreeze = Math.max(0, state.frozenUntil.p2 - t)
    const plan = planStroopAiAttempt(state.question, difficulty)
    const timer = setTimeout(() => {
      submitTap('p2', plan.color)
    }, waitFreeze + plan.delayMs)
    return () => clearTimeout(timer)
  }, [mode, difficulty, state.phase, state.round, state.winner, state.frozenUntil.p2, state.question, submitTap])

  const renderZone = (side: Side) => {
    const isAiZone = mode === 'ai' && side === 'p2'
    const frozen = nowMs < state.frozenUntil[side]
    const wonThisRound = state.phase === 'between' && state.roundWinner === side
    const ruleText = state.question.rule === 'meaning' ? '点字义' : '点字色'

    return (
      <div className="stroop-zone" data-frozen={frozen} data-won={wonThisRound}>
        <div className="stroop-prompt">
          <span
            className="stroop-rule-pill"
            data-rule={state.question.rule}
            data-switched={state.question.ruleSwitched}
          >
            {ruleText}
          </span>
          <div
            className="stroop-word-card"
            style={{ color: COLOR_META[state.question.ink].hex }}
            aria-label={`指令${ruleText}，文字${COLOR_META[state.question.word].label}，墨色${COLOR_META[state.question.ink].label}`}
          >
            {COLOR_META[state.question.word].label}
          </div>
          <span className="stroop-round-meta">
            第 {state.round} 题 · 目标 {state.targetScore} 分
          </span>
        </div>

        <div className="stroop-buttons">
          {STROOP_COLORS.map((c) => {
            const meta = COLOR_META[c]
            return (
              <button
                key={c}
                type="button"
                className="stroop-btn"
                disabled={isAiZone || state.phase !== 'playing' || frozen}
                style={{
                  background: meta.light,
                  borderColor: meta.border,
                  boxShadow: `0 4px 0 ${meta.border}`,
                }}
                aria-label={meta.label}
                onPointerDown={(e) => {
                  e.preventDefault()
                  if (!isAiZone) submitTap(side, c)
                }}
              >
                <span className="stroop-btn-dot" style={{ background: meta.hex, borderColor: meta.border }}>
                  {meta.shape}
                </span>
                <strong>{meta.label}</strong>
              </button>
            )
          })}
        </div>

        {frozen && (
          <div className="rt-freeze-badge" role="status">
            ❄️ 冰冻冷却 {((state.frozenUntil[side] - nowMs) / STROOP_FREEZE_MS * 0.8).toFixed(1)}s
          </div>
        )}
        {wonThisRound && <div className="rt-hit-badge">✨ +1 分！</div>}
      </div>
    )
  }

  const statusText = state.roundWinner
    ? `${shell.players[state.roundWinner === 'p1' ? 0 : 1].nickname} 抢答成功 +1！`
    : state.question.ruleSwitched
      ? `规则切换：${state.question.rule === 'meaning' ? '点字义' : '点字色'}！`
      : `当前规则：${state.question.rule === 'meaning' ? '点字义' : '点字色'}`

  return (
    <RealtimeArena
      {...props}
      winner={state.winner}
      scores={state.scores}
      subheading={`抢 ${targetScore} 分`}
      statusText={statusText}
      summary={`比分 ${state.scores[0]} : ${state.scores[1]} · 共 ${state.round} 题`}
      p1Zone={renderZone('p1')}
      p2Zone={renderZone('p2')}
    />
  )
}
