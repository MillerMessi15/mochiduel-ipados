import { useState } from 'react'
import { games, gamesById } from '../../data/gamesCatalog'
import type { PersistedState } from '../../types'
import { MacaronButton } from './MacaronButton'
import { ModalFrame } from './ModalFrame'

const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' })

export function StatsDrawer({ state, onClear, onClose }: {
  state: PersistedState
  onClear: () => void
  onClose: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  const total = Object.values(state.stats).reduce((sum, game) => sum + game.total, 0)
  const winners = { p1: state.players[0].nickname, p2: state.players[1].nickname, ai: 'AI', draw: '和局' }

  return <ModalFrame titleId="stats-title" drawer onClose={onClose}>
    <h2 id="stats-title">本地战绩</h2>
    <p className="stats-total"><strong>{total}</strong> 场总对局</p>
    <table className="stats-table">
      <caption>分项战绩</caption>
      <thead><tr>{['游戏', '总局', 'P1 胜', 'P2 胜', '和局', 'AI 胜'].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
      <tbody>{games.map(({ id, name }) => {
        const stats = state.stats[id]
        return <tr key={id}><th scope="row">{name}</th><td>{stats.total}</td><td>{stats.p1Wins}</td>
          <td>{stats.p2Wins}</td><td>{stats.draws}</td><td>{stats.aiWins}</td></tr>
      })}</tbody>
    </table>
    <h3 className="history-title">最近对战 <small>最多 20 条</small></h3>
    {state.history.length === 0 ? <p className="empty-history">还没有对战记录。</p> :
      <ol className="history-list">{state.history.map((match) => <li key={match.id}>
        <strong>{gamesById[match.gameId].name}</strong>
        <span>{match.mode === 'ai' ? '人机' : '双人'}{match.tournament ? ' · 锦标赛' : ''} · {winners[match.winner]}{match.winner !== 'draw' && ' 胜'}</span>
        <time dateTime={match.playedAt}>{dateFormat.format(new Date(match.playedAt))}</time>
      </li>)}</ol>}
    <div className="stats-clear">
      {confirming ? <>
        <p role="status">清空全部对战记录和累计战绩？</p>
        <div className="dialog-actions">
          <MacaronButton onClick={() => setConfirming(false)}>取消</MacaronButton>
          <MacaronButton tone="pink" onClick={() => { onClear(); setConfirming(false) }}>确认清空</MacaronButton>
        </div>
      </> : <MacaronButton disabled={total === 0 && state.history.length === 0} onClick={() => setConfirming(true)}>清空战绩</MacaronButton>}
    </div>
  </ModalFrame>
}
