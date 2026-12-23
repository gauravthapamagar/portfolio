import Link from 'next/link'
import { profile } from '@/content/profile'
import Screen from './Screen'

/** Covers the game until its first frame is drawn, then fades. The resume stays one press away. */
export default function Loading({ done, onGone }: { done: boolean; onGone: () => void }) {
  return (
    <div inert={done} className={`absolute inset-0 z-10 transition-opacity duration-500 ${done ? 'opacity-0' : ''}`} onTransitionEnd={(e) => { if (e.target === e.currentTarget) onGone() }}>
      <Screen trail text={<p role="status">{profile.game.loading}</p>}>
        <Link href="/resume" className="btn">{profile.start.resume}</Link>
      </Screen>
    </div>
  )
}
