import Link from 'next/link'
import { profile } from '@/content/profile'

/** Covers the scene until the first frame is drawn. The resume stays one press away. No 3D imports: the start screen uses this. */
export default function Loading() {
  return (
    <div className="absolute inset-0 z-10 grid place-content-center justify-items-center gap-6 bg-ink p-6 text-center">
      <p role="status" className="text-xl font-bold">{profile.game.loading}</p>
      <Link href="/resume" className="btn">{profile.start.resume}</Link>
    </div>
  )
}
