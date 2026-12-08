import type { PointerEvent, ReactNode } from 'react'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
}

export default function Modal({ title, onClose, children }: ModalProps) {
  function closeOnBackdrop(event: PointerEvent<HTMLDivElement>) {
    if (event.button === 0 && event.target === event.currentTarget) onClose()
  }

  return (
    <div className="modal-overlay" onPointerDown={closeOnBackdrop}>
      <div className="modal">
        <div className="modal-header">
          <h2>{title}</h2>
          <button type="button" className="btn-close" onClick={onClose} aria-label="Close">
            &times;
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}
