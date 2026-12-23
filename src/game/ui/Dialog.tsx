'use client'
import { useEffect, useRef, type ReactNode } from 'react'
import { useGame } from '../state/store'

/** A panel over the paused game. Closing it, with Esc too, carries on. */
export default function Dialog({ open, label, className, children }: { open: boolean; label: string; className: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (open) dialog.current?.showModal()
    else dialog.current?.close()
  }, [open])
  return (
    <dialog ref={dialog} aria-label={label} onClose={() => { if (open) useGame.setState({ paused: false, map: false, reading: false }) }} className={`m-auto max-h-[calc(100dvh-2rem)] overflow-auto rounded-xl bg-ink p-6 text-white backdrop:bg-ink/60 ${className}`}>
      {children}
    </dialog>
  )
}
