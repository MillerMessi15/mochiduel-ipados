import type { ButtonHTMLAttributes } from 'react'
import { soundEngine } from '../../audio/soundEngine'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: 'cream' | 'pink' | 'mint' | 'plain'
  tapSound?: boolean
}

export function MacaronButton({ tone = 'cream', tapSound = true, className = '', onClick, type = 'button', ...props }: Props) {
  return <button {...props} type={type} className={`macaron macaron-${tone} ${className}`} onClick={(event) => {
    if (tapSound) void soundEngine.play('tap')
    onClick?.(event)
  }} />
}
