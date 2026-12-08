import { describe, expect, it } from 'vitest'
import { createChess } from '../../engines/chess/engine'
import { createDotsAndBoxes } from '../../engines/dotsAndBoxes/engine'
import { createGobblet } from '../../engines/gobblet/engine'
import { createGomoku } from '../../engines/gomoku/engine'
import { createMirrorMemoryState } from '../../engines/mirrorMemory/engine'
import { createQuoridor } from '../../engines/quoridor/engine'
import { createReversi } from '../../engines/reversi/engine'
import { createStroopState } from '../../engines/stroop/engine'
import { createTargetSumState } from '../../engines/targetSum/engine'
import { createXiangqi } from '../../engines/xiangqi/engine'
import { gameIds } from '../../types'
import { games, gamesById } from '../gamesCatalog'

describe('full 10-game catalog & engine smoke check', () => {
  it('registers all 10 games across 3 categories with complete 10-second rule cards', () => {
    expect(games).toHaveLength(10)
    expect(games.map((g) => g.id)).toEqual([...gameIds])
    expect(games.filter((g) => g.category === 'classic')).toHaveLength(4)
    expect(games.filter((g) => g.category === 'strategy')).toHaveLength(3)
    expect(games.filter((g) => g.category === 'realtime')).toHaveLength(3)

    for (const id of gameIds) {
      const meta = gamesById[id]
      expect(meta.name.length).toBeGreaterThan(0)
      expect(meta.ruleCard.rules).toHaveLength(3)
      expect(meta.ruleCard.tip.length).toBeGreaterThan(0)
      expect(meta.ruleCard.victory.length).toBeGreaterThan(0)
    }
  })

  it('initializes every pure TS game engine cleanly', () => {
    expect(createGomoku(15).board).toHaveLength(225)
    expect(createXiangqi().board.filter(Boolean)).toHaveLength(32)
    expect(createReversi().scores).toEqual([2, 2])
    expect(createChess().board.filter(Boolean)).toHaveLength(32)
    expect(createGobblet().cells).toHaveLength(9)
    expect(createQuoridor(7).wallsLeft).toEqual({ p1: 6, p2: 6 })
    expect(createDotsAndBoxes(4).boxes).toHaveLength(16)
    expect(createStroopState(10).targetScore).toBe(10)
    expect(createMirrorMemoryState(3).targets).toHaveLength(4)
    expect(createTargetSumState(5).tiles).toHaveLength(16)
  })
})
