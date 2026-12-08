import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearHistory, loadState, recordMatchResult, resetAll, saveState, updatePlayers, updateSettings,
} from '../storage'

const key = 'mochiduel.v1'

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('mochiduel.v1', () => {
  it('loads fresh defaults and initializes all ten stat entries', () => {
    const state = loadState()
    expect(state.players).toEqual([
      { nickname: '麻薯一号', mascotId: 'bear', colorThemeId: 'strawberry' },
      { nickname: '麻薯二号', mascotId: 'cat', colorThemeId: 'mint' },
    ])
    expect(state.settings).toMatchObject({ muted: false, posture: 'face-to-face', playMode: 'pvp' })
    expect(Object.keys(state.stats)).toHaveLength(10)
  })

  it('persists settings and player changes without replacing unrelated fields', () => {
    const initial = loadState()
    saveState({ ...initial, settings: { ...initial.settings, aiDifficulty: 'hard' } })
    updateSettings({ muted: true })
    updatePlayers([{ ...initial.players[0], nickname: '栗子' }, initial.players[1]])
    expect(loadState()).toMatchObject({
      players: [{ nickname: '栗子' }, { nickname: '麻薯二号' }],
      settings: { aiDifficulty: 'hard', muted: true },
    })
    expect(JSON.parse(localStorage.getItem(key) ?? '{}').version).toBe(1)
  })

  it.each(['{broken', '{"version":2}', '{"version":1}', '{"version":1,"players":[null,null]}'])(
    'restores defaults for malformed or incompatible data (%s)', (value) => {
      const defaults = loadState()
      localStorage.setItem(key, value)
      expect(loadState()).toEqual(defaults)
    },
  )

  it('keeps P1 color and moves P2 to a different theme on write', () => {
    const [first, second] = loadState().players
    updatePlayers([first, { ...second, colorThemeId: first.colorThemeId }])
    const [p1, p2] = loadState().players
    expect(p1.colorThemeId).toBe(first.colorThemeId)
    expect(p2.colorThemeId).not.toBe(p1.colorThemeId)
  })

  it('keeps only the newest twenty records while retaining cumulative game totals', () => {
    for (let index = 0; index < 23; index++) {
      recordMatchResult({
        id: String(index), playedAt: new Date(index * 1000).toISOString(), gameId: 'gomoku',
        mode: index % 4 === 3 ? 'ai' : 'pvp',
        winner: (['p1', 'p2', 'draw', 'ai'] as const)[index % 4], tournament: false,
      })
    }
    const state = loadState()
    expect(state.history.map(({ id }) => id)).toEqual(Array.from({ length: 20 }, (_, i) => String(22 - i)))
    expect(state.stats.gomoku).toEqual({ total: 23, p1Wins: 6, p2Wins: 6, draws: 6, aiWins: 5 })
    expect(state.stats.chess.total).toBe(0)
  })

  it('counts a repeated terminal record only once', () => {
    const match = { id: 'same-round', playedAt: new Date().toISOString(), gameId: 'reversi', mode: 'ai', winner: 'ai', tournament: false } as const
    recordMatchResult(match)
    const duplicate = recordMatchResult(match)
    expect(duplicate.history).toEqual([match])
    expect(duplicate.stats.reversi).toMatchObject({ total: 1, aiWins: 1, p2Wins: 0 })
  })
  it('clears records and totals while preserving preferences and can reset the profile', () => {
    updateSettings({ muted: true })
    recordMatchResult({ id: '1', playedAt: new Date().toISOString(), gameId: 'gomoku', mode: 'pvp', winner: 'p1', tournament: false })
    expect(clearHistory()).toMatchObject({ history: [], stats: { gomoku: { total: 0 } }, settings: { muted: true } })
    expect(resetAll().settings.muted).toBe(false)
    expect(localStorage.getItem(key)).toBeNull()
  })

  it('degrades to in-memory updates when storage operations throw', () => {
    resetAll()
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new Error('blocked') })
    expect(() => updateSettings({ muted: true })).not.toThrow()
    expect(loadState().settings.muted).toBe(true)
    expect(() => resetAll()).not.toThrow()
  })
})
