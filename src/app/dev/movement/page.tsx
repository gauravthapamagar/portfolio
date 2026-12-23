'use client'
// Temporary page that proves the controls. Removed in phase 8.
import dynamic from 'next/dynamic'

const Game = dynamic(() => import('./Game'), { ssr: false })

export default function MovementPage() {
  return (
    <main style={{ height: '100vh' }}>
      <Game />
    </main>
  )
}
