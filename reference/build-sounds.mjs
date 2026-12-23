// Cuts, tunes and packs every sound into public/sound/. Needs ffmpeg.
//   node reference/build-sounds.mjs <folder with the originals>
// The originals are the Freesound files listed in ASSETS.md, each saved as <its number>.mp3
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const from = process.argv[2]
const RATE = 44100
const N = (seconds) => Math.round(seconds * RATE)
const filter = (list) => (list ? ['-af', list] : [])

/** One channel of a file as numbers. */
function load(id, { channel = 'mono', start = 0, seconds = 999, af = '' } = {}) {
  const pan = { mono: 'aformat=channel_layouts=mono', left: 'pan=mono|c0=c0', right: 'pan=mono|c0=c1' }[channel]
  const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', join(from, `${id}.mp3`), ...filter([`atrim=${start}:${start + seconds}`, pan, af].filter(Boolean).join(',')), '-ar', RATE, '-f', 'f32le', '-'], { maxBuffer: 1 << 30 })
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
}
const loudest = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
const scale = (x, by) => x.map((v) => v * by)
const peak = (x, to = 0.7) => scale(x, to / loudest(x))
const rms = (x, to) => { const now = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length); return x.map((v) => Math.tanh((v * to) / now)) }
/** Plays faster or slower, so higher or lower. */
const pitch = (x, by) => Float32Array.from({ length: Math.floor(x.length / by) - 1 }, (_, i) => { const p = i * by, k = Math.floor(p); return x[k] + (x[k + 1] - x[k]) * (p - k) })
const fade = (x, a, b) => x.map((v, i) => v * Math.min(1, i / N(a), (x.length - i) / N(b)))
const cut = (x, a, b) => x.slice(N(a), N(b))

/** Parts of a recording between silences. A dip shorter than `hang` seconds does not end one. */
function events(x, quiet, shortest, hang = 0.05) {
  const step = N(0.01), out = []
  let start = -1, last = 0
  for (let i = 0; i <= x.length; i += step) {
    if (i < x.length && loudest(x.subarray(i, i + step)) > quiet) { if (start < 0) start = i; last = i + step }
    else if (start >= 0 && (i - last > N(hang) || i + step > x.length)) { if (last - start > N(shortest)) out.push(x.slice(Math.max(0, start - step / 2), last)); start = -1 }
  }
  return out
}
/** The last `over` seconds melt into the first ones, so the end leads straight back into the start. */
function crossLoop(x, over) {
  const n = N(over), out = x.slice(0, x.length - n)
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI / 2; out[i] = x[i] * Math.sin(t) + x[out.length + i] * Math.cos(t) }
  return out
}
/** What rings on after `seconds` plays over the start again. */
function foldLoop(x, seconds) {
  const out = x.slice(0, N(seconds))
  for (let i = out.length; i < x.length; i++) out[i % out.length] += x[i]
  return out
}
/** A little extra on both sides. MP3 players may shift a file by some milliseconds, and the loop must not hear it. */
const EDGE = 0.25
const padded = (x) => { const n = N(EDGE), out = new Float32Array(x.length + 2 * n); out.set(x.subarray(x.length - n)); out.set(x, n); out.set(x.subarray(0, n), n + x.length); return out }

function save(name, channels, bitrate) {
  const flat = new Float32Array(channels[0].length * channels.length)
  channels.forEach((x, c) => x.forEach((v, i) => { flat[i * channels.length + c] = v }))
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', RATE, '-ac', channels.length, '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', bitrate, join('public/sound', name)], { input: Buffer.from(flat.buffer) })
}

mkdirSync('public/sound', { recursive: true })

// Music: 70 seconds of bansuri. Its long echo plays over the next round.
const MUSIC = 70
const sides = ['left', 'right'].map((channel) => foldLoop(load(859882, { channel, seconds: 128, af: 'highpass=f=90' }), MUSIC))
const gain = 0.7 / Math.max(...sides.map(loudest))
save('music.mp3', sides.map((x) => padded(scale(x, gain))), '112k')

// Effects, one after the other in a single file
const sounds = {}
const add = (name, x, loop = false) => { sounds[name] = { x: loop ? padded(x) : x, loop } }
const steps = (name, id, options, quiet = 0.01) => events(load(id, options), quiet, 0.06).filter((x) => loudest(x) > 0.05).slice(0, 6).forEach((x, i) => add(`${name}${i}`, fade(peak(x), 0.002, 0.03)))
// Less thud and more crunch, because phones and laptops cannot play the thud
const crisp = (more) => ({ af: `highpass=f=120,treble=g=${more}:f=1200:width_type=q:width=0.7` })
steps('grass', 521587, crisp(18))
steps('wood', 521589, crisp(9))
steps('stone', 521590, crisp(12))
steps('snow', 613849, { af: 'highpass=f=120' }, 0.004)
events(load(231438, { start: 104, seconds: 64, af: 'highpass=f=140' }), 0.03, 0.35).filter((x) => x.length < N(1.3)).slice(0, 4).forEach((x, i) => add(`creak${i}`, fade(peak(x), 0.03, 0.12)))
add('jump', fade(peak(load(494797)), 0.01, 0.06))
add('land', fade(peak(load(536766)), 0.003, 0.1))
add('pickup', fade(peak(pitch(load(735168), 0.985)), 0.002, 0.3))
add('crash', fade(peak(cut(load(487142, { af: 'highpass=f=60' }), 0, 3.4), 0.85), 0.004, 1.6))
// Three notes from one singing bowl, in the scale of the music: F#, G#, C#
const bowl = load(535950), notes = [1.223, 1.373, 1.832].map((by) => fade(pitch(cut(bowl, 0, 5), by), 0.002, 1.2))
const reply = new Float32Array(N(0.36) + notes[2].length + N(1))
notes.forEach((x, i) => x.forEach((v, k) => { const at = N(i * 0.18) + k; if (at < reply.length) reply[at] += v * (0.8 + i * 0.1) }))
add('reply', fade(peak(reply), 0.002, 0.8))
// The hand bell an octave down, so it sounds as big as it looks
add('bell', fade(peak(pitch(load(516574, { seconds: 7 }), 0.507), 0.85), 0.002, 6))
add('unfurl', fade(peak(cut(load(637534), 0.95, 3.8)), 0.01, 0.8))
add('wind', crossLoop(rms(load(688899, { start: 4, seconds: 27, af: 'highpass=f=110' }), 0.13), 4), true)
add('flags', crossLoop(rms(load(154794, { start: 18, seconds: 15, af: 'highpass=f=130' }), 0.13), 2), true)

const GAP = 0.15
const cues = {}
const whole = []
let at = GAP
for (const [name, { x, loop }] of Object.entries(sounds)) {
  whole.push([N(at), x])
  const [skip, length] = loop ? [EDGE, x.length / RATE - 2 * EDGE] : [0, x.length / RATE]
  cues[name] = [Math.round((at + skip) * 1000), Math.round(length * 1000), ...(loop ? [true] : [])]
  at += x.length / RATE + GAP
}
const all = new Float32Array(N(at))
for (const [start, x] of whole) all.set(x, start)
save('effects.mp3', [all], '96k')
writeFileSync('src/game/audio/cues.json', JSON.stringify({ music: { loop: [EDGE * 1000, MUSIC * 1000, true] }, effects: cues }).replace(/("[a-z]+\d?":[[{])/g, '\n$1') + '\n')
console.log(`${Object.keys(cues).length} sounds, ${at.toFixed(1)} s of effects`)
