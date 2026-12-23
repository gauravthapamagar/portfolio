'use client'
// Stop 3: the suspension bridge. It draws the payment story from payment.ts and reports what the trekker does; it decides nothing.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { CHECKPOINTS } from '../../state/checkpoints'
import { useGame } from '../../state/store'
import { trekker } from '../../state/trekker'
import { COLOURS, box, flutters, merge, part } from '../../world/build'
import { hash, height, smooth } from '../../world/terrain'
import { BRIDGE, GORGE, crossed, deckHeight, progressAt, trailAt } from '../../world/trail'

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

const FLAGS = ['#2f6fd0', '#e9e2dc', '#e0342f', '#2fa65a', '#ffc62e'] // blue, white, red, green, yellow, in that order
const ropeAt = (t: number) => at(t, -1.2).setY(from.y + (to.y - from.y) * t + 2.75 - Math.sin(Math.PI * t) * 1.35)

/** Posts, cables, the flag rope, the stand on the far side and the river. */
function buildStill() {
  const cable = '#55485c', pieces: THREE.BufferGeometry[] = []
  const tube = (points: THREE.Vector3[], r: number, colour: string) => pieces.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 22, r, 4), colour))
  const steps = Array.from({ length: 21 }, (_, i) => i / 20)
  const railUp = (t: number) => 1.25 + 0.7 * (t * 2 - 1) ** 2
  for (const s of [-1, 1]) {
    tube(steps.map((t) => at(t, s * 0.98, -0.04)), 0.05, cable)
    tube(steps.map((t) => at(t, s * 0.98, railUp(t))), 0.065, cable)
    for (const t of steps) pieces.push(part(new THREE.CylinderGeometry(0.025, 0.025, railUp(t), 3, 1, true), cable, { at: at(t, s * 0.98, railUp(t) / 2).toArray() }))
    for (const t of [0, 1]) {
      pieces.push(part(box(0.5, 3.9, 0.5), COLOURS.stone, { at: at(t, s * 1.2, 0.8).toArray(), turn: [0, YAW, 0] }))
      pieces.push(part(box(0.66, 0.22, 0.66), COLOURS.roof, { at: at(t, s * 1.2, 2.8).toArray(), turn: [0, YAW, 0] }))
    }
  }
  tube(steps.map(ropeAt), 0.025, '#f5e3cf')
  const y = height(STAND.x, STAND.z)
  pieces.push(part(box(0.75, 0.9, 0.75), COLOURS.stone, { at: [STAND.x, y + 0.3, STAND.z], turn: [0, YAW, 0] }), part(box(0.95, 0.14, 0.95), COLOURS.gold, { at: [STAND.x, y + 0.8, STAND.z], turn: [0, YAW, 0] }))
  const river = new THREE.PlaneGeometry(6, 40, 3, 20).rotateX(-Math.PI / 2)
  const p = river.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i) + 38
    p.setXYZ(i, p.getX(i) + GORGE.x + Math.sin(z * 0.16) * 1.4, -2.3 + (hash(i, 4) - 0.5) * 0.25 - smooth(43, 50, z) * 7, z) // over the edge into the clouds
  }
  pieces.push(part(river, '#58c7d8'))
  return merge(pieces)
}

function buildFlags() {
  const count = 26, size = 0.46, drops: number[] = []
  const g = merge(Array.from({ length: count }, (_, i) => {
    const flag = new THREE.PlaneGeometry(size, size * 1.15, 4, 1).toNonIndexed()
    const p = flag.getAttribute('position')
    for (let k = 0; k < p.count; k++) drops.push(p.getY(k) < 0 ? 1 : 0)
    const rope = ropeAt((i + 0.5) / count)
    return part(flag, FLAGS[i % 5], { at: [rope.x, rope.y - size * 0.57, rope.z], turn: [0, YAW, 0] })
  }))
  g.setAttribute('drop', new THREE.Float32BufferAttribute(drops, 1))
  return g
}

/** A wrapped parcel with a light on top. The light is the payment. */
const buildParcel = () => merge([
  part(box(0.44, 0.3, 0.34), '#c98f56'),
  part(box(0.46, 0.32, 0.08), COLOURS.roof),
  part(box(0.08, 0.32, 0.36), COLOURS.roof),
  part(new THREE.OctahedronGeometry(0.17), [9, 6.4, 2.6], { at: [0, 0.42, 0] }),
])

const spare = new THREE.Object3D()
spare.rotation.order = 'YXZ'
const WOOD = ['#a8693f', '#8d5533', '#bb7a4b'].map((c) => new THREE.Color(c))
const CYAN = new THREE.Color(0.16, 0.95, 1.2) // bright, but under the bloom threshold

function Planks() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const step = useGame((s) => s.payment.step)
  const clock = useRef(0)
  const calm = useRef(false)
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
    <instancedMesh ref={mesh} args={[undefined, undefined, PLANKS.length]} castShadow receiveShadow boundingSphere={AROUND}>
      <boxGeometry args={[0.37, 0.1, 1.9]} />
      <meshStandardMaterial flatShading roughness={0.92} />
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
  return <mesh ref={mesh} geometry={geometry} position={PICK_UP}><meshStandardMaterial vertexColors flatShading roughness={0.9} /></mesh>
}

export default function Bridge() {
  const down = useGame((s) => s.payment.step === 'crashed')
  const { still, flags, strips } = useMemo(() => ({ still: buildStill(), flags: buildFlags(), strips: [strip(-landing, BREAK_FROM), strip(BREAK_TO, 1), strip(BREAK_FROM, BREAK_TO)] }), [])
  useEffect(() => () => { still.dispose(); flags.dispose() }, [still, flags])
  useFrame(() => {
    const game = useGame.getState()
    const s = progressAt(trekker.x, trekker.y - 1, trekker.z), t = crossed(trekker.x, trekker.z)
    const here = s > NEAR_END && s < FAR_END + 9 && trekker.y > 6.5
    if (here !== game.atBridge) useGame.setState({ atBridge: here })
    if (!here) return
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
      <mesh geometry={still} castShadow receiveShadow><meshStandardMaterial vertexColors flatShading roughness={0.85} /></mesh>
      <mesh geometry={flags} castShadow><meshStandardMaterial ref={flutters} vertexColors flatShading roughness={0.9} side={THREE.DoubleSide} /></mesh>
      <Planks />
      <Parcel />
    </>
  )
}
