import { useEffect, useRef, type ReactNode } from 'react'
import { MacaronButton } from './MacaronButton'

export function ModalFrame({ titleId, onClose, rotation = 0, drawer = false, children }: {
  titleId: string
  onClose: () => void
  rotation?: 0 | 180
  drawer?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return <dialog ref={ref} className={`dialog ${drawer ? 'dialog-drawer' : ''}`} aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); onClose() }}
    onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div className={`dialog-panel ${rotation === 180 ? 'rotate-p2' : ''}`}>
      <MacaronButton className="dialog-close" aria-label="关闭" onClick={onClose}>×</MacaronButton>
      {children}
    </div>
  </dialog>
}
