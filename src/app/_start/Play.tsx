'use client'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { Component, createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { profile } from '@/content/profile'
import Loading from './Loading'

const HASH = '#climb'
const Game = dynamic(() => import('@/game/Game'), { ssr: false })
const toResume = () => location.replace('/resume')

/** Anything that breaks in the game ends at the resume page. */
class Safety extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  componentDidCatch = toResume
  render = () => (this.state.failed ? null : this.props.children)
}

const hasWebGL = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch { return false }
}

const Start = createContext(() => {})

/** Swaps the start screen for the game. The browser's Back button returns to the start screen. */
export default function Play({ children }: { children: ReactNode }) {
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState<'on' | 'fading' | 'off'>('on')
  useEffect(() => {
    const sync = () => setPlaying((now) => now && location.hash === HASH)
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])
  const fade = useCallback(() => setLoading('fading'), [])
  const start = () => {
    if (!hasWebGL()) return toResume()
    window.history.pushState(null, '', HASH)
    setLoading('on')
    setPlaying(true)
  }
  if (!playing) return <Start value={start}>{children}</Start>
  return (
    <main className="fixed inset-0 overflow-hidden bg-ink text-white">
      <Safety>
        <Game onLeave={() => window.history.back()} onFail={toResume} onReady={fade} />
        {loading !== 'off' && <Loading done={loading === 'fading'} onGone={() => setLoading('off')} />}
      </Safety>
    </main>
  )
}

/** A plain link to the resume until JavaScript is ready, then the way into the game. */
export function StartButton({ className, children = profile.start.play }: { className: string; children?: ReactNode }) {
  const start = useContext(Start)
  return (
    <Link href="/resume" data-untracked className={className} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      start()
    }}>{children}</Link>
  )
}
