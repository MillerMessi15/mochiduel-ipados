// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { chooseReversiMove } from '../ai'
import { createReversi, legalReversiMoves, playReversi, undoReversi, undoReversiTurn } from '../engine'
import type { ReversiState } from '../types'
import type { Coord, Side } from '../../board'

function position(rows: string[], turn: Side): ReversiState {
  const board = [...rows.join('')].map((cell) => cell === '0' ? null : cell === '1' ? 'p1' as const : 'p2' as const)
  const scores = [board.filter((cell) => cell === 'p1').length, board.filter((cell) => cell === 'p2').length] as const
  return { ...createReversi(), board, turn, scores, moveCount: scores[0] + scores[1] - 4 }
}

const corner = position(["01021010","00112110","01112110","01012210","01112112","00011122","00212202","00002100"], 'p2')

describe('Reversi rules', () => {
  it('sets the specified central four and four legal openings', () => {
    const state = createReversi()
    expect([state.board[27], state.board[28], state.board[35], state.board[36]]).toEqual(['p2', 'p1', 'p1', 'p2'])
    expect(state.turn).toBe('p1')
    expect(state.scores).toEqual([2, 2])
    expect(legalReversiMoves(state)).toEqual([[2, 3], [3, 2], [4, 5], [5, 4]])
  })

  it('flips one direction and records the last move, flips and counts', () => {
    const opening = createReversi()
    const next = playReversi(opening, [2, 3])
    expect(next.board[27]).toBe('p1')
    expect(next.lastMove).toEqual([2, 3])
    expect(next.lastFlipped).toEqual([[3, 3]])
    expect(next.scores).toEqual([4, 1])
    expect(next.turn).toBe('p2')
    expect(opening.board[27]).toBe('p2')
  })

  it('flips all closing directions in one move', () => {
    const state = position(["01021010","00112100","01111220","01011220","01111122","00011112","00201102","00000100"], 'p1')
    const next = playReversi(state, [1, 6])
    expect(next.lastFlipped).toEqual(expect.arrayContaining([[2, 5], [2, 6], [3, 6], [4, 6]]))
    expect(next.lastFlipped).toHaveLength(4)
    expect(next.scores).toEqual([state.scores[0] + 5, state.scores[1] - 4])
  })

  it.each([[0, 0], [3, 3], [8, 0], [0, 4.5]] as const)('rejects invalid move %i, %i', (row, col) => {
    const state = createReversi()
    expect(playReversi(state, [row, col])).toBe(state)
  })

  it('passes only the player without a legal move', () => {
    const state = position(["22222220","21112222","21121222","21112122","21221211","22222120","22222211","21111111"], 'p1')
    const next = playReversi(state, [5, 7])
    expect(next.passedPlayer).toBe('p2')
    expect(next.turn).toBe('p1')
    expect(next.winner).toBeNull()
    expect(legalReversiMoves(next)).toEqual([[0, 7]])
  })

  it('ends with empty squares when neither side can move', () => {
    const state = position(["11111111","11111111","11221111","11122111","11112111","11111111","21111122","11111100"], 'p1')
    const next = playReversi(state, [7, 7])
    expect(next.winner).toBe('p1')
    expect(next.board).toContain(null)
    expect(next.passedPlayer).toBeNull()
    expect(legalReversiMoves(next)).toEqual([])
    expect(playReversi(next, [7, 6])).toBe(next)
  })

  it('declares equal final counts a draw and reverses a terminal move', () => {
    const state = position(["21111111","22121112","21211122","22112122","20111222","11121122","11222222","11111111"], 'p2')
    const terminal = playReversi(state, [4, 1])
    expect(terminal.winner).toBe('draw')
    expect(terminal.scores).toEqual([32, 32])
    expect(undoReversi(terminal, 1)).toEqual(state)
  })

  it('rewinds to the last human turn across repeated AI moves after a pass', () => {
    const human = position(["21111112","21111110","21211211","22121100","22211111","22222211","22222211","22222220"], 'p1')
    const ai = playReversi(human, [3, 6])
    expect(ai.turn).toBe('p2')
    const passed = playReversi(ai, [7, 7])
    expect(passed.passedPlayer).toBe('p1')
    const repeated = playReversi(passed, [1, 7])
    expect(repeated).not.toBe(passed)
    expect(undoReversiTurn(repeated, 'pvp')).toEqual(passed)
    expect(undoReversiTurn(repeated, 'ai')).toEqual(human)
    expect(undoReversiTurn(ai, 'ai')).toEqual(human)
    expect(undoReversiTurn(createReversi(), 'ai').moveCount).toBe(0)
  })
})

describe('Reversi AI', () => {
  it.each(['medium', 'hard'] as const)('%s prioritizes a legal corner', (difficulty) => {
    const moves = legalReversiMoves(corner)
    const corners = moves.filter(([row, col]) => [0, 7].includes(row) && [0, 7].includes(col))
    expect(corners.length).toBeGreaterThan(0)
    expect(moves.length).toBeGreaterThan(corners.length)
    expect(corners).toContainEqual(chooseReversiMove(corner, difficulty, () => 0))
  })

  it.each(['easy', 'medium', 'hard'] as const)('%s returns a legal move within 350ms', (difficulty) => {
    const started = performance.now()
    const selected = chooseReversiMove(corner, difficulty, () => 0.3)
    expect(performance.now() - started).toBeLessThanOrEqual(350)
    expect(legalReversiMoves(corner)).toContainEqual(selected)
  })

  it('solves a 12-empty ending where taking an available corner gives a smaller final margin', () => {
    const state = position(["11220120","01220220","22122221","00122121","00021211","11212122","02121102","22211111"], 'p1')
    // Exhaustive reference enumeration: (6,6) wins by 14 discs; (0,7) wins by 12.
    expect(state.board.filter((stone) => stone === null)).toHaveLength(12)
    expect(legalReversiMoves(state)).toContainEqual([0, 7])
    expect(chooseReversiMove(state, 'hard', () => 0, () => 0)).toEqual([6, 6])
  })

  it('chooses the exact best final disc margin in a small solvable ending', () => {
    const state = position(["22222220","21112222","21121222","21112122","21221211","22222120","22222211","21111111"], 'p1')
    function outcome(node: ReversiState): number {
      if (node.winner) return node.scores[0] - node.scores[1]
      const margins = legalReversiMoves(node).map((move) => outcome(playReversi(node, move)))
      return node.turn === 'p1' ? Math.max(...margins) : Math.min(...margins)
    }
    const chosen = chooseReversiMove(state, 'hard', () => 0) as Coord
    const possible = legalReversiMoves(state).map((move) => outcome(playReversi(state, move)))
    expect(outcome(playReversi(state, chosen))).toBe(Math.max(...possible))
  })
})
