// Carries the ropes and flags of rope.ts to the graphics card: one small picture, a row for each rope, that holds how far each point is from where it hangs at rest.
import * as THREE from 'three'
import { CORD, STEP, newRope, stepRope, type Rope } from './rope'

/** The row of each rope. The summit has six. */
export const ROPE = { bridge: 0, railLeft: 1, railRight: 2, candeo: 3, stupa: 4, summit: 6 }
const ROWS = 12
export const ropes: (Rope | undefined)[] = Array.from({ length: ROWS })
const data = new Float32Array(CORD * 3 * ROWS * 4)
const picture = new THREE.DataTexture(data, CORD * 3, ROWS, THREE.RGBAFormat, THREE.FloatType)
picture.needsUpdate = true
export const cloth = { value: picture }

export function hang(row: number, ...rope: Parameters<typeof newRope>) {
  ropes[row] = newRope(...rope)
  data[row * CORD * 12 + 3] = ropes[row].high
}

let clock = 0, left = 0
/** Moves every rope. Call it once a frame. */
export function sway(delta: number) {
  left = Math.min(left + delta, STEP * 3) // a slow phone gets slower flags, never a jump
  let moved = false
  for (; left >= STEP; left -= STEP) {
    clock += STEP
    moved = true
    for (const rope of ropes) if (rope) stepRope(rope, clock)
  }
  if (!moved) return
  ropes.forEach((rope, row) => {
    if (!rope) return
    for (let k = 0, to = row * CORD * 12; k < CORD * 9; k += 3, to += 4) for (let c = 0; c < 3; c++) data[to + c] = rope.now[k + c] - rope.rest[k + c]
  })
  picture.needsUpdate = true
}

/**
 * Vertex code that moves soft things. `push` says how:
 * ropes and flags: the row above plus one, the link and how far along it, and how far down the flag (0 on the rope, 1 at the hem).
 * Tents: -1, how far the wind lifts this corner, and when.
 */
export const soft = (open: string) => /* glsl */ `
  vec3 moved = vec3(0.);
  if (kind > 14.5 && kind < 15.5) {} // a room keeps its size there
  else if (push.x > .5) {
    int row = int(push.x + .5) - 1, link = int(push.y);
    float f = fract(push.y);
    vec4 first = texelFetch(cloth, ivec2(link, row), 0);
    moved = mix(first.xyz, texelFetch(cloth, ivec2(link + 1, row), 0).xyz, f);
    if (push.z > 0.) {
      float high = texelFetch(cloth, ivec2(0, row), 0).w, open = ${open}, low = step(.5, push.z), ripple = push.y * 9. + push.z * 4. - wind * 7.;
      vec3 mid = texelFetch(cloth, ivec2(link + ${CORD}, row), 0).xyz, hem = texelFetch(cloth, ivec2(link + ${CORD * 2}, row), 0).xyz;
      vec3 hangs = mix(mix(moved, mid, push.z * 2.), mix(mid, hem, push.z * 2. - 1.), low), down = vec3(0., -high, 0.) + (hem - moved);
      vec3 side = vec3(normal.z, 0., -normal.x), out1 = normalize(cross(down, side));
      moved = mix(moved, hangs, open) + out1 * sin(ripple) * .045 * push.z * open;
      moved.y += push.z * high * .8 * (1. - open);
      objectNormal = normalize(out1 - side * cos(ripple) * .55 * push.z * open);
    }
  } else if (push.x < -.5) {
    float breath = .55 + .45 * sin(wind * 1.1 + push.z) + .16 * sin(wind * 4.3 + push.z * 3. + position.y * 3.);
    moved = normal * push.y * breath;
  }`
