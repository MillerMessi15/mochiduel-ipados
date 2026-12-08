import type { HTMLAttributes } from 'react'

export function SketchCard({ tone = 'white', className = '', ...props }: HTMLAttributes<HTMLElement> & { tone?: 'white' | 'cream' }) {
  return <article className={`sketch-card sketch-${tone} ${className}`} {...props} />
}
