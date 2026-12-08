import { describe, expect, it } from 'vitest'
import { chooseChessMove } from '../ai'
import {
  CHESS_SQUARES,
  agreeChessDraw,
  chessIndex,
  chessPositionKey,
  createChess,
  isInsufficientMaterial,
  legalChessMoves,
  playChess,
  undoChessTurn,
} from '../engine'
import type { ChessPiece, ChessState } from '../types'

function blankChess(turn: 'p1' | 'p2' = 'p1'): ChessState {
  const board = Array<ChessPiece | null>(CHESS_SQUARES).fill(null)
  const castling = { p1K: false, p1Q: false, p2K: false, p2Q: false }
  return {
    board,
    turn,
    castling,
    enPassant: null,
    halfMoveClock: 0,
    moveCount: 0,
    lastMove: null,
    inCheck: false,
    winner: null,
    endReason: null,
    captured: { p1: [], p2: [] },
    positionCounts: { [chessPositionKey(board, turn, castling, null)]: 1 },
    history: [],
  }
}

describe('chess engine', () => {
  it('initializes standard 32 pieces and 20 legal opening moves', () => {
    const state = createChess()
    expect(state.board.filter(Boolean)).toHaveLength(32)
    expect(state.turn).toBe('p1')
    expect(legalChessMoves(state)).toHaveLength(20)
  })

  it('supports kingside and queenside castling and blocks castling through check', () => {
    const base = blankChess('p1')
    const board = [...base.board]
    board[chessIndex(7, 4)] = { side: 'p1', type: 'king' }
    board[chessIndex(7, 0)] = { side: 'p1', type: 'rook' }
    board[chessIndex(7, 7)] = { side: 'p1', type: 'rook' }
    board[chessIndex(0, 4)] = { side: 'p2', type: 'king' }
    const canCastle: ChessState = {
      ...base,
      board,
      castling: { p1K: true, p1Q: true, p2K: false, p2Q: false },
    }
    const moves = legalChessMoves(canCastle, chessIndex(7, 4)).map((m) => m.to)
    expect(moves).toContain(chessIndex(7, 6))
    expect(moves).toContain(chessIndex(7, 2))

    const afterCastle = playChess(canCastle, { from: chessIndex(7, 4), to: chessIndex(7, 6) })
    expect(afterCastle.board[chessIndex(7, 6)]).toEqual({ side: 'p1', type: 'king' })
    expect(afterCastle.board[chessIndex(7, 5)]).toEqual({ side: 'p1', type: 'rook' })

    // Attack f1 (7,5) with a black rook on (2,5): kingside castling must be illegal
    const attackedBoard = [...board]
    attackedBoard[chessIndex(2, 5)] = { side: 'p2', type: 'rook' }
    const blockedCastle: ChessState = { ...canCastle, board: attackedBoard }
    const blockedMoves = legalChessMoves(blockedCastle, chessIndex(7, 4)).map((m) => m.to)
    expect(blockedMoves).not.toContain(chessIndex(7, 6))
    expect(blockedMoves).toContain(chessIndex(7, 2))
  })

  it('supports en passant capture and emits all 4 promotion choices', () => {
    let s = createChess()
    s = playChess(s, { from: chessIndex(6, 4), to: chessIndex(4, 4) }) // e4
    s = playChess(s, { from: chessIndex(1, 0), to: chessIndex(2, 0) }) // a6
    s = playChess(s, { from: chessIndex(4, 4), to: chessIndex(3, 4) }) // e5
    s = playChess(s, { from: chessIndex(1, 3), to: chessIndex(3, 3) }) // d5 (double push)
    expect(s.enPassant).toBe(chessIndex(2, 3))

    const epMoves = legalChessMoves(s, chessIndex(3, 4))
    expect(epMoves).toContainEqual({ from: chessIndex(3, 4), to: chessIndex(2, 3) })
    const afterEp = playChess(s, { from: chessIndex(3, 4), to: chessIndex(2, 3) })
    expect(afterEp.board[chessIndex(3, 3)]).toBeNull()
    expect(afterEp.captured.p1).toContain('pawn')

    // Promotion
    const promoBase = blankChess('p1')
    const promoBoard = [...promoBase.board]
    promoBoard[chessIndex(7, 4)] = { side: 'p1', type: 'king' }
    promoBoard[chessIndex(0, 7)] = { side: 'p2', type: 'king' }
    promoBoard[chessIndex(1, 0)] = { side: 'p1', type: 'pawn' }
    const promoMoves = legalChessMoves({ ...promoBase, board: promoBoard }, chessIndex(1, 0))
    expect(promoMoves.map((m) => m.promotion).sort()).toEqual(['bishop', 'knight', 'queen', 'rook'])
    const promoted = playChess({ ...promoBase, board: promoBoard }, {
      from: chessIndex(1, 0), to: chessIndex(0, 0), promotion: 'knight',
    })
    expect(promoted.board[chessIndex(0, 0)]).toEqual({ side: 'p1', type: 'knight' })
  })

  it('detects checkmate (Fools Mate) and stalemate draw', () => {
    let s = createChess()
    s = playChess(s, { from: chessIndex(6, 5), to: chessIndex(5, 5) }) // f3
    s = playChess(s, { from: chessIndex(1, 4), to: chessIndex(3, 4) }) // e5
    s = playChess(s, { from: chessIndex(6, 6), to: chessIndex(4, 6) }) // g4
    s = playChess(s, { from: chessIndex(0, 3), to: chessIndex(4, 7) }) // Qh4#
    expect(s.inCheck).toBe(true)
    expect(s.winner).toBe('p2')
    expect(s.endReason).toBe('checkmate')

    // Stalemate: p2 king on a8 (0,0), p1 king on b6 (2,1), p1 queen moves c6 -> c7 (1,2)
    const stale = blankChess('p1')
    const sb = [...stale.board]
    sb[chessIndex(0, 0)] = { side: 'p2', type: 'king' }
    sb[chessIndex(2, 1)] = { side: 'p1', type: 'king' }
    sb[chessIndex(2, 2)] = { side: 'p1', type: 'queen' }
    const afterStale = playChess({ ...stale, board: sb }, { from: chessIndex(2, 2), to: chessIndex(1, 2) })
    expect(afterStale.inCheck).toBe(false)
    expect(afterStale.winner).toBe('draw')
    expect(afterStale.endReason).toBe('stalemate')
  })

  it('detects insufficient material, threefold repetition, and 50-move rule draws', () => {
    // Insufficient material: K+B vs K+B same color
    const ins = blankChess('p1')
    const ib = [...ins.board]
    ib[chessIndex(7, 4)] = { side: 'p1', type: 'king' }
    ib[chessIndex(0, 4)] = { side: 'p2', type: 'king' }
    ib[chessIndex(5, 2)] = { side: 'p1', type: 'bishop' } // (5+2)=7 odd
    ib[chessIndex(2, 1)] = { side: 'p2', type: 'bishop' } // (2+1)=3 odd
    expect(isInsufficientMaterial(ib)).toBe(true)

    // 50-move clock reaching 100 half-moves
    const fifty = blankChess('p1')
    const fb = [...fifty.board]
    fb[chessIndex(7, 4)] = { side: 'p1', type: 'king' }
    fb[chessIndex(0, 4)] = { side: 'p2', type: 'king' }
    fb[chessIndex(6, 0)] = { side: 'p1', type: 'rook' }
    const nearFifty = playChess({ ...fifty, board: fb, halfMoveClock: 99 }, {
      from: chessIndex(6, 0), to: chessIndex(6, 1),
    })
    expect(nearFifty.winner).toBe('draw')
    expect(nearFifty.endReason).toBe('fifty-move')

    // Threefold repetition via knight shuffling
    let rep = createChess()
    const cycle = () => {
      rep = playChess(rep, { from: chessIndex(7, 6), to: chessIndex(5, 5) })
      rep = playChess(rep, { from: chessIndex(0, 6), to: chessIndex(2, 5) })
      rep = playChess(rep, { from: chessIndex(5, 5), to: chessIndex(7, 6) })
      rep = playChess(rep, { from: chessIndex(2, 5), to: chessIndex(0, 6) })
    }
    cycle()
    expect(rep.winner).toBeNull()
    cycle()
    expect(rep.winner).toBe('draw')
    expect(rep.endReason).toBe('repetition')
  })

  it('supports 2p undo, 1p undo, draw agreement, and all 3 AI difficulties', () => {
    let s = createChess()
    s = playChess(s, { from: chessIndex(6, 4), to: chessIndex(4, 4) })
    s = playChess(s, { from: chessIndex(1, 4), to: chessIndex(3, 4) })
    expect(undoChessTurn(s, 'pvp').moveCount).toBe(1)
    expect(undoChessTurn(s, 'ai').moveCount).toBe(0)
    expect(agreeChessDraw(s).winner).toBe('draw')

    const start = createChess()
    for (const diff of ['easy', 'medium', 'hard'] as const) {
      const t0 = Date.now()
      const move = chooseChessMove(start, diff, () => 0.5)
      expect(Date.now() - t0).toBeLessThan(500)
      expect(move).not.toBeNull()
      expect(legalChessMoves(start)).toContainEqual(move!)
    }

    // Mate-in-1 detection by hard AI
    const mateIn1 = blankChess('p2')
    const mb = [...mateIn1.board]
    mb[chessIndex(0, 4)] = { side: 'p2', type: 'king' }
    mb[chessIndex(7, 7)] = { side: 'p1', type: 'king' }
    mb[chessIndex(2, 6)] = { side: 'p2', type: 'rook' }
    mb[chessIndex(1, 6)] = { side: 'p2', type: 'queen' }
    const matePos = { ...mateIn1, board: mb }
    const best = chooseChessMove(matePos, 'hard', () => 0.5)
    expect(best).not.toBeNull()
    const afterMate = playChess(matePos, best!)
    expect(afterMate.winner).toBe('p2')
    expect(afterMate.endReason).toBe('checkmate')
  })
})
