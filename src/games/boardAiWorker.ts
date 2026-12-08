import { chooseChessMove } from '../engines/chess/ai'
import type { ChessMove, ChessPosition } from '../engines/chess/types'
import { chooseDotsMove } from '../engines/dotsAndBoxes/ai'
import type { DotsMove, DotsPosition } from '../engines/dotsAndBoxes/types'
import { chooseGobbletMove } from '../engines/gobblet/ai'
import type { GobbletMove, GobbletPosition } from '../engines/gobblet/types'
import { chooseGomokuMove } from '../engines/gomoku/ai'
import type { GomokuPosition } from '../engines/gomoku/types'
import { chooseQuoridorMove } from '../engines/quoridor/ai'
import type { QuoridorMove, QuoridorPosition } from '../engines/quoridor/types'
import { chooseReversiMove } from '../engines/reversi/ai'
import type { ReversiPosition } from '../engines/reversi/types'
import { chooseXiangqiMove } from '../engines/xiangqi/ai'
import type { XiangqiMove, XiangqiPosition } from '../engines/xiangqi/types'
import type { AIDifficulty } from '../types'

export type AiRequest =
  | { game: 'gomoku'; position: GomokuPosition; difficulty: AIDifficulty }
  | { game: 'reversi'; position: ReversiPosition; difficulty: AIDifficulty }
  | { game: 'xiangqi'; position: XiangqiPosition; difficulty: AIDifficulty }
  | { game: 'chess'; position: ChessPosition; difficulty: AIDifficulty }
  | { game: 'gobblet'; position: GobbletPosition; difficulty: AIDifficulty }
  | { game: 'quoridor'; position: QuoridorPosition; difficulty: AIDifficulty }
  | { game: 'dots-and-boxes'; position: DotsPosition; difficulty: AIDifficulty }

export type AiMoveResult =
  | ReturnType<typeof chooseGomokuMove>
  | XiangqiMove
  | ChessMove
  | GobbletMove
  | QuoridorMove
  | DotsMove
  | null

self.onmessage = ({ data }: MessageEvent<AiRequest>) => {
  let move: AiMoveResult = null
  if (data.game === 'gomoku') move = chooseGomokuMove(data.position, data.difficulty)
  else if (data.game === 'reversi') move = chooseReversiMove(data.position, data.difficulty)
  else if (data.game === 'xiangqi') move = chooseXiangqiMove(data.position, data.difficulty)
  else if (data.game === 'chess') move = chooseChessMove(data.position, data.difficulty)
  else if (data.game === 'gobblet') move = chooseGobbletMove(data.position, data.difficulty)
  else if (data.game === 'quoridor') move = chooseQuoridorMove(data.position, data.difficulty)
  else if (data.game === 'dots-and-boxes') move = chooseDotsMove(data.position, data.difficulty)
  self.postMessage(move)
}
