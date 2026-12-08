import type { GameId } from '../../types'

export function GameIllustration({ id, className }: { id: GameId; className?: string }) {
  const pictures = {
    gomoku: <><path fill="#FFE0AB" d="m13 17 46-3 2 44-47 2Z"/><path d="M24 17l1 41m15-42 1 42m13-43 2 42M14 27l46-1m-46 13 46-1M15 51l45-2" stroke="#C18156"/><circle cx="25" cy="39" r="6" fill="#6E507D"/><circle cx="41" cy="26" r="6" fill="#FFF9ED"/><circle cx="41" cy="50" r="6" fill="#FF89AA"/><path d="M49 12l3-5m5 7 6-2" stroke="#C9456E"/></>,
    xiangqi: <><ellipse cx="28" cy="34" rx="17" ry="18" fill="#FFD0BF"/><ellipse cx="45" cy="45" rx="18" ry="17" fill="#FFE1AF"/><circle cx="45" cy="44" r="13" stroke="#CE6C55"/><text x="45" y="50" fill="#8C4250" stroke="none" textAnchor="middle" fontSize="17" fontWeight="800">帅</text><path d="m15 18 3-5m34 12 5-4"/></>,
    reversi: <><path fill="#BCEDE1" d="m14 17 44 1-1 42-44-2Z"/><path d="M36 18v40M14 38h43" stroke="#62AC9D"/><circle cx="25" cy="28" r="7" fill="#6B547E"/><circle cx="47" cy="48" r="7" fill="#6B547E"/><circle cx="46" cy="28" r="7" fill="#FFF9EF"/><circle cx="25" cy="48" r="7" fill="#FFF9EF"/></>,
    chess: <><path d="M16 52h42l-3 8H18Z" fill="#A78BFA"/><path fill="#F1ECFF" d="M23 51c1-10 10-15 15-22-6 1-9 5-14 6l-7-5 15-17 3-7 8 9c12 6 14 23 10 37Z"/><path d="M35 22h1m-14 25c5-2 20-3 32-1" /></>,
    gobblet: <><path fill="#FFD5E3" d="M35 55c-6-5-4-35 6-41 8-6 18-1 21 8 3 9 7 31-2 34-7 3-17 2-25-1Z"/><path fill="#FBE3A6" d="M12 58c-4-4 0-23 5-27 7-5 17-2 19 6 2 8 4 19-2 22-8 4-16 2-22-1Z"/><path d="M20 44v1m7-1v1m16-13v1m11-1v1m-9 9q4 4 8 0"/><path d="m12 22 3-5m4 5 4-3" stroke="#C9456E"/></>,
    quoridor: <><path d="m13 27 44-5 6 34-46 5Z" fill="#FFE8CE"/><path d="m23 27 5 32m9-32 5 30m11-21-36 5m43 4-43 7" stroke="#DDAB88"/><path fill="#FFA06B" d="m30 20 6-2 4 26-6 2Z"/><path fill="#8BDCCF" d="m44 47 19-3 1 6-19 3Z"/><circle cx="23" cy="44" r="6" fill="#A78BFA"/></>,
    'dots-and-boxes': <><path d="M17 18h38v39H17Z" stroke="#A486C3" strokeDasharray="2 5"/><path d="M17 18h19v19H17Z" fill="#F6DBFF" stroke="#8E65C7"/><path d="M36 37h19v20H36Z" fill="#FFE0ED" stroke="#C9456E"/><path d="m26 23 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#A78BFA" stroke="none"/><path d="M45 51q-8-5-3-7 2-1 3 2 2-3 4-2 4 3-4 7Z" fill="#FF7AA2" stroke="none"/>{[17, 36, 55].map(x => [18, 37, 57].map(y => <circle key={x+'-'+y} cx={x} cy={y} r="2.5" fill="#43384D" stroke="none"/>))}</>,
    stroop: <><path d="m17 15 35-4 7 42-38 5Z" fill="#BEC9FF"/><path d="m13 25 34-8 10 39-35 8Z" fill="#FFF6D0"/><text x="35" y="49" fill="#6868BF" stroke="none" textAnchor="middle" fontSize="23" fontWeight="800" transform="rotate(-11 35 45)">红</text><path d="m59 19 2-6m0 11 7-2" stroke="#C9456E"/></>,
    'mirror-memory': <><rect x="14" y="15" width="44" height="45" rx="9" fill="#D9E4FF"/><path d="M29 16v43m14-43v43M15 30h42M15 45h42" stroke="#ABB9E2"/><path d="m36 24 3 8 8 3-8 4-3 9-4-9-8-4 8-3Z" fill="#FFD166"/><path d="m57 13 2-6m3 10 5-3" stroke="#8F68BA"/></>,
    'target-sum': <><path d="M19 16c9-3 20 3 21 11 3 10-7 19-16 18C12 44 8 34 11 25c1-4 4-7 8-9Z" fill="#FFE0AC"/><path d="M45 29c9-3 20 3 21 11 3 10-7 20-16 19-12-1-16-11-13-20 1-4 4-8 8-10Z" fill="#FFA787"/><path d="M22 24h9l-6 12m23 5q9-6 10 0c0 4-6 5-9 11h10" stroke="#8A4F42"/><path d="M19 53v9m-5-4h10m31-37 3-5" stroke="#B86C43"/></>,
  }
  return <svg className={className} viewBox="0 0 72 72" fill="none" stroke="#43384D" strokeWidth="2.2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{pictures[id]}</svg>
}
