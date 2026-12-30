'use client'
// Grass and small wild flowers along the trail. Only the stretch around the trekker is sent to the graphics card.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { phone } from '../state/quality'
import { useGame } from '../state/store'
import { stats } from '../ui/stats'
import { hash, noise, smooth, terrainAt } from './terrain'
import { GORGE, TRAIL_LENGTH, trailAt } from './trail'
import { MEADOW } from './ground'
import { leafy, pictures, uvIn } from './leaves'

const HIGHEST = 27 // above this only rock and snow
const BEHIND = 7, AHEAD = 27
const tint = new THREE.Color()

/** Tufts in trail order, so any stretch of the trail is one run of the list. */
function grow() {
  const PER_METRE = phone() ? 44 : 60
  const places: number[] = [], shades: number[] = [], starts: number[] = [0]
  const a = { x: 0, y: 0, z: 0 }, b = { x: 0, y: 0, z: 0 }
  for (let m = 0; m < TRAIL_LENGTH; m++) {
    for (let k = 0; k < PER_METRE; k++) {
      const n = m * PER_METRE + k, s = m + hash(n, 301)
      trailAt(s, a); trailAt(s + 0.3, b)
      const length = Math.hypot(b.x - a.x, b.z - a.z), side = (k % 2 ? 1 : -1) * (0.95 + hash(n, 302) ** 1.7 * 5.85)
      const x = a.x - ((b.z - a.z) / length) * side, z = a.z + ((b.x - a.x) / length) * side, y = terrainAt(x, z)
      const steep = Math.max(Math.abs(terrainAt(x + 0.5, z) - y), Math.abs(terrainAt(x, z + 0.5) - y))
      if (y > HIGHEST - noise(x * 0.3, z * 0.3) * 6 || steep > 0.5 || (Math.abs(x - GORGE.x) < 7.6 && z > 22) || noise(x * 0.5 + 40, z * 0.5) < 0.3) continue
      const tall = (0.55 + hash(n, 303) * 0.75) * Math.min(1, 0.42 + (Math.abs(side) - 0.95) * 0.45)
      // Slanted like the ground under it, so no tuft stands on a step
      const wide = 0.9 + hash(n, 307) * 0.6, slope = (dx: number, dz: number) => (terrainAt(x + dx, z + dz) - terrainAt(x - dx, z - dz)) * wide
      places.push(wide, slope(0.5, 0), 0, 0, 0, tall, 0, 0, 0, slope(0, 0.5), wide, 0, x, y - 0.03, z, 1)
      // The colours of the ground below, from `ground` in surface.ts, so the grass grows out of it
      const patch = noise(x * 0.12, z * 0.12), lush = smooth(0.2, 0.65, patch), dry = smooth(MEADOW.from, MEADOW.to, y + patch * 8) * 0.85, own = 0.8 + hash(n, 309) * 0.45
      const mix = (c: 0 | 1) => ((MEADOW.dark[c] + (MEADOW.lush[c] - MEADOW.dark[c]) * lush) * (1 - dry) + MEADOW.dry[c] * dry) * own
      const blooms = hash(n, 310) < (noise(x * 0.35 + 11, z * 0.35) - 0.42) * 0.55 && y < 20
      shades.push(mix(0), mix(1), Number(blooms))
    }
    starts.push(places.length / 16)
  }
  return { places: new Float32Array(places), shades: new Float32Array(shades), starts }
}

/** A picture of many blades on a card that leans back a little, a metre wide and half a metre high. */
function tuft() {
  const g = new THREE.PlaneGeometry(1, 0.5, 1, phone() ? 1 : 2).translate(0, 0.25, 0), p = g.getAttribute('position'), uv = g.getAttribute('uv')
  for (let k = 0; k < p.count; k++) {
    uv.setXY(k, ...(uvIn('grass', p.getX(k) + 0.5, p.getY(k) * 2) as [number, number]))
    p.setZ(k, -0.5 * p.getY(k) ** 2)
    g.getAttribute('normal').setXYZ(k, 0, 1, 0) // lit like the ground it grows from
  }
  return g
}

/** Gusts roll over the meadow, and each tuft shivers in its own time. Far tufts sink into the ground instead of stopping at a line. */
const blades = (material: THREE.Material | null) => leafy(material, {
  key: 'grass', map: pictures, sharp: -0.6,
  move: /* glsl */ `
    vec3 root = instanceMatrix[3].xyz;
    float up = position.y * 2., own = fract(root.x * 7.), d = distance(root.xz, cameraPosition.xz), gust = sin(wind * 1.5 + root.x * .7 + root.z * .4) + .4 * sin(wind * 3.9 + root.x * 2.3 + position.x * 5.);
    // Faces the camera, but no two alike, so no gaps and no crossed cards show
    vec2 face = normalize(cameraPosition.xz - root.xz + vec2(.001)); float jitter = (own - .5) * 1.3;
    face = face * cos(jitter) + vec2(-face.y, face.x) * sin(jitter);
    transformed.xz = vec2(face.y, -face.x) * position.x + face * position.z;
    transformed.y *= 1. - smoothstep(own < .5 ? 9. : 17., own < .5 ? 14. : ${AHEAD.toFixed(1)}, d);
    transformed.y *= smoothstep(1.2, 3., d); // blades right at the camera would fill the screen
    transformed.x += up * up * (.05 * gust + .05);
    transformed.z += up * up * .035 * gust;
    vUvs = uv + vec2(instanceColor.b * .25, 0.);
    vTone = vec3(instanceColor.rg, instanceColor.g * mix(.34, .56, smoothstep(.9, 1.1, instanceColor.r / instanceColor.g))) * mix(1.7, 2.7, up);
    thin = up * .5;
    vFade = 1.;`,
  paint: 'tone = mix(tone, vec3(1.), smoothstep(.12, .3, leaf.r - leaf.g));', // flowers keep their own colour
})

export default function Grass() {
  const quality = useGame((s) => s.quality)
  const mesh = useRef<THREE.InstancedMesh>(null)
  const { places, shades, starts } = useMemo(() => grow(), [])
  const geometry = useMemo(() => tuft(), [])
  const most = useMemo(() => Math.max(...starts.map((from, m) => (starts[Math.min(starts.length - 1, m + BEHIND + AHEAD)] ?? from) - from)), [starts])
  const last = useRef(-99)
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => { last.current = -99 }, [quality])
  useFrame(() => {
    const m = Math.floor(stats.progress / 3) * 3, at = mesh.current!
    if (m === last.current) return
    last.current = m
    const clamp = (n: number) => Math.min(starts.length - 1, Math.max(0, n)), from = starts[clamp(m - BEHIND)], to = starts[clamp(m + AHEAD)]
    at.instanceMatrix.array.set(places.subarray(from * 16, to * 16))
    at.instanceColor!.array.set(shades.subarray(from * 3, to * 3))
    at.instanceMatrix.needsUpdate = at.instanceColor!.needsUpdate = true
    at.count = to - from
  })
  return (
    // Drawn after trees and rocks, which hide some of it
    <instancedMesh ref={(m) => { mesh.current = m; m?.setColorAt(0, tint) }} args={[geometry, undefined, most]} renderOrder={0.55} receiveShadow frustumCulled={false}>
      <meshLambertMaterial ref={blades} side={THREE.DoubleSide} />
    </instancedMesh>
  )
}
