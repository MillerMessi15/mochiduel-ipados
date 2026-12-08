import type { ChessPieceType } from '../../engines/chess/types'

export function ChessPieceSvg({ type, side }: { type: ChessPieceType; side: 'p1' | 'p2' }) {
  const fill = side === 'p1' ? 'var(--player-light)' : 'var(--player-color)'
  const band = side === 'p1' ? 'var(--player-color)' : 'var(--player-light)'

  return (
    <svg viewBox="0 0 48 48" className="chess-piece-svg" aria-hidden="true">
      {type === 'pawn' && (
        <g stroke="var(--ink-primary)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 40h20c1.4 0 2-1.2 1.6-2.4-.9-2.7-3.4-4.8-6.4-5.4L27.5 23h-7l-1.7 9.2c-3 .6-5.5 2.7-6.4 5.4C12 38.8 12.6 40 14 40Z" fill={fill} />
          <circle cx="24" cy="15.5" r="7" fill={fill} />
          <path d="M19 36h10" stroke={band} strokeWidth="2.6" />
        </g>
      )}
      {type === 'rook' && (
        <g stroke="var(--ink-primary)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 40h22v-4l-3-3V18l2-2V10h-4v3h-4v-3h-4v3h-4v-3h-4v6l2 2v15l-3 3v4Z" fill={fill} />
          <path d="M17 33h14" stroke={band} strokeWidth="2.6" />
        </g>
      )}
      {type === 'knight' && (
        <g stroke="var(--ink-primary)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 40h20v-4l-2-3c.5-7.5-1.4-16.2-8-21l-1-3-3 2-3-2-.5 3.5C13 15 11.5 19.5 12 23c.3 1.8 2 2.4 3.5 1.8l4.5-1.8c.5 3.2-2.2 6.8-5.2 9.4L14 36v4Z" fill={fill} />
          <circle cx="19" cy="17.5" r="1.4" fill="var(--ink-primary)" stroke="none" />
          <path d="M16 36h16" stroke={band} strokeWidth="2.6" />
        </g>
      )}
      {type === 'bishop' && (
        <g stroke="var(--ink-primary)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="24" cy="9.5" r="2.6" fill={band} />
          <path d="M14 40h20v-3.5l-3-2.5 1.5-8.5c0-6.5-3.8-11.5-8.5-13.5-4.7 2-8.5 7-8.5 13.5L17 34l-3 2.5V40Z" fill={fill} />
          <path d="M21 19l6 6M27 19l-6 6" stroke="var(--ink-primary)" strokeWidth="2.1" />
          <path d="M17 35h14" stroke={band} strokeWidth="2.6" />
        </g>
      )}
      {type === 'queen' && (
        <g stroke="var(--ink-primary)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 40h22v-3.5l-2.5-2.5L36 16l-6.5 6L24 12l-5.5 10L12 16l3.5 18-2.5 2.5V40Z" fill={fill} />
          {[12, 24, 36].map((cx, i) => (
            <circle key={cx} cx={cx} cy={i === 1 ? 10 : 14} r="2.3" fill={band} />
          ))}
          <path d="M16 35h16" stroke={band} strokeWidth="2.6" />
        </g>
      )}
      {type === 'king' && (
        <g stroke="var(--ink-primary)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 7v7M20.5 10.5h7" />
          <path d="M13 40h22v-3.5l-2.5-2.5 2-12c.4-4-2.8-7-6.5-7-2 0-3.3 1-4 2-.7-1-2-2-4-2-3.7 0-6.9 3-6.5 7l2 12-2.5 2.5V40Z" fill={fill} />
          <path d="M16 35h16" stroke={band} strokeWidth="2.6" />
        </g>
      )}
    </svg>
  )
}
