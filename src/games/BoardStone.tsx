import { themes } from '../data/personalization'
import type { Side } from '../engines/board'
import type { Players } from '../types'

export function BoardStone({ side, players, preview = false, last = false, flipped = false }: {
  side: Side
  players: Players
  preview?: boolean
  last?: boolean
  flipped?: boolean
}) {
  const { colorThemeId } = players[side === 'p1' ? 0 : 1]
  return <span className="board-stone" data-side={side} data-theme={colorThemeId} data-preview={preview}
    data-last={last} data-flipped={flipped} aria-hidden="true">
    <span>{themes[colorThemeId].shape}</span>
  </span>
}
