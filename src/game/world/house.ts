// Pieces that several buildings share: windows with a room behind them, real roofs, rough masonry and guy ropes.
import * as THREE from 'three'
import { COLOURS, box, merge, part } from './build'
import { hash, noise } from './terrain'

export type Pieces = THREE.BufferGeometry[]
type Vec = [number, number, number]
const { wood, stone } = COLOURS
/** Walls of the rooms seen through windows. */
const ROOMS = ['#c99a63', '#b9744a', '#c8b083', '#9c6a58']

/** A window you can look into, facing +z. `lattice`: carved wood in front of the pane, and the wide lintel of old Newar houses. */
export function openWindow(p: Pieces, [x, y, z]: Vec, w: number, h: number, lattice = false, door = false) {
  const seed = 0.02 + hash(x * 3.1 + w, y * 1.7 + z) * 0.96, deep = 0.13, bar = 0.09
  p.push(part(new THREE.PlaneGeometry(w, h), ROOMS[Math.floor(seed * 4)], { of: 'room', at: [x, y, z + 0.012], push: [w / 2, h / 2, lattice ? -seed : seed] }))
  for (const k of [-1, 1]) p.push(part(box(bar, h + bar, deep), wood, { at: [x + (k * (w + bar)) / 2, y, z + deep / 2] }))
  p.push(
    part(box(w + bar * (lattice ? 6.5 : 4), 0.12, deep + 0.08), wood, { at: [x, y + h / 2 + 0.06, z + deep / 2 + 0.02] }),
    part(box(w + bar * (door ? 2 : 4), 0.08, deep + 0.1), door ? stone : wood, { at: [x, y - h / 2 - 0.04, z + deep / 2 + 0.03] }),
  )
  if (lattice) for (const k of [-1, 1]) p.push(part(box(0.15, h * 0.72, 0.05), '#5a3b34', { at: [x + k * (w / 2 + bar + 0.09), y + 0.03, z + 0.03], turn: [0, 0, k * 0.16] })) // carved wings
  else p.push(part(box(0.035, h, 0.035), wood, { at: [x, y, z + 0.05] }), part(box(w, 0.035, 0.035), wood, { at: [x, y + h * 0.12, z + 0.05] }))
}

/** Two tiled slabs that rest on the walls and hang over them, with the wall filled in below. The ridge runs along x, the walls end at `y`. */
export function pitched(p: Pieces, { long, wide, high, y, colour, wall }: { long: number; wide: number; high: number; y: number; colour: string; wall: string }) {
  const lean = Math.atan2(high, wide / 2), slab = Math.hypot(high, wide / 2) + 0.08
  const end = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-wide / 2 + 0.7, 0), new THREE.Vector2(wide / 2 - 0.7, 0), new THREE.Vector2(0, high * (1 - 1.4 / wide))]), { depth: long - 0.95, bevelEnabled: false })
  p.push(part(end, wall, { at: [-(long - 0.95) / 2, y, 0], turn: [0, Math.PI / 2, 0] }))
  for (const k of [-1, 1]) {
    p.push(
      part(box(long, slab, 0.13), colour, { at: [0, y + high / 2 + 0.03, (k * wide) / 4], turn: [-k * (Math.PI / 2 - lean), k < 0 ? Math.PI : 0, 0] }),
      part(box(long, 0.1, 0.1), wood, { at: [0, y - 0.05, k * (wide / 2 - 0.06)] }),
    )
    for (const e of [-1, 1]) p.push(part(box(0.1, slab, 0.17), wood, { at: [(e * (long - 0.02)) / 2, y + high / 2, (k * wide) / 4], turn: [-k * (Math.PI / 2 - lean), 0, 0] }))
  }
  p.push(part(new THREE.CylinderGeometry(0.11, 0.11, long + 0.05, 7).rotateZ(Math.PI / 2), colour, { at: [0, y + high + 0.08, 0] }))
}

/** A block of dry stone wall that is a little out of true: narrower at the top, its sides bulging. */
export function masonry(w: number, h: number, d: number, taper = 0.88, seed = 1) {
  const g = new THREE.BoxGeometry(w, h, d, 2, Math.max(2, Math.round(h * 2.2)), 2), p = g.getAttribute('position')
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k), t = y / h + 0.5, thin = 1 + (taper - 1) * t
    const bulge = (a: number) => (noise(a * 2.3 + seed, y * 2.1 + seed * 3) - 0.5) * 0.14
    p.setXYZ(k, x * thin + Math.sign(x) * bulge(z + 5), y, z * thin + Math.sign(z) * bulge(x + 9))
  }
  g.computeVertexNormals()
  return g
}

/** Thin slabs of slate, one on the other. */
export const slates = (w: number, seed: number) => [0, 1, 2].map((i) => part(box(w * (1.32 - i * 0.2), 0.09, w * (1.28 - i * 0.18)), i % 2 ? '#8f8a82' : stone, { at: [(hash(seed, i) - 0.5) * 0.06, i * 0.085, (hash(seed, i + 4) - 0.5) * 0.06], turn: [0, (hash(seed, i + 8) - 0.5) * 0.2, 0] }))

/** Turns finished pieces to another side of the building. */
export const facing = (pieces: Pieces, turn: number) => merge(pieces, { turn: [0, turn, 0] })
