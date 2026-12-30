// Checkpoint and falling rules. No 3D code here.
import { TRAIL_LENGTH, progressAt } from '../world/trail'

/** Metres along the trail, in trail order, matching `stops` in src/content/profile.ts. */
export const CHECKPOINTS = [
  7, // Trailhead
  progressAt(-23.5, 4.5, 34), // Teahouse
  progressAt(7.5, 8, 30.4), // Broken bridge, on the near side
  progressAt(-2, 19.7, 13.2), // Base camp
  progressAt(-20.5, 23.4, 7), // Candeo camp
  TRAIL_LENGTH - 3.5, // Summit
]

/** The furthest checkpoint reached. Walking back down never loses one. */
export function reach(saved: number, progress: number, distance: number) {
  if (distance > 2.5) return saved
  const here = CHECKPOINTS.findLastIndex((at) => Math.abs(at - progress) < 2)
  return Math.max(saved, here)
}

/** Below the lowest ground on the trail, or far off the side of the mountain. */
export const hasFallen = (y: number, distance: number) => y < 0.5 || distance > 12

/** Reads a saved checkpoint. Anything missing or odd starts at the Trailhead. */
export const parseSaved = (raw: string | null) => (/^[0-5]$/.test(raw ?? '') ? Number(raw) : 0)

/** Reads which stops were seen, one number per stop. Anything odd starts with none. */
export const parseFound = (raw: string | null): number[] => {
  try { const list = JSON.parse(raw ?? '[]'); return Array.isArray(list) ? [0, 1, 2, 3, 4, 5].filter((stop) => list.includes(stop)) : [] } catch { return [] }
}
