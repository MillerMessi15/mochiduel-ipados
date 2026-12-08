import { useState } from 'react'
import { mascots, themes } from '../../data/personalization'
import { colorThemeIds, mascotIds, type PlayerProfile, type Players } from '../../types'
import { MacaronButton } from './MacaronButton'
import { MascotAvatar } from './MascotAvatar'
import { ModalFrame } from './ModalFrame'

export function PlayerConfigModal({ players, initialPlayer, onSave, onClose }: {
  players: Players
  initialPlayer: 0 | 1
  onSave: (players: Players) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(players)
  const [active, setActive] = useState(initialPlayer)
  const current = draft[active]
  const other = draft[active === 0 ? 1 : 0]
  const update = (patch: Partial<PlayerProfile>) => {
    const next: [PlayerProfile, PlayerProfile] = [...draft]
    next[active] = { ...current, ...patch }
    setDraft(next)
  }
  const swap = () => setDraft(([first, second]) => [
    { ...first, colorThemeId: second.colorThemeId },
    { ...second, colorThemeId: first.colorThemeId },
  ])

  return <ModalFrame titleId="players-title" onClose={onClose}>
    <h2 id="players-title">玩家装扮</h2>
    <div className="segmented config-tabs" role="group" aria-label="选择玩家">
      {([0, 1] as const).map((index) => <MacaronButton key={index} aria-pressed={index === active}
        data-theme={draft[index].colorThemeId} onClick={() => setActive(index)}>
        P{index + 1} · {draft[index].nickname || '玩家'}
      </MacaronButton>)}
    </div>
    <form onSubmit={(event) => {
      event.preventDefault()
      const [first, second] = draft
      if (!first.nickname.trim() || !second.nickname.trim()) return
      onSave([{ ...first, nickname: first.nickname.trim() }, { ...second, nickname: second.nickname.trim() }])
    }}>
      <label className="field config-name">昵称
        <input value={current.nickname} onChange={(event) => update({ nickname: event.target.value })}
          maxLength={14} autoComplete="off" required />
      </label>
      <fieldset className="choice-field"><legend>萌宠</legend>
        <div className="mascot-options">{mascotIds.map((id) => <MacaronButton key={id} aria-pressed={current.mascotId === id}
          className="mascot-option" onClick={() => update({ mascotId: id })}>
          <MascotAvatar mascot={id} decorative /><span>{mascots[id]}</span>
        </MacaronButton>)}</div>
      </fieldset>
      <fieldset className="choice-field"><legend>主题色</legend>
        <div className="swatches">{colorThemeIds.map((id) => <MacaronButton key={id}
          data-theme={id} aria-label={themes[id].name} aria-pressed={current.colorThemeId === id}
          disabled={other.colorThemeId === id} title={themes[id].name} onClick={() => update({ colorThemeId: id })}>
          {themes[id].shape}
        </MacaronButton>)}</div>
        <p className="choice-note">{themes[current.colorThemeId].name} · {themes[other.colorThemeId].name}已由另一位玩家使用。</p>
      </fieldset>
      <footer className="dialog-actions">
        <MacaronButton onClick={swap}>一键互换</MacaronButton>
        <MacaronButton tone="pink" type="submit" disabled={draft.some((player) => !player.nickname.trim())}>保存装扮</MacaronButton>
      </footer>
    </form>
  </ModalFrame>
}
