'use client'
import { useEffect, useState } from 'react'
import { profile } from '@/content/profile'
import { CHECKPOINTS } from '../state/checkpoints'
import { useGame } from '../state/store'
import { CELLS, corners } from '../world/terrain'
import { TRAIL_LENGTH, trailAt } from '../world/trail'
import Dialog from './Dialog'
import { stats } from './stats'

const { game: copy, stops } = profile
// The mountain seen from the valley, one unit per metre, the same way round as on the start screen
const TOP = 60
const line = (points: number[][]) => points.map(([x, y]) => `${x.toFixed(1)},${(TOP - y).toFixed(1)}`).join(' ')
const point = (s: number) => { const p = trailAt(s, { x: 0, y: 0, z: 0 }); return [p.x, p.y] }
const trail = (from: number, to: number) => line(Array.from({ length: Math.max(2, Math.ceil(to - from)) }, (_, i, all = Math.max(2, Math.ceil(to - from))) => point(from + ((to - from) * i) / (all - 1))))
const skyline = () => Array.from({ length: CELLS / 2 + 1 }, (_, i) => {
  let x = 0, high = -5
  for (let j = 0; j <= CELLS; j++) {
    const k = (j * (CELLS + 1) + i * 2) * 3
    x = corners[k]
    high = Math.max(high, corners[k + 1])
  }
  return [x, high]
})
const MOUNTAIN = line([[-75, -9], ...skyline(), [75, -9]]), TRAIL = trail(0, TRAIL_LENGTH)
const PINS = CHECKPOINTS.map(point)

export default function TrailMap() {
  const open = useGame((s) => s.map)
  const checkpoint = useGame((s) => s.checkpoint)
  const found = useGame((s) => s.found)
  const { visit } = useGame.getState()
  const [here, setHere] = useState(0)
  useEffect(() => useGame.subscribe((now, before) => { if (now.map && !before.map) setHere(stats.progress) }), [])
  const [x, y] = point(here)
  return (
    <Dialog open={open} label={copy.mapTitle} className="w-[min(60rem,calc(100vw-2rem))]">
      <h2 className="text-2xl font-extrabold">{copy.mapTitle}</h2>
      <p className="text-frost">{copy.mapText}</p>
      <div className="mt-4 grid items-center gap-5 sm:grid-cols-[1.35fr_1fr]">
        {/* The buttons beside it say the same, so screen readers skip the drawing */}
        <svg viewBox="-52 -1 102 66" className="w-full rounded-lg" aria-hidden>
          <defs><clipPath id="snow"><path d={`M-75 -9H75V${TOP - 27}l-8 3-7-4-9 5-8-4-8 5-9-4-8 4-9-5-8 4-9-4-8 5-9-4-8 4-9-3-8 2Z`} /></clipPath></defs>
          <rect x="-75" y="-9" width="150" height="80" fill="#8f6aa6" />
          <polygon points={MOUNTAIN} fill="#4f3f74" />
          <polygon points={MOUNTAIN} fill="#fff4f0" clipPath="url(#snow)" />
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <polyline points={TRAIL} stroke="#1e2a40" strokeWidth="2.2" />
            <polyline points={TRAIL} stroke="#e4b98a" strokeWidth="1.2" />
            <polyline points={trail(0, here)} stroke="#ffc62e" strokeWidth="1.2" />
          </g>
          {PINS.map(([px, py], i) => (
            <g key={i} className="cursor-pointer" transform={`translate(${px} ${TOP - py})`} onClick={() => visit(i)}>
              <rect x="-3" y="-3" width="6" height="6" rx="1.4" fill="#ffc62e" stroke="#1e2a40" strokeWidth="0.7" />
              <text y="1.45" textAnchor="middle" fontSize="4.2" fontWeight="800" fill="#1e2a40">{i + 1}</text>
            </g>
          ))}
          <g transform={`translate(${x} ${TOP - y - 3.4})`}><path d="M0 2.2-2.1-1.4H2.1Z" fill="#e0342f" stroke="#fff" strokeWidth="0.6" /></g>
        </svg>
        <ol className="grid gap-1.5">
          {stops.map((stop, i) => (
            <li key={stop.name}>
              <button className="flex min-h-12 w-full items-center gap-3 rounded-lg bg-white/10 py-1.5 pr-3 pl-1.5 text-left leading-tight hover:bg-white/20" aria-current={i === checkpoint || undefined} onClick={() => visit(i)}>
                <b className="grid size-9 shrink-0 place-items-center rounded-lg bg-sun text-lg font-extrabold text-ink">{i + 1}</b>
                <span className="grow"><b className="block">{stop.name}</b><span className="block text-sm text-frost">{stop.about} {'simulation' in stop && copy.simulation}</span></span>
                {found.includes(i) && <span className="rounded bg-white px-2 py-0.5 text-xs font-bold text-ink">{copy.seen}</span>}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <button className="btn mt-4" onClick={() => useGame.setState({ paused: false, map: false })}>{copy.close}</button>
    </Dialog>
  )
}
