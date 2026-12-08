import { describe, expect, it } from 'vitest'
import { gamesById } from '../../../data/gamesCatalog'
import {
  buildTournamentLineup,
  buildTournamentMatchSetup,
  createTournament,
  recordTournamentResult,
  startTournamentMatch,
} from '../engine'

describe('tournament engine', () => {
  it('draws unique lineups for BO3/BO5 and pads category pools cleanly', () => {
    const bo3 = buildTournamentLineup({ bestOf: 3, selection: 'random' })
    expect(bo3).toHaveLength(3)
    expect(new Set(bo3).size).toBe(3)

    // Strategy only has 3 games; BO5 must keep all 3 unique + pad 2 unique games
    const bo5Strategy = buildTournamentLineup({ bestOf: 5, selection: 'random', category: 'strategy' })
    expect(bo5Strategy).toHaveLength(5)
    expect(new Set(bo5Strategy).size).toBe(5)

    const custom = buildTournamentLineup({ bestOf: 3, selection: 'custom', lineup: ['gomoku', 'chess', 'stroop'] })
    expect(custom).toEqual(['gomoku', 'chess', 'stroop'])
  })

  it('runs BO3 series with draw tie-breaker replay and crowns champion at 2 wins', () => {
    let t = createTournament({ bestOf: 3, selection: 'custom', lineup: ['gomoku', 'reversi', 'stroop'] })
    expect(t.winsNeeded).toBe(2)
    expect(t.status).toBe('intermission')

    t = startTournamentMatch(t)
    expect(t.status).toBe('playing')
    t = recordTournamentResult(t, 'p1')
    expect(t.scores).toEqual([1, 0])
    expect(t.currentIndex).toBe(1)

    // Match 2 draws -> must replay matchIndex 1 without advancing currentIndex
    t = startTournamentMatch(t)
    t = recordTournamentResult(t, 'draw')
    expect(t.lastMatchWasDraw).toBe(true)
    expect(t.currentIndex).toBe(1)
    expect(t.scores).toEqual([1, 0])

    // Replay Match 2 -> p2 wins (1:1)
    t = startTournamentMatch(t)
    t = recordTournamentResult(t, 'p2')
    expect(t.scores).toEqual([1, 1])
    expect(t.currentIndex).toBe(2)

    // Match 3 -> p1 wins 2:1 -> champion!
    const setup = buildTournamentMatchSetup(t, 'pvp', 'medium')
    expect(setup.game).toBe(gamesById.stroop)
    t = startTournamentMatch(t)
    t = recordTournamentResult(t, 'p1')
    expect(t.status).toBe('champion')
    expect(t.champion).toBe('p1')
    expect(t.results).toHaveLength(4)
  })
})
