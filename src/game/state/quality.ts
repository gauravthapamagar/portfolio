// Which quality level to draw at, judged by the measured frame rate. No 3D code here.

/** 0 low, 1 medium, 2 high. */
export type Quality = 0 | 1 | 2

/** `dpr`: most pixels per screen pixel, on a laptop and on a phone. `shadows`: size of the shadow picture, 0 for none. `reach`: how far shadows go, in metres each way, on a laptop and on a phone. `trees`: how far trees have real branches, further ones are flat pictures. `smooth`: edge smoothing samples. `deep`: contact shadows and sun shafts, on a laptop and on a phone. */
export const LEVELS = [
  { dpr: [1, 1], shadows: 0, reach: [0, 0], trees: [9, 6], smooth: 0, deep: [false, false] },
  { dpr: [1, 1.25], shadows: 1024, reach: [16, 16], trees: [11, 8], smooth: 2, deep: [false, false] },
  { dpr: [1.5, 1.5], shadows: 2048, reach: [22, 16], trees: [14, 9], smooth: 4, deep: [true, false] },
] as const

/** Touch screens get simpler shapes at every level: fewer sides, less grass. */
export const phone = () => matchMedia('(pointer: coarse)').matches

/** Below this many frames a second, step down. A phone only has to hold 60 to stay on high. */
const FLOOR = { laptop: [0, 50, 50], phone: [0, 28, 50] }
const FAST = 55, STEADY = 3 // frames a second, and how many measurements in a row, before stepping up

export type Pace = {
  quality: Quality
  /** Never goes above this. Drops when a level turns out too heavy, so the picture does not keep changing. */
  best: Quality
  /** Frame rate before the last step down, until its effect is known. */
  before: number
  good: number
  /** Set when a step down did not help. */
  floor?: number
}
export const newPace = (phone: boolean): Pace => ({ quality: phone ? 1 : 2, best: 2, before: 0, good: 0 })

const to = (level: number) => level as Quality
/** The next level, after one measurement of the frame rate. */
export function judge(p: Pace, fps: number, phone: boolean): Pace {
  // Less drawing made no difference, so something else is the limit, such as a battery saver. Give the better picture back.
  if (p.before && fps < p.before * 1.1) return { quality: to(p.quality + 1), best: to(p.quality + 1), before: 0, good: 0, floor: p.before * 0.7 }
  if (fps < (p.floor ?? FLOOR[phone ? 'phone' : 'laptop'][p.quality]) && p.quality > 0) return { ...p, quality: to(p.quality - 1), best: to(p.quality - 1), before: fps, good: 0 }
  const good = fps >= FAST && p.quality < p.best ? p.good + 1 : 0
  if (good >= STEADY) return { ...p, quality: to(p.quality + 1), before: 0, good: 0 }
  return { ...p, before: 0, good }
}

/** `?quality=0`, `1` or `2` in the address holds one level, to compare them on a real phone. */
export const pinned = (search: string) => { const level = /[?&]quality=([0-2])\b/.exec(search)?.[1]; return level === undefined ? null : to(Number(level)) }
