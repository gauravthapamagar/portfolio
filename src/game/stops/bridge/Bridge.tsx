'use client'
// Stop 3: the suspension bridge. It draws the payment story from payment.ts and reports what the trekker does; it decides nothing.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { CHECKPOINTS } from '../../state/checkpoints'
import { useGame } from '../../state/store'
import { trekker } from '../../state/trekker'
import { COLOURS, GLOW, ROPE, alive, box, flagRope, merge, part, strung } from '../../world/build'
import { hang, ropes } from '../../world/cloth'
import { masonry, slates } from '../../world/house'
import Prop from '../../world/Prop'
import { shake } from '../../world/rope'
import { hash, height, smooth } from '../../world/terrain'
import { BRIDGE, crossed, deckHeight, progressAt, trailAt } from '../../world/trail'

const { from, to, halfWidth, landing } = BRIDGE
const LENGTH = Math.hypot(to.x - from.x, to.z - from.z)
const along = new THREE.Vector3(to.x - from.x, 0, to.z - from.z).divideScalar(LENGTH)
const across = new THREE.Vector3(-along.z, 0, along.x)
const YAW = -Math.atan2(along.z, along.x)
/** The point `t` of the way over (0 to 1), `side` metres off the middle and `up` metres above the deck. */
const at = (t: number, side = 0, up = 0) => new THREE.Vector3().copy(from).addScaledVector(along, t * LENGTH).addScaledVector(across, side).setY(deckHeight(t) + up)

const SPAN = 34 // planks between the posts; three more lie on the landing
const PLANKS = Array.from({ length: SPAN + 3 }, (_, i) => (i - 2.5) / SPAN)
const [BREAK_FROM, BREAK_TO] = [17, 25].map((n) => n / SPAN)
const REST = PLANKS.map((t, i) => {
  const p = at(t, 0, -0.05), rise = at(t + 0.01).sub(at(t))
  return { p, yaw: YAW + Math.sin(i) * 0.03, tilt: Math.atan2(rise.y, Math.hypot(rise.x, rise.z)) + Math.sin(i * 3) * 0.04 }
})
/** Everything a plank can reach, falling included, so three does not measure it again and again. */
const AROUND = new THREE.Sphere(at(0.5), 14)
const isLoose = (t: number) => t > BREAK_FROM && t < BREAK_TO
const HALFWAY = BREAK_FROM + 0.045 // far enough out that the trekker stands on the loose planks
const NEAR_END = CHECKPOINTS[2] - 4, FAR_END = progressAt(to.x, to.y, to.z)
const PICK_UP = at(-0.06, 0, 1.2)
// The shop's end of the trail, on the inner side and clear of the far posts
const [DOOR, PAST] = [8, 8.5].map((s) => trailAt(FAR_END + s, new THREE.Vector3()))
const STAND = PAST.clone().sub(DOOR).setY(0).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2).multiplyScalar(2.1).add(DOOR)
const HOME = new THREE.Vector3(STAND.x, height(STAND.x, STAND.z) + 1.35, STAND.z)

/** The walking surface between two points of the bridge, as one smooth strip. */
function strip(a: number, b: number) {
  const g = new THREE.BoxGeometry(1, 0.14, halfWidth * 2, Math.ceil((b - a) * SPAN), 1, 1)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(a + (p.getX(i) + 0.5) * (b - a), p.getZ(i), p.getY(i) - 0.07).toArray())
  const args: [Float32Array, Uint32Array] = [new Float32Array(p.array), new Uint32Array(g.index!.array)]
  g.dispose()
  return args
}

const LINKS = 20, railUp = (t: number) => 1.25 + 0.7 * (t * 2 - 1) ** 2
/** Pillars, cables, the prayer flags and the stand on the far side. The rails hang free between their pillars and lean on the deck through their hangers. */
function buildStill() {
  const cable = '#6d6256', pieces: THREE.BufferGeometry[] = []
  const steps = Array.from({ length: LINKS + 1 }, (_, i) => i / LINKS)
  const tube = (points: THREE.Vector3[], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), LINKS * 2, r, 5)
  ;[-1, 1].forEach((s, side) => {
    const row = side ? ROPE.railRight : ROPE.railLeft, rail = steps.map((t) => at(t, s * 0.98, railUp(t))), deck = steps.map((t) => at(t, s * 0.98, -0.04))
    hang(row, rail, 0, deck)
    pieces.push(part(tube(deck, 0.045), cable, { of: 'rope' }))
    const shape = tube(rail, 0.05), ring = Array.from(shape.index!.array, (k) => Math.floor(k / 6) / (LINKS * 2))
    pieces.push(strung(part(shape, cable, { of: 'rope' }), row, LINKS, (k) => ring[k]))
    steps.forEach((t, i) => {
      const hanger = part(new THREE.CylinderGeometry(0.018, 0.018, railUp(t), 4, 1, true), cable, { at: at(t, s * 0.98, railUp(t) / 2).toArray(), of: 'rope' }), p = hanger.getAttribute('position'), push = hanger.getAttribute('push')
      for (let k = 0; k < p.count; k++) if (p.getY(k) > rail[i].y - railUp(t) / 2) push.setXYZ(k, row + 1, Math.min(LINKS - 0.001, i), 0) // its top goes with the rail
      pieces.push(hanger)
    })
    for (const t of [0, 1]) {
      const [x, y, z] = at(t, s * 1.27).toArray(), seed = t * 2 + side
      pieces.push(
        part(masonry(0.74, 3.9, 0.74, 0.76, seed + 1), '#857d74', { at: [x, y + 0.8, z], turn: [0, YAW, 0], of: 'wall' }),
        part(masonry(0.98, 1.1, 0.98, 0.9, seed + 5), '#7b746d', { at: [x, y - 0.35, z], turn: [0, YAW, 0], of: 'wall' }),
        merge(slates(0.62, seed), { at: [x, y + 2.79, z], turn: [0, YAW, 0] }),
        // Where the rail is tied on
        ...[0, 1, 2].map((k) => part(new THREE.TorusGeometry(0.45, 0.028, 4, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4), cable, { at: [x, y + railUp(t) - 0.06 + k * 0.055, z], turn: [0, YAW, 0], of: 'rope' })),
      )
    }
  })
  pieces.push(...flagRope(ROPE.bridge, at(0, -1.2).setY(from.y + 2.75), at(1, -1.2).setY(to.y + 2.75), 26, 1.35, 0.5))
  const y = height(STAND.x, STAND.z)
  pieces.push(part(masonry(0.8, 1.1, 0.8, 0.9), '#857d74', { at: [STAND.x, y + 0.2, STAND.z], turn: [0, YAW, 0], of: 'wall' }), part(box(0.95, 0.14, 0.95), COLOURS.gold, { at: [STAND.x, y + 0.8, STAND.z], turn: [0, YAW, 0] }))
  return merge(pieces)
}

/** A wrapped parcel with a light on top. The light is the payment. */
const buildParcel = () => merge([
  part(box(0.44, 0.3, 0.34), '#c98f56'),
  part(box(0.46, 0.32, 0.08), COLOURS.roof),
  part(box(0.08, 0.32, 0.36), COLOURS.roof),
  part(new THREE.OctahedronGeometry(0.17), GLOW.marker, { at: [0, 0.42, 0] }),
])

const grained = (material: THREE.Material | null) => alive(material)
const buildPlank = () => part(box(0.37, 0.1, 1.9), '#ffffff', { of: 'wood' })
const spare = new THREE.Object3D()
spare.rotation.order = 'YXZ'
const WOOD = ['#a8693f', '#8d5533', '#bb7a4b'].map((c) => new THREE.Color(c))
const CYAN = new THREE.Color(0.16, 0.95, 1.2) // bright, but under the bloom threshold

function Planks() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const step = useGame((s) => s.payment.step)
  const clock = useRef(0)
  const calm = useRef(false)
  const plank = useMemo(() => buildPlank(), [])
  useEffect(() => () => plank.dispose(), [plank])
  const down = step === 'crashed', fresh = step === 'answered' || step === 'delivered'
  useEffect(() => {
    calm.current = matchMedia('(prefers-reduced-motion: reduce)').matches
    clock.current = 0
    PLANKS.forEach((t, i) => mesh.current!.setColorAt(i, fresh && isLoose(t) ? CYAN : WOOD[i % 3]))
    mesh.current!.instanceColor!.needsUpdate = true
  }, [down, fresh])
  useFrame((_, delta) => {
    if (useGame.getState().paused || clock.current > 4) return // settled
    clock.current += delta
    PLANKS.forEach((t, i) => {
      const { p, yaw, tilt } = REST[i]
      spare.position.copy(p)
      spare.rotation.set(0, yaw, tilt)
      spare.scale.setScalar(1)
      if (isLoose(t)) {
        const order = Math.round((t - BREAK_FROM) * SPAN)
        if (down) {
          const s = Math.max(0, clock.current - hash(i, 9) * 0.15)
          spare.position.y -= 4.9 * s * s
          spare.rotation.x += s * (hash(i, 10) - 0.5) * 7
          spare.rotation.z += s * (hash(i, 11) - 0.5) * 9
          if (s > 1.6) spare.scale.setScalar(0.0001)
        } else if (fresh && !calm.current) {
          const s = smooth(0, 0.35, clock.current - order * 0.09)
          spare.position.y += (1 - s) * 0.6
          spare.scale.setScalar(Math.max(0.0001, s))
        }
      }
      spare.updateMatrix()
      mesh.current!.setMatrixAt(i, spare.matrix)
    })
    mesh.current!.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[plank, undefined, PLANKS.length]} castShadow receiveShadow boundingSphere={AROUND}>
      <meshLambertMaterial ref={grained} vertexColors />
    </instancedMesh>
  )
}

const goal = new THREE.Vector3()
function Parcel() {
  const mesh = useRef<THREE.Mesh>(null)
  const geometry = useMemo(() => buildParcel(), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useFrame(({ clock }, delta) => {
    const { payment: { step }, paused } = useGame.getState()
    if (paused) return
    const bob = Math.sin(clock.elapsedTime * 2.2) * 0.07
    if (step === 'waiting') goal.copy(PICK_UP)
    else if (step === 'delivered') goal.copy(HOME)
    else goal.copy(trekker).setY(trekker.y + 1.75)
    goal.y += step === 'delivered' ? 0 : bob
    const m = mesh.current!
    if (m.position.distanceToSquared(goal) > 100) m.position.copy(goal) // back at the checkpoint
    else m.position.lerp(goal, 1 - Math.exp((step === 'delivered' ? -4 : -14) * Math.min(delta, 0.1)))
    m.rotation.y = step === 'delivered' ? YAW : clock.elapsedTime * 0.7
  })
  return <mesh ref={mesh} geometry={geometry} position={PICK_UP}><meshLambertMaterial ref={grained} vertexColors /></mesh>
}

const last = new THREE.Vector3()
export default function Bridge() {
  const down = useGame((s) => s.payment.step === 'crashed'), near = useGame((s) => s.near.bridge)
  const strips = useMemo(() => [strip(-landing, BREAK_FROM), strip(BREAK_TO, 1), strip(BREAK_FROM, BREAK_TO)], [])
  useFrame(() => {
    const game = useGame.getState()
    const progress = progressAt(trekker.x, trekker.y - 1, trekker.z), s = progress, t = crossed(trekker.x, trekker.z)
    const here = s > NEAR_END && s < FAR_END + 9 && trekker.y > 6.5
    if (here !== game.atBridge) useGame.setState({ atBridge: here })
    if (!here) return
    // Steps on the deck shake the rails
    const pace = Math.hypot(trekker.x - last.x, trekker.z - last.z)
    last.copy(trekker)
    if (t > 0 && t < 1 && pace > 0.004 && pace < 0.3) for (const row of [ROPE.railLeft, ROPE.railRight]) shake(ropes[row]!, trekker.x, trekker.z, Math.sin(progress * 4) * 0.003)
    if (game.payment.step === 'waiting' && Math.hypot(trekker.x - PICK_UP.x, trekker.z - PICK_UP.z) < 1.2) game.pay('pick up')
    else if (game.payment.step === 'carrying' && t > HALFWAY && t < 1) game.pay('halfway')
    else if (game.payment.step === 'answered' && t > 1) game.pay('arrive')
  })
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {strips.map((args, i) => (i < 2 || !down) && <TrimeshCollider key={i} args={args} />)}
        {[0, 1].map((t) => [-1.25, 1.25].map((s) => <CuboidCollider key={`${t}${s}`} position={at(t, s, 1).toArray()} rotation={[0, YAW, 0]} args={[0.25, 2, 0.25]} />))}
      </RigidBody>
      {near && <><Prop build={buildStill} /><Planks /><Parcel /></>}
    </>
  )
}
