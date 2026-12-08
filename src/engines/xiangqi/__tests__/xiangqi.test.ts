import { describe, expect, it } from 'vitest'
import { chooseXiangqiMove } from '../ai'
import {
  XIANGQI_SQUARES,
  agreeXiangqiDraw,
  areGeneralsFacing,
  createXiangqi,
  isXiangqiInCheck,
  legalXiangqiMoves,
  playXiangqi,
  undoXiangqiTurn,
  xiangqiIndex,
} from '../engine'
import type { XiangqiPiece, XiangqiState } from '../types'

function blankState(turn: 'p1' | 'p2' = 'p1'): XiangqiState {
  return {
    board: Array<XiangqiPiece | null>(XIANGQI_SQUARES).fill(null),
    turn,
    moveCount: 0,
    lastMove: null,
    inCheck: false,
    winner: null,
    endReason: null,
    captured: { p1: [], p2: [] },
    history: [],
  }
}

describe('xiangqi engine', () => {
  it('initializes standard 32 pieces and p1 opens', () => {
    const state = createXiangqi()
    const count = state.board.filter(Boolean).length
    expect(count).toBe(32)
    expect(state.turn).toBe('p1')
    expect(legalXiangqiMoves(state).length).toBe(44)
  })

  it('enforces horse-leg blocking (蹩马腿)', () => {
    const state = blankState('p1')
    const board = [...state.board]
    board[xiangqiIndex(9, 4)] = { side: 'p1', type: 'general' }
    board[xiangqiIndex(0, 3)] = { side: 'p2', type: 'general' }
    const horseSq = xiangqiIndex(7, 4)
    board[horseSq] = { side: 'p1', type: 'horse' }
    // Block upward leg at (6,4) and right leg at (7,5)
    board[xiangqiIndex(6, 4)] = { side: 'p1', type: 'soldier' }
    board[xiangqiIndex(7, 5)] = { side: 'p2', type: 'soldier' }

    const moves = legalXiangqiMoves({ ...state, board }, horseSq).map((m) => m.to)
    expect(moves).not.toContain(xiangqiIndex(5, 3))
    expect(moves).not.toContain(xiangqiIndex(5, 5))
    expect(moves).not.toContain(xiangqiIndex(6, 6))
    expect(moves).not.toContain(xiangqiIndex(8, 6))
    expect(moves).toContain(xiangqiIndex(6, 2))
    expect(moves).toContain(xiangqiIndex(8, 2))
  })

  it('enforces elephant-eye blocking (塞象眼) and prohibits crossing the river', () => {
    const state = blankState('p1')
    const board = [...state.board]
    board[xiangqiIndex(9, 4)] = { side: 'p1', type: 'general' }
    board[xiangqiIndex(0, 3)] = { side: 'p2', type: 'general' }
    const eleSq = xiangqiIndex(5, 2)
    board[eleSq] = { side: 'p1', type: 'elephant' }
    // Block eye at (6, 3)
    board[xiangqiIndex(6, 3)] = { side: 'p1', type: 'advisor' }

    const moves = legalXiangqiMoves({ ...state, board }, eleSq).map((m) => m.to)
    // Cannot cross river to row 3
    expect(moves).not.toContain(xiangqiIndex(3, 0))
    expect(moves).not.toContain(xiangqiIndex(3, 4))
    // Blocked by eye at (6, 3) to (7, 4)
    expect(moves).not.toContain(xiangqiIndex(7, 4))
    // Unblocked own half to (7, 0)
    expect(moves).toContain(xiangqiIndex(7, 0))
  })

  it('requires exactly one screen piece for cannon capture and none for movement', () => {
    const state = blankState('p1')
    const board = [...state.board]
    board[xiangqiIndex(9, 4)] = { side: 'p1', type: 'general' }
    board[xiangqiIndex(0, 3)] = { side: 'p2', type: 'general' }
    const cannonSq = xiangqiIndex(7, 1)
    board[cannonSq] = { side: 'p1', type: 'cannon' }
    board[xiangqiIndex(5, 1)] = { side: 'p1', type: 'soldier' } // screen
    board[xiangqiIndex(2, 1)] = { side: 'p2', type: 'chariot' } // capturable over 1 screen
    board[xiangqiIndex(1, 1)] = { side: 'p2', type: 'horse' } // behind 2 pieces, cannot capture

    const moves = legalXiangqiMoves({ ...state, board }, cannonSq).map((m) => m.to)
    expect(moves).toContain(xiangqiIndex(6, 1))
    expect(moves).not.toContain(xiangqiIndex(5, 1))
    expect(moves).not.toContain(xiangqiIndex(4, 1))
    expect(moves).toContain(xiangqiIndex(2, 1))
    expect(moves).not.toContain(xiangqiIndex(1, 1))
  })

  it('allows soldier horizontal movement only after crossing the river', () => {
    const state = blankState('p1')
    const board = [...state.board]
    board[xiangqiIndex(9, 4)] = { side: 'p1', type: 'general' }
    board[xiangqiIndex(0, 3)] = { side: 'p2', type: 'general' }
    const homeSoldier = xiangqiIndex(6, 4)
    const crossedSoldier = xiangqiIndex(4, 2)
    board[homeSoldier] = { side: 'p1', type: 'soldier' }
    board[crossedSoldier] = { side: 'p1', type: 'soldier' }

    const homeMoves = legalXiangqiMoves({ ...state, board }, homeSoldier).map((m) => m.to)
    expect(homeMoves).toEqual([xiangqiIndex(5, 4)])

    const crossedMoves = legalXiangqiMoves({ ...state, board }, crossedSoldier).map((m) => m.to)
    expect(crossedMoves).toEqual(
      expect.arrayContaining([xiangqiIndex(3, 2), xiangqiIndex(4, 1), xiangqiIndex(4, 3)]),
    )
    expect(crossedMoves).not.toContain(xiangqiIndex(5, 2))
  })

  it('rejects flying-general exposure (将帅照面) and self-check', () => {
    const state = blankState('p1')
    const board = [...state.board]
    board[xiangqiIndex(9, 4)] = { side: 'p1', type: 'general' }
    board[xiangqiIndex(0, 4)] = { side: 'p2', type: 'general' }
    const blockerSq = xiangqiIndex(5, 4)
    board[blockerSq] = { side: 'p1', type: 'chariot' }

    expect(areGeneralsFacing(board)).toBe(false)
    const blockerMoves = legalXiangqiMoves({ ...state, board }, blockerSq).map((m) => m.to)
    // Moving chariot off column 4 would expose generals facing!
    expect(blockerMoves).not.toContain(xiangqiIndex(5, 3))
    expect(blockerMoves).toContain(xiangqiIndex(4, 4))
  })

  it('detects check, checkmate (绝杀), and stalemate loss (困毙判负)', () => {
    // Checkmate: p1 chariot checks p2 general on (0,4); (1,4) is guarded by another p1 chariot on (1,0)
    const mateState = blankState('p1')
    const mateBoard = [...mateState.board]
    mateBoard[xiangqiIndex(9, 3)] = { side: 'p1', type: 'general' }
    mateBoard[xiangqiIndex(0, 4)] = { side: 'p2', type: 'general' }
    mateBoard[xiangqiIndex(1, 3)] = { side: 'p1', type: 'chariot' }
    mateBoard[xiangqiIndex(1, 0)] = { side: 'p1', type: 'chariot' }
    mateBoard[xiangqiIndex(0, 3)] = { side: 'p2', type: 'advisor' }
    mateBoard[xiangqiIndex(0, 5)] = { side: 'p2', type: 'advisor' }
    const beforeMate = { ...mateState, board: mateBoard }
    const afterMate = playXiangqi(beforeMate, { from: xiangqiIndex(1, 3), to: xiangqiIndex(0, 3) })
    expect(afterMate.inCheck).toBe(true)
    expect(afterMate.winner).toBe('p1')
    expect(afterMate.endReason).toBe('checkmate')

    // Stalemate (困毙): p2 has only general at (0, 3), not in check, all moves lead to check/facing
    const staleState = blankState('p1')
    const staleBoard = [...staleState.board]
    staleBoard[xiangqiIndex(9, 3)] = { side: 'p1', type: 'general' }
    staleBoard[xiangqiIndex(0, 3)] = { side: 'p2', type: 'general' }
    staleBoard[xiangqiIndex(1, 5)] = { side: 'p1', type: 'chariot' } // guards row 1
    staleBoard[xiangqiIndex(2, 4)] = { side: 'p1', type: 'chariot' } // moving to (2, 4) -> (0, 4) wait: guard col 4 & row 1
    // Put chariot at (3, 4) and move to (2, 4) -> wait p2 general can't move to (0, 4) if col 4 is guarded by chariot at (2,4) and row 1 guarded by chariot at (1,5)
    staleBoard[xiangqiIndex(2, 4)] = null
    staleBoard[xiangqiIndex(3, 4)] = { side: 'p1', type: 'chariot' }
    // Ensure p2 general at (0, 3) is NOT facing p1 general (p1 is at (9, 3) -> wait, move p1 general to (9, 5)!)
    staleBoard[xiangqiIndex(9, 3)] = null
    staleBoard[xiangqiIndex(9, 5)] = { side: 'p1', type: 'general' }
    staleBoard[xiangqiIndex(1, 5)] = null
    staleBoard[xiangqiIndex(1, 0)] = { side: 'p1', type: 'chariot' }
    const afterStale = playXiangqi(
      { ...staleState, board: staleBoard },
      { from: xiangqiIndex(3, 4), to: xiangqiIndex(2, 4) },
    )
    expect(isXiangqiInCheck(afterStale.board, 'p2')).toBe(false)
    expect(afterStale.winner).toBe('p1')
    expect(afterStale.endReason).toBe('stalemate')
  })

  it('supports 2p undo, 1p undo, and draw agreement', () => {
    let s = createXiangqi()
    s = playXiangqi(s, { from: xiangqiIndex(7, 1), to: xiangqiIndex(7, 4) }) // p1 cannon
    s = playXiangqi(s, { from: xiangqiIndex(0, 1), to: xiangqiIndex(2, 2) }) // p2 horse
    expect(s.moveCount).toBe(2)

    const undonePvp = undoXiangqiTurn(s, 'pvp')
    expect(undonePvp.moveCount).toBe(1)
    expect(undonePvp.turn).toBe('p2')

    const undoneAi = undoXiangqiTurn(s, 'ai')
    expect(undoneAi.moveCount).toBe(0)
    expect(undoneAi.turn).toBe('p1')

    const drawn = agreeXiangqiDraw(s)
    expect(drawn.winner).toBe('draw')
    expect(drawn.endReason).toBe('agreement')
  })

  it('returns legal moves for all 3 AI difficulties quickly and captures hanging chariot', () => {
    const start = createXiangqi()
    for (const diff of ['easy', 'medium', 'hard'] as const) {
      const t0 = Date.now()
      const move = chooseXiangqiMove(start, diff, () => 0.5)
      expect(Date.now() - t0).toBeLessThan(500)
      expect(move).not.toBeNull()
      expect(legalXiangqiMoves(start)).toContainEqual(move!)
    }

    const trap = blankState('p2')
    const board = [...trap.board]
    board[xiangqiIndex(9, 3)] = { side: 'p1', type: 'general' }
    board[xiangqiIndex(0, 4)] = { side: 'p2', type: 'general' }
    board[xiangqiIndex(5, 4)] = { side: 'p2', type: 'chariot' }
    board[xiangqiIndex(5, 7)] = { side: 'p1', type: 'chariot' } // undefended chariot
    const move = chooseXiangqiMove({ ...trap, board }, 'hard', () => 0.5)
    expect(move).toEqual({ from: xiangqiIndex(5, 4), to: xiangqiIndex(5, 7) })
  })
})
