'use client'
// Panels over the canvas. Real HTML, so keyboards and screen readers can use it.
import Link from 'next/link'
import { useEffect, useRef, type PointerEvent } from 'react'
import { FaGithub, FaLinkedin } from 'react-icons/fa6'
import { Mail, Volume2, VolumeX } from 'lucide-react'
import { profile } from '@/content/profile'
import { retryFirst, useGame } from '../state/store'
import { input, pushStick } from '../player/input'
import { AMOUNT, KEY } from '../stops/bridge/payment'
import Dialog from './Dialog'
import Panel from './Panel'
import TrailMap from './TrailMap'
import { stats } from './stats'

const { game: copy, stops, start } = profile
const BRIDGE = 2 // its place in `stops`
const panel = 'rounded-xl bg-ink text-white'

function Controls({ touch }: { touch: boolean }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-left compact:gap-x-3 compact:gap-y-1">
      {(touch ? copy.touchControls : copy.controls).map(([keys, action]) => (
        <div key={keys} className="contents">
          <dt><kbd className="inline-block rounded-md bg-white px-2 py-0.5 font-sans text-sm font-extrabold text-ink">{keys}</kbd></dt>
          <dd className="text-lilac">{action}</dd>
        </div>
      ))}
    </dl>
  )
}

function Message() {
  const message = useGame((s) => s.message)
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => useGame.setState({ message: '' }), 4000)
    return () => clearTimeout(timer)
  }, [message])
  return (
    <p role="status" className="pointer-events-none absolute inset-x-4 bottom-28 text-center short:bottom-5 max-sm:bottom-66">
      {message && <span className={`${panel} inline-block px-5 py-3 text-lg font-bold`}>{message}</span>}
    </p>
  )
}

function SoundButton({ className = '', iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  const sound = useGame((s) => s.sound)
  const Icon = sound ? Volume2 : VolumeX
  return (
    <button aria-pressed={sound} aria-label={copy.sound} className={`flex items-center gap-2 font-bold hover:text-sun ${className}`} onClick={(e) => {
      if (e.detail) e.currentTarget.blur() // after a click or tap, Space jumps again
      useGame.setState({ sound: !sound })
    }}><Icon size={22} aria-hidden className={sound ? 'text-sun' : ''} />{!iconOnly && copy.sound}</button>
  )
}

function Volumes() {
  const { volumes, setVolume } = useGame()
  return (
    <div className="col-span-2 mt-2 grid grid-cols-[auto_1fr] items-center gap-x-4 border-y border-white/20 py-1 font-semibold">
      <SoundButton className="col-span-2 min-h-11 justify-self-start" />
      {(['music', 'effects'] as const).map((kind) => (
        <label key={kind} className="col-span-2 grid min-h-11 grid-cols-subgrid items-center">
          {copy[kind]}
          <input type="range" min={0} max={1} step={0.05} value={volumes[kind]} onChange={(e) => setVolume(kind, e.target.valueAsNumber)} className="h-11 w-full accent-sun" />
        </label>
      ))}
    </div>
  )
}

function Pause({ touch, onLeave }: { touch: boolean; onLeave: () => void }) {
  const open = useGame((s) => s.paused && !s.map && !s.reading)
  const { goBack, restart } = useGame.getState()
  return (
    <Dialog open={open} label={copy.paused} className="w-[min(26rem,calc(100vw-2rem))]">
      <h2 className="mb-4 text-2xl font-extrabold">{copy.paused}</h2>
      <Controls touch={touch} />
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <button className="btn btn-main col-span-2" onClick={() => useGame.setState({ paused: false })}>{copy.resume}</button>
        <Link className="btn px-2!" href="/resume">{start.resume}</Link>
        <Link className="btn px-2!" href="/resume#contact">{start.contact}</Link>
        <Volumes />
        <div className="col-span-2 grid gap-1 text-left font-semibold">
          {([[copy.back, () => goBack()], [copy.restart, restart], [copy.leave, onLeave]] as const).map(([label, action]) => (
            <button key={label} className="min-h-11 text-left underline decoration-lilac underline-offset-4 hover:decoration-sun" onClick={action}>{label}</button>
          ))}
          <Link className="min-h-11 underline decoration-lilac underline-offset-4 hover:decoration-sun" href="/credits">{profile.creditsPage.heading}</Link>
        </div>
      </div>
    </Dialog>
  )
}

/** Follows the thumb without React state, so walking never redraws the panels. */
function Joystick() {
  const knob = useRef<HTMLElement>(null)
  useEffect(() => () => pushStick(0, 0), [])
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const box = e.currentTarget.getBoundingClientRect(), reach = box.width * 0.36
    const x = (e.clientX - box.left - box.width / 2) / reach, y = (e.clientY - box.top - box.height / 2) / reach, over = Math.max(1, Math.hypot(x, y))
    pushStick(x, y)
    knob.current!.style.translate = `${(x / over) * reach}px ${(y / over) * reach}px`
  }
  const rest = () => { pushStick(0, 0); knob.current!.style.translate = '' }
  return (
    <div data-joystick aria-hidden className="pointer-events-auto absolute bottom-6 left-4 grid size-32 touch-none place-items-center rounded-full border-2 border-white/60 bg-ink/60 select-none short:bottom-4" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e) }} onPointerMove={move} onLostPointerCapture={rest}>
      <i ref={knob} className="size-14 rounded-full bg-sun" />
    </div>
  )
}

/** Only for whoever adds ?debug to the address. */
function Debug() {
  const box = useRef<HTMLPreElement>(null)
  useEffect(() => {
    let frames = stats.frames
    let from = performance.now()
    const timer = setInterval(() => {
      const now = performance.now()
      const fps = ((stats.frames - frames) * 1000) / (now - from)
      frames = stats.frames
      from = now
      if (box.current) box.current.textContent = `${fps.toFixed(0)} fps\n${stats.triangles.toLocaleString('en')} triangles\n${stats.calls} draw calls\n${stats.progress.toFixed(0)} m along, ${stats.height.toFixed(0)} m up\n${innerWidth}x${innerHeight} at ${stats.dpr}x\n${['low', 'medium', 'high'][useGame.getState().quality]} quality`
    }, 500)
    return () => clearInterval(timer)
  }, [])
  return <pre ref={box} className={`${panel} absolute top-80 right-4 px-4 py-3 font-mono text-sm leading-relaxed`} />
}

/** Everything the climb was for. Shown once the bell has rung. */
function Links() {
  const { email, github, linkedin, hireMe, startProject } = profile.contact
  const { links } = copy
  return (
    <section aria-label={copy.summit} className="absolute bottom-6 left-4 w-96 rounded-xl bg-paper p-5 text-ink short:bottom-3 short:py-3 max-sm:right-4 max-sm:w-auto max-sm:p-4 [&_:focus-visible]:outline-ink">
      <h2 className="text-2xl font-extrabold tracking-tight">{copy.summit}</h2>
      <p className="font-medium">{profile.availability}</p>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <a className="btn btn-main px-2!" href={hireMe.href}>{hireMe.label}</a>
        <a className="btn btn-main px-2!" href={startProject.href}>{startProject.label}</a>
        <Link className="btn col-span-2 border border-ink/25" href="/resume">{start.resume}</Link>
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-5 font-semibold">
        {([[links.github, github, FaGithub], [links.linkedin, linkedin, FaLinkedin], [links.email, `mailto:${email}`, Mail]] as const).map(([label, href, Icon]) => (
          <li key={label}><a className="inline-flex min-h-11 items-center gap-2 underline decoration-sun decoration-2 underline-offset-4 hover:decoration-4" href={href}><Icon size={18} aria-hidden />{label}</a></li>
        ))}
      </ul>
    </section>
  )
}

/** The things E and R do right now, as buttons. */
function Prompts({ list, touch }: { list: (readonly [key: string, label: string, action: () => void])[]; touch: boolean }) {
  return (
    <div className={`absolute flex flex-wrap gap-2 ${touch ? 'right-4 bottom-29 short:right-28 short:bottom-9' : 'bottom-6 left-4'}`}>
      {list.slice(0, touch ? 1 : 2).map(([key, label, action]) => (
        <button key={key} className={`${panel} flex min-h-12 items-center gap-2 px-3 font-bold hover:text-sun`} onClick={(e) => { e.currentTarget.blur(); action() }}>
          {!touch && <kbd className="rounded-md bg-white px-2 py-0.5 font-sans text-sm font-extrabold text-ink">{key}</kbd>}{label}
        </button>
      ))}
    </div>
  )
}

/** What the pretend payment server did, row by row. */
function Trace() {
  const { step, attempts, ledger } = useGame((s) => s.payment)
  const { rows, ...words } = copy.bridge
  const last = attempts.length
  const list: [string, string, string?][] = [
    [rows.payment, `NPR ${AMOUNT.toLocaleString('en')}`],
    [rows.key, KEY],
    [`${rows.attempt} 1`, last ? words.noReply : words.sending, last ? 'text-sun' : ''],
  ]
  if (last > 1) list.push([`${rows.attempt} ${last}`, words.sameKey, 'text-reply'])
  if (last) list.push([rows.ledger, words.entries(ledger.length)])
  if (last > 1) list.push([rows.result, words.once, 'text-reply'])
  if (step === 'waiting') return null
  return (
    <section aria-label={words.trace} className={`${panel} absolute top-20 right-4 w-88 px-4 py-3 short:w-80 short:py-2 max-sm:top-42 max-sm:left-4 max-sm:w-auto`}>
      <h2 className="font-extrabold">{words.trace} <span className="font-medium text-lilac">{copy.simulation}</span></h2>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 font-mono text-[0.8rem] leading-relaxed compact:text-xs">
        {list.map(([name, value, colour = '']) => <div key={name} className={`contents ${name === rows.result ? 'compact:hidden' : ''}`}><dt>{name}</dt><dd className={colour}>{value}</dd></div>)}
      </dl>
      <p className="mt-1.5 text-sm text-lilac compact:mt-0.5 compact:text-xs">{words.status}</p>
    </section>
  )
}

export default function Hud({ onLeave }: { onLeave: () => void }) {
  return (
    <>
      {/* On screen all the time, also while loading and while the camera sweeps */}
      <SoundButton iconOnly className={`${panel} absolute top-4 right-4 z-20 size-12 justify-center max-sm:size-11`} />
      <Panels onLeave={onLeave} />
    </>
  )
}

function Panels({ onLeave }: { onLeave: () => void }) {
  const game = useGame(), { ready, moved, paused, checkpoint, atBridge, payment, bell, atBell, atStop, acting, found } = game, retry = retryFirst(game)
  const { bridge } = copy
  const touch = matchMedia('(pointer: coarse)').matches
  const { use, goBack } = useGame.getState()
  if (!ready) return null
  // Nothing but the view while the camera sweeps
  if (bell === 'ringing') return <button className={`${panel} absolute right-4 bottom-6 min-h-12 px-5 font-bold hover:text-sun`} onClick={() => useGame.setState({ bell: 'rung' })}>{copy.skip}</button>
  const summit = checkpoint === stops.length - 1, stop = stops[atBridge ? BRIDGE : checkpoint]
  return (
    <div className="pointer-events-none absolute inset-0 text-white [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
      <div className={`${panel} absolute top-4 left-4 max-w-80 py-2.5 pr-4 pl-2.5 leading-tight max-sm:right-24`}>
        <div className="flex items-center gap-3">
          <b className="grid size-9 shrink-0 place-items-center rounded-lg bg-sun text-lg font-extrabold text-ink">{(atBridge ? BRIDGE : checkpoint) + 1}</b>
          <span>
            <b className="block">{stop.name} {'simulation' in stop && <span className="font-medium text-lilac">{copy.simulation}</span>}</b>
            <span className="block text-sm text-lilac">{summit ? copy.top : `${copy.next} ${stops[checkpoint + 1].name}`}, {copy.count(found.length)}</span>
          </span>
        </div>
        <p role="status" className={atBridge ? 'mt-2 pl-0.5 leading-snug' : 'sr-only'}>{atBridge && bridge.goals[payment.step]}</p>
      </div>
      <div className="absolute top-4 right-18 flex flex-row-reverse gap-2 max-sm:top-16.5 max-sm:right-4 max-sm:flex-col max-sm:gap-1.5">
        {([[copy.menu, { paused: true }], [copy.map, { paused: true, map: true }]] as const).map(([label, change]) => <button key={label} className={`${panel} min-h-12 px-4 font-bold hover:text-sun max-sm:min-h-11`} onClick={() => useGame.setState(change)}>{label}</button>)}
      </div>
      {new URLSearchParams(location.search).has('debug') && <Debug />}
      {!moved && !paused && <div className={`${panel} absolute bottom-6 p-4 compact:bottom-3 compact:p-3 compact:text-sm ${touch ? 'right-4 max-w-[calc(100vw-10.5rem)]' : 'left-4 max-sm:right-4'}`}><Controls touch={touch} /></div>}
      {touch && !(atBell && bell === 'rung') && <Joystick />}
      {touch && moved && !(atBell && bell === 'rung') && <button className={`${panel} absolute right-4 bottom-6 size-20 rounded-full! font-bold select-none`} onPointerDown={() => { input.jump = true }}>{copy.jump}</button>}
      {atBridge && <Trace />}
      {moved && retry && <Prompts touch={touch} list={[['E', payment.step === 'crashed' ? bridge.retry : bridge.again, use], ['R', copy.back, () => goBack()]]} />}
      {atBell && bell !== 'rung' && moved && <Prompts touch={touch} list={[['E', copy.ring, use]]} />}
      {atBell && bell === 'rung' && <Links />}
      {checkpoint === 0 && <p className="sr-only">{copy.sign.join(' ')}</p>}
      {moved && !paused && !atBell && !retry && atStop !== null && <Prompts touch={touch} list={[['E', acting === null ? copy.prompts[atStop] : copy.skip, use]]} />}
      <Message />
      <Panel />
      <Pause touch={touch} onLeave={onLeave} />
      <TrailMap />
    </div>
  )
}
