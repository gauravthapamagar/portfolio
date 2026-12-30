'use client'
// What a stop has to show, over the paused game: the same pictures and words as on the home page.
import Card, { PICTURES } from '@/app/_work/Card'
import { profile } from '@/content/profile'
import { useGame } from '../state/store'
import Dialog from './Dialog'

/** The keyboard starts on the way back to the climb, not on a link that leaves it. React drops `autoFocus` before the dialog opens, so it is set by hand. */
const first = (button: HTMLButtonElement | null) => button?.setAttribute('autofocus', '')

export default function Panel() {
  const open = useGame((s) => s.reading), stop = useGame((s) => s.atStop) ?? 0
  const piece = profile.panels[stop] ?? profile.panels[0], wide = piece.id in PICTURES
  return (
    <Dialog open={open} label={piece.title} className={`${wide ? 'w-[min(58rem,calc(100vw-2rem))]' : 'w-[min(34rem,calc(100vw-2rem))]'} max-w-none! flex-col overflow-hidden! bg-paper! p-0! text-ink! open:flex`}>
      {open && ( // the picture is only asked for now
        <>
          <div className={`min-h-0 overflow-y-auto p-6 text-[1.0625rem] leading-relaxed short:p-4 short:text-base short:leading-snug ${wide ? 'grid items-start gap-x-7 gap-y-4 sm:grid-cols-2' : ''}`}>
            <Card piece={piece} as="h2" sizes="(max-width: 639px) 100vw, 27rem" className="" target="_blank" />
          </div>
          <div className="shrink-0 border-t border-ink/15 px-6 py-3 short:px-4 short:py-2">
            <button ref={first} className="btn btn-main focus-visible:outline-ink!" onClick={() => useGame.setState({ paused: false, reading: false })}>{profile.game.resume}</button>
          </div>
        </>
      )}
    </Dialog>
  )
}
