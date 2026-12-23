'use client'
// The old leaf found at a stop: first a sealed bundle in the corner of the view, then the opened leaf over the paused game.
// Shaped like a loose-leaf Himalayan book: long, between two wooden boards, with red rules and a ring where the binding cord went.
import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { IM_Fell_English } from 'next/font/google'
import { profile } from '@/content/profile'
import { useGame } from '../state/store'
import { hash } from '../world/terrain'
import Dialog from './Dialog'

const { leaves, game: { leaf: copy } } = profile
export const fell = IM_Fell_English({ weight: '400', subsets: ['latin'], preload: false })

/** A torn outline, a little different on every side. */
const TORN = `polygon(${[0, 1, 2, 3].flatMap((side) => Array.from({ length: 34 }, (_, i) => {
  const along = (i / 34) * 100, bite = hash(i, side + 90) * (i % 9 === 0 ? 11 : 4.5), deep = `${bite.toFixed(1)}px`, far = `calc(100% - ${deep})`
  return [`${along}% ${deep}`, `${far} ${along}%`, `${100 - along}% ${far}`, `${deep} ${100 - along}%`][side]
})).join(',')})`

// Pen drawings, one per stop. Every line draws itself when the leaf opens.
const DRAWINGS = [
  ['M20 128h160M52 128v-34h96v34M66 94V74h68v20M80 74V58h40v16', 'M40 97q12-3 18-13h84q6 10 18 13zM56 76q10-2 14-11h60q4 9 14 11zM70 59q8-3 12-11h36q4 8 12 11z', 'M100 48V22M96 34h8M90 128v-22h20v22M70 104h10v12H70zM120 104h10v12h-10zM94 80h12v10H94z', 'M8 128q10-22 18-6 6-30 14 6M160 128q8-26 16-4 6-18 16 4', 'M150 30a11 11 0 1 0 .1 0M150 12v-6M168 30h6M163 17l5-5M137 17l-5-5'],
  ['M62 16h52q8 0 8 8v98q0 8-8 8H62q-8 0-8-8V24q0-8 8-8zM54 34h68M54 112h68M82 121h12', 'M88 88C66 74 66 58 77 56q8-1 11 8 3-9 11-8c11 2 11 18-11 32z', 'M62 98h12l4-8 5 16 5-12 3 4h23', 'M140 96h36q0 28-18 28t-18-28zM176 101q12 0 9 10-3 7-13 7M134 130h48', 'M150 86q-6-8 0-15t0-14M164 86q-6-8 0-15t0-14'],
  ['M10 58h26v72H10zM164 58h26v72h-26zM6 52h34M160 52h34', 'M36 62Q100 104 164 62M36 88q30 18 48 22M164 88q-30 18-48 22', 'M46 68v25M58 75v24M70 80v26M130 80v26M142 75v24M154 68v25', 'M88 118l8 4-3 7-8-4zM106 124l9-2 2 7-9 2zM97 138l7 5-4 6-7-5z', 'M84 34h32v24H84zM84 43h32M100 34v24M100 34q-12-14-13-4 1 5 13 4 12-14 13-4-1 5-13 4'],
  ['M10 126h180', 'M22 126l28-50 28 50M50 76v50M42 126l8-22 8 22M46 70l4 6 4-6', 'M122 126l28-50 28 50M150 76v50M142 126l8-22 8 22M146 70l4 6 4-6', 'M86 126l22-12 10 12M92 108l8-14M104 104l2-14', 'M84 40q16-26 34-4M118 36l1-11M118 36l-11-2M20 60l14-24 12 16 16-30 22 34M120 52l14-20 14 12 12-22 26 40'],
  ['M16 24l42 10 42-10 42 10 42-10v96l-42 10-42-10-42 10-42-10zM58 34v96M100 24v96M142 34v96', 'M30 106q18-20 32-10t26-14 26 2 24-30', 'M108 62l18-28 9 13 7-9 18 26M121 42l5 5 5-6', 'M132 50l10 10M142 50l-10 10', 'M34 54a11 11 0 1 0 .1 0M34 48v18M28 60h12M30 106v-9l7 3-7 3'],
]

function Drawing({ stop }: { stop: number }) {
  return (
    <svg viewBox="0 0 200 150" aria-hidden className="leaf-ink w-full" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {DRAWINGS[stop].map((d, i) => <path key={i} d={d} pathLength={1} className={i === 1 ? 'text-seal' : ''} />)}
    </svg>
  )
}

/** Wax with an endless knot pressed into it, in two halves so it can break. */
function Seal({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden className={`relative block ${className}`}>
      {['polygon(0 0,54% 0,46% 22%,57% 41%,44% 63%,53% 82%,48% 100%,0 100%)', 'polygon(54% 0,46% 22%,57% 41%,44% 63%,53% 82%,48% 100%,100% 100%,100% 0)'].map((half) => (
        <svg key={half} viewBox="0 0 100 100" className="leaf-seal absolute inset-0 size-full" style={{ clipPath: half }}>
          <defs><radialGradient id="wax" cx="0.36" cy="0.28" r="0.8"><stop offset="0" stopColor="#d8503c" /><stop offset="0.45" stopColor="#a3271d" /><stop offset="1" stopColor="#5e120d" /></radialGradient></defs>
          <path d="M50 3c11-1 14 6 23 9s15 6 18 16 7 14 5 24-1 16-9 23-10 15-21 17-15 6-25 3-19-2-25-11S5 71 4 61 0 43 8 34s7-18 17-22S39 4 50 3z" fill="url(#wax)" />
          <circle cx="50" cy="50" r="31" fill="none" stroke="#641510" strokeWidth="3" /><circle cx="50" cy="51" r="31" fill="none" stroke="#e8786a" strokeWidth="1" opacity="0.6" />
          <path d="M38 34h16v32H38zM46 42h20v16H46zM34 46h16v16H34zM54 38h12v24H54z" fill="none" stroke="#5a100c" strokeWidth="3.4" strokeLinejoin="round" />
        </svg>
      ))}
    </span>
  )
}

/** Slides in when the trekker reaches a stop. E or a tap breaks the seal. */
export function Bundle({ touch }: { touch: boolean }) {
  const stop = useGame((s) => s.atLeaf), found = useGame((s) => s.found)
  if (stop === null) return null
  const again = found.includes(stop)
  return (
    <button
      key={stop} aria-label={`${copy.sealed}: ${leaves[stop].title}. ${again ? copy.again : copy.open}`}
      className={`leaf-bundle ${fell.className} ${again ? 'leaf-bundle-again' : ''}`}
      onClick={(e) => { e.currentTarget.blur(); useGame.getState().use() }}
    >
      {!again && <Seal className="size-16 shrink-0 max-sm:size-13" />}
      <span className="text-left leading-tight">
        {!again && <span className="block text-[1.35rem] max-sm:text-lg">{copy.sealed}</span>}
        <span className="flex items-center gap-2 text-lg max-sm:text-base">{!touch && <kbd className="rounded border border-current px-1.5 font-sans text-xs font-bold">E</kbd>}{again ? copy.again : copy.open}</span>
      </span>
    </button>
  )
}

export default function Leaf() {
  const open = useGame((s) => s.reading), found = useGame((s) => s.found.length), stop = useGame((s) => s.atLeaf) ?? 0
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const scope = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.leaf-pack', { y: 70, rotation: -2.5, opacity: 0, duration: 0.45 })
        .to('.leaf-big .leaf-seal', { x: (i) => (i ? 46 : -46), y: 90, rotation: (i) => (i ? 38 : -34), opacity: 0, duration: 0.6, ease: 'power2.in', stagger: 0.03 }, '+=0.12')
        .fromTo('.leaf-page', { clipPath: 'inset(50% -40px 50% -40px)' }, { clipPath: 'inset(-30px -40px -30px -40px)', duration: 0.95, ease: 'power3.inOut' }, '-=0.25')
        .from('.leaf-board', { y: (i, el: HTMLElement) => { const page = box.current!.querySelector('.leaf-page')!.getBoundingClientRect(), own = el.getBoundingClientRect(); return page.top + page.height / 2 - (own.top + own.height / 2) + (i ? 9 : -9) }, duration: 0.95, ease: 'power3.inOut' }, '<')
        .from('.leaf-ink path', { strokeDashoffset: 1, duration: 1.1, stagger: 0.13, ease: 'power1.inOut' }, '-=0.35')
        .from('.leaf-word', { opacity: 0, y: 7, duration: 0.5, stagger: 0.09 }, '<')
    }, box)
    return () => scope.revert()
  }, [open])
  const { title, status, text, findings, link } = leaves[stop] ?? leaves[0]
  return (
    <Dialog open={open} label={title} className="w-[min(66rem,calc(100vw-1.5rem))] max-w-none! overflow-visible! bg-transparent! p-0! backdrop:bg-[#170d12]/75!">
      {open && (
        <div ref={box} className={`${fell.className} text-[1.19rem] leading-snug text-[#2c1a10] max-sm:text-base`}>
          <div className="leaf-pack relative">
            <div className="leaf-board" />
            <div className="leaf-page">
              <div className="leaf" style={{ clipPath: TORN }}>
                <div className="leaf-rule grid items-center gap-x-9 gap-y-3 sm:grid-cols-[minmax(0,0.78fr)_auto_minmax(0,1.5fr)]">
                  <div className="max-sm:mx-auto max-sm:w-40 short:hidden"><Drawing stop={stop} /><p className="leaf-word mt-2 text-center italic max-sm:hidden">{copy.number(stop + 1)}</p></div>
                  <span aria-hidden className="leaf-hole max-sm:hidden short:hidden" />
                  <div className="short:col-span-3">
                    <h2 className="leaf-word text-[2.6rem] leading-none text-seal max-sm:text-3xl short:text-2xl">{title}</h2>
                    {status && <p className="leaf-word mt-2 italic short:mt-1">{status}</p>}
                    <p className="leaf-word mt-3 short:mt-1.5">{text}</p>
                    <h3 className="leaf-word mt-4 text-seal short:hidden">{copy.findings}</h3>
                    <ul className="mt-1 space-y-1">
                      {findings.map((line) => <li key={line} className="leaf-word flex gap-2.5"><span aria-hidden className="mt-[0.5em] size-1.5 shrink-0 rotate-45 bg-seal" />{line}</li>)}
                    </ul>
                  </div>
                </div>
                <div className="leaf-word mt-4 flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2 short:mt-2">
                  <button className="leaf-stamp" onClick={() => useGame.setState({ paused: false, reading: false })}>{copy.close}</button>
                  {link && <a className="min-h-11 content-center underline decoration-seal decoration-2 underline-offset-4 hover:decoration-4" href={link.href} target="_blank" rel="noreferrer">{link.label}</a>}
                  <span className="ml-auto italic">{copy.count(found)}</span>
                </div>
              </div>
            </div>
            <div className="leaf-board" />
            <Seal className="leaf-big pointer-events-none absolute top-1/2 left-1/2 size-32 -translate-1/2 motion-reduce:hidden" />
          </div>
        </div>
      )}
    </Dialog>
  )
}
