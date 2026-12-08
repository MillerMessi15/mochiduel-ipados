import { mascots } from '../../data/personalization'
import type { MascotId } from '../../types'

export function MascotAvatar({ mascot, className, decorative = false }: {
  mascot: MascotId
  className?: string
  decorative?: boolean
}) {
  const heads = {
    bear: <path fill="#FBD1AD" d="M25 46C1 26 25 8 39 27c8-3 20-3 27 0 15-18 37-2 17 19 12 12 12 35-4 41-15 8-44 8-58-1C7 79 9 60 25 46Z" />,
    cat: <path fill="#F1ECFF" d="M22 47 17 18q1-7 7-3l21 16q10-2 21 0l22-15q6-4 6 3l-6 27c16 14 13 34-3 41-17 8-53 8-67-2C4 76 7 58 22 47Z" />,
    rabbit: <path fill="#FFF8EB" d="M30 47C20 28 18 4 31 5c11 0 17 20 18 33 4-1 8-1 12 0C62 24 71 4 82 6c12 3 4 30-6 42 18 8 23 28 8 38-15 10-51 10-65 0C5 76 12 54 30 47Z" />,
    shiba: <><path fill="#FFA971" d="M20 48 18 22q0-8 8-3l18 13q11-3 21 0l18-15q8-5 8 3l-4 27c21 18 15 38-6 43-17 5-42 5-58-1C5 82 3 62 20 48Z" /><path fill="#FFF8EB" stroke="none" d="M15 67c9-12 22-8 39 5 14-13 28-17 40-5 2 17-15 24-38 24-25 0-41-8-41-24Z" /></>,
    chick: <path fill="#FFD979" d="M20 52c3-11 13-20 25-22-7-11 3-17 9-5 4-13 15-7 12 4 16 3 27 13 30 29 3 18-6 31-28 34-24 4-50-1-56-16-5-11-1-19 8-24Z" />,
    cloud: <path fill="#FFE5EE" d="M23 49c-7-23 12-34 27-24 11-22 39-10 37 12 19-2 26 19 14 31 11 15-10 27-27 23-14 9-31 4-42 1C8 96-3 79 10 65c-2-8 3-14 13-16Z" />,
  }
  return <svg className={className} viewBox="0 0 110 100" role={decorative ? undefined : 'img'}
    aria-label={decorative ? undefined : mascots[mascot]} aria-hidden={decorative || undefined}
    fill="none" stroke="#43384D" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
    {heads[mascot]}
    {mascot === 'cat' && <path d="m25 24 11 10-8 4m58-13L75 34l8 3M18 64l-8-2m9 10-9 3m83-11 8-3m-8 11 8 3" stroke="#986BA9" strokeWidth="2" />}
    {mascot === 'rabbit' && <path d="M32 15q3 11 9 24m39-22q-6 11-12 23" stroke="#FF9EB6" strokeWidth="3.5" />}
    {mascot === 'cloud' && <g transform="rotate(14 77 25)"><path d="M66 21q11-7 21 1-1 16-10 20-8-4-11-21Z" fill="#FF7AA2" /><path d="M72 22q1-8 5-8t6 8" fill="#75C9AD"/><path d="M74 28h.5m6 3h.5m-5 4h.5" stroke="#fff" strokeWidth="1.8"/></g>}
    <path d="M36 40q7-5 16-5" stroke="#fff" strokeWidth="3.5" />
    <g fill="#F48EAA" stroke="none"><ellipse cx="32" cy="70" rx="8" ry="4.5" /><ellipse cx="79" cy="70" rx="8" ry="4.5" /></g>
    <path d="M41 61v3m28-3v3" strokeWidth="3.5" />
    {mascot === 'chick'
      ? <path d="M50 70q6-6 12 0-5 7-12 0Z" fill="#FFA06B" strokeWidth="2" />
      : <path d="M50 70q5 7 11 0" />}
  </svg>
}
