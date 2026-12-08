// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { chooseGomokuMove } from '../ai'
import { createGomoku, playGomoku, undoGomokuTurn, undoMove } from '../engine'
import type { GomokuState } from '../types'
import type { Coord, Side } from '../../board'

function position(first: Coord[], second: Coord[], turn: Side = 'p1'): GomokuState {
  const start = createGomoku(15)
  const board = [...start.board]
  for (const [row, col] of first) board[row * 15 + col] = 'p1'
  for (const [row, col] of second) board[row * 15 + col] = 'p2'
  return { ...start, board, turn, moveCount: first.length + second.length }
}

describe('Gomoku rules', () => {
  it.each([13, 15] as const)('initializes a %i × %i board with P1 to move', (size) => {
    const state = createGomoku(size)
    expect(state.board).toEqual(Array(size ** 2).fill(null))
    expect(state.turn).toBe('p1')
    expect(createGomoku().boardSize).toBe(15)
  })

  it.each([[0, 1], [1, 0], [1, 1], [1, -1]])('finds a five in direction %i, %i', (dr, dc) => {
    const line: Coord[] = Array.from({ length: 5 }, (_, i) => [7 + (i - 2) * dr, 7 + (i - 2) * dc])
    const won = playGomoku(position(line.filter((_, i) => i !== 2), []), [7, 7])
    expect(won.winner).toBe('p1')
    expect(won.winningLine).toEqual(line)
  })

  it('keeps all six stones of a long line', () => {
    const won = playGomoku(position([], [[6, 2], [6, 3], [6, 4], [6, 6], [6, 7]], 'p2'), [6, 5])
    expect(won.winner).toBe('p2')
    expect(won.winningLine).toHaveLength(6)
    expect(playGomoku(won, [0, 0])).toBe(won)
    expect(undoMove(won, 1).winner).toBeNull()
  })

  it.each([[-1, 0], [0, 15], [0.5, 0], [8, 8]] as const)('rejects invalid point %i, %i', (row, col) => {
    const state = playGomoku(createGomoku(), [8, 8])
    expect(playGomoku(state, [row, col])).toBe(state)
  })

  it('declares a draw only after the last point is filled without a line', () => {
    const board = Array.from({ length: 225 }, (_, i) => (Math.floor(i / 15) + Math.floor((i % 15) / 2)) % 2 ? 'p2' : 'p1') as (Side | null)[]
    board[224] = null
    const state = { ...createGomoku(), board, turn: 'p2' as const, moveCount: 224 }
    expect(playGomoku(state, [14, 14]).winner).toBe('draw')
  })

  it('restores one 2P move and returns to P1 before or after an AI reply', () => {
    const empty = createGomoku()
    const pending = playGomoku(empty, [7, 7])
    const replied = playGomoku(pending, [8, 8])
    expect(undoMove(replied, 1)).toEqual(pending)
    expect(undoMove(replied, 0)).toBe(replied)
    expect(undoGomokuTurn(pending, 'ai')).toEqual(empty)
    expect(undoGomokuTurn(replied, 'ai')).toEqual(empty)
    expect(undoGomokuTurn(empty, 'ai')).toBe(empty)
    expect(pending.board[8 * 15 + 8]).toBeNull()
  })
})

describe('Gomoku AI', () => {
  it.each(['easy', 'medium', 'hard'] as const)('%s opens at the center', (difficulty) => {
    expect(chooseGomokuMove(createGomoku(13), difficulty, () => 0)).toEqual([6, 6])
  })

  it.each(['easy', 'medium', 'hard'] as const)('%s takes an immediate win even when under threat', (difficulty) => {
    const state = position([[5, 1], [5, 2], [5, 3], [5, 4], [9, 6]], [[5, 0], [9, 7], [9, 8], [9, 9], [9, 10]], 'p2')
    expect(chooseGomokuMove(state, difficulty, () => 0)).toEqual([9, 11])
  })

  it.each(['medium', 'hard'] as const)('%s blocks the only winning point of a blocked four', (difficulty) => {
    const state = position([[5, 1], [5, 2], [5, 3], [5, 4]], [[5, 0]], 'p2')
    expect(chooseGomokuMove(state, difficulty, () => 0)).toEqual([5, 5])
  })

  it('takes one of the two threatened points of a live four', () => {
    const state = position([[5, 3], [5, 4], [5, 5], [5, 6]], [[7, 7]], 'p2')
    expect([[5, 2], [5, 7]]).toContainEqual(chooseGomokuMove(state, 'medium', () => 0))
  })

  it('blocks a broken four and retains a legal fallback when the search budget expires', () => {
    const state = position([[5, 1], [5, 2], [5, 4], [5, 5]], [[7, 7]], 'p2')
    expect(chooseGomokuMove(state, 'medium', () => 0)).toEqual([5, 3])
    let clock = 0
    const opening = playGomoku(createGomoku(), [7, 7])
    const fallback = chooseGomokuMove(opening, 'hard', () => 0, () => clock += 500)
    expect(fallback && playGomoku(opening, fallback)).not.toBe(opening)
  })

  it('returns a legal hard move within 350 ms on a contested middle game', () => {
    const state = position([[6, 5], [6, 6], [7, 7], [9, 7], [9, 8], [5, 7]], [[8, 8], [8, 7], [8, 6], [6, 7], [7, 6], [9, 6]], 'p2')
    const start = performance.now()
    const move = chooseGomokuMove(state, 'hard', () => 0)
    expect(performance.now() - start).toBeLessThanOrEqual(350)
    expect(move && playGomoku(state, move)).not.toBe(state)
  })
})
