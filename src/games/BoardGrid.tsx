import { useRef, useState, type ReactNode } from 'react'
import type { Coord } from '../engines/board'

export function BoardGrid({ size, name, cell, description, available, onSelect }: {
  size: number
  name: string
  cell: (index: number) => ReactNode
  description: (index: number) => string
  available: (index: number) => boolean
  onSelect: (move: Coord) => void
}) {
  const [focusIndex, setFocusIndex] = useState(Math.floor(size / 2) * (size + 1))
  const nodes = useRef<(HTMLButtonElement | null)[]>([])
  const times = Array.from({ length: size }, (_, index) => index)

  return <div className="board-grid" role="grid" aria-label={name}>
    {times.map((row) => <div role="row" className="board-row" key={row}>
      {times.map((col) => {
        const index = row * size + col
        const enabled = available(index)
        return <div role="gridcell" className="board-cell" key={col}>
          <button type="button" className="board-point" data-point={`${row},${col}`}
            aria-label={`第 ${row + 1} 行第 ${col + 1} 列，${description(index)}`}
            aria-disabled={!enabled} tabIndex={index === focusIndex ? 0 : -1}
            ref={(node) => { nodes.current[index] = node }}
            onFocus={() => setFocusIndex(index)}
            onClick={() => { if (enabled) onSelect([row, col]) }}
            onKeyDown={(event) => {
              const keys: Record<string, number> = {
                ArrowLeft: col > 0 ? index - 1 : index,
                ArrowRight: col + 1 < size ? index + 1 : index,
                ArrowUp: row > 0 ? index - size : index,
                ArrowDown: row + 1 < size ? index + size : index,
                Home: row * size,
                End: row * size + size - 1,
              }
              const next = keys[event.key]
              if (next === undefined) return
              event.preventDefault()
              nodes.current[next]?.focus()
            }}>
            {cell(index)}
          </button>
        </div>
      })}
    </div>)}
  </div>
}
