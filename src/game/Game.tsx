'use client'
import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing'
import { Physics, useRapier } from '@react-three/rapier'
import { ToneMappingMode, type BloomEffect, type EffectComposer as Composer } from 'postprocessing'
import { profile } from '@/content/profile'
import Listener from './audio/Listener'
import Player from './player/Player'
import { input, useKeys } from './player/input'
import { CHECKPOINTS } from './state/checkpoints'
import { nearAt } from './state/near'
import { LEVELS, judge, newPace, phone, pinned } from './state/quality'
import { loadCheckpoint, useGame } from './state/store'
import { newPayment } from './stops/bridge/payment'
import Hud from './ui/Hud'
import { stats } from './ui/stats'
import { groundAt } from './world/terrain'
import { TRAIL_LENGTH, tapTarget, trailAt } from './world/trail'
import Finish from './world/Finish'
import World from './world/World'

/**
 * Steps physics once per drawn frame, because the movement controller pushes once per drawn frame.
 * One long frame would launch the trekker into the sky, so below 20 fps the game slows down instead.
 */
function Clock({ paused }: { paused: boolean }) {
  const { step } = useRapier()
  useFrame((_, delta) => { if (!paused) step(Math.min(delta, 1 / 20)) })
  return null
}

/** Counts triangles and draw calls over the whole frame, shadows included. */
function Counter() {
  useFrame(({ gl }) => {
    stats.frames++
    stats.triangles = gl.info.render.triangles
    stats.calls = gl.info.render.calls
    stats.dpr = gl.getPixelRatio()
    gl.info.reset()
  }, -1)
  return null
}

const at = new THREE.Vector3()
const ray = new THREE.Raycaster()
const pointer = new THREE.Vector2()
/** Tap or click the ground to walk there, twice to run. */
function TapToWalk() {
  const { gl, camera } = useThree()
  useEffect(() => {
    const canvas = gl.domElement
    let last = 0
    const tap = (e: MouseEvent) => {
      if (useGame.getState().bell === 'ringing') return useGame.setState({ bell: 'rung' }) // skips the sweep
      const box = canvas.getBoundingClientRect()
      ray.setFromCamera(pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera)
      let far = 1
      while (far < 60 && ray.ray.at(far, at).y > groundAt(at.x, at.z)) far += 0.2
      if (far >= 60) ray.ray.at(20, at) // the sky or a far peak: walk that way
      Object.assign(input.tap, { on: true, run: e.timeStamp - last < 350 }, tapTarget(at.x, at.y, at.z, stats.progress))
      last = e.timeStamp
    }
    canvas.addEventListener('click', tap)
    return () => canvas.removeEventListener('click', tap)
  }, [gl, camera])
  return null
}

const MEASURE = 2, SETTLE = 1.5 // seconds
/** Measures the frame rate and picks the quality level. */
function Pace() {
  const pace = useRef({ now: newPace(phone()), frames: 0, time: -SETTLE })
  useFrame((_, delta) => {
    const p = pace.current, { ready, paused, quality } = useGame.getState()
    if (!ready || paused || delta > 0.5) return void Object.assign(p, { frames: 0, time: -SETTLE })
    p.time += delta
    if (p.time <= 0) return
    p.frames++
    if (p.time < MEASURE) return
    p.now = judge(p.now, p.frames / p.time, phone())
    const changed = p.now.quality !== quality
    Object.assign(p, { frames: 0, time: changed ? -SETTLE : 0 })
    if (changed) useGame.setState({ quality: p.now.quality })
  })
  return null
}

/** Prepares every material side by side before the first frame. Otherwise the first frame does it one at a time and freezes.
 * Then draws everything once, unseen: the graphics card finishes a shader only when it first draws with it, which held a frame in the first run. */
function Warm({ onDone }: { onDone: (warm: boolean) => void }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let left = false
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }) // materials differ by what they draw into, and the game draws into EffectComposer
    gl.setRenderTarget(target)
    const done = () => {
      if (left) return
      const skipped: THREE.Object3D[] = []
      scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; skipped.push(o) } })
      gl.setRenderTarget(target)
      gl.render(scene, camera)
      gl.setRenderTarget(null)
      gl.info.reset()
      for (const o of skipped) o.frustumCulled = true
      onDone(true)
    }
    gl.compileAsync(scene, camera).then(done, done)
    gl.setRenderTarget(null)
    return () => { left = true; target.dispose() }
  }, [gl, scene, camera, onDone])
  return null
}

/** Nobody reads the depth after the scene is drawn, so it is never copied out. */
const shallow = (composer: Composer | null) => { if (composer) composer.inputBuffer.resolveDepthBuffer = false }
/** Glow is soft anyway, so it is worked out on a picture half as wide and half as high. */
function half(bloom: BloomEffect | null) {
  if (!bloom) return
  bloom.luminancePass.resolution.scale = 0.5
  const blur = bloom.mipmapBlurPass, full = blur.setSize.bind(blur)
  blur.setSize = (width, height) => full(width >> 1, height >> 1)
}

const watchTab = (changed: () => void) => {
  document.addEventListener('visibilitychange', changed)
  return () => document.removeEventListener('visibilitychange', changed)
}

/** A lost graphics context usually comes back. If it does not, the resume page is better than a frozen game. */
function LostContext({ onFail }: { onFail: () => void }) {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const lost = () => { timer = setTimeout(onFail, 4000) }
    const back = () => clearTimeout(timer)
    gl.domElement.addEventListener('webglcontextlost', lost)
    gl.domElement.addEventListener('webglcontextrestored', back)
    return () => {
      clearTimeout(timer)
      gl.domElement.removeEventListener('webglcontextlost', lost)
      gl.domElement.removeEventListener('webglcontextrestored', back)
    }
  }, [gl, onFail])
  return null
}

// Set before the first render, so the trekker starts at the saved checkpoint
const begin = () => { const checkpoint = loadCheckpoint(); useGame.setState({ quality: pinned(location.search) ?? newPace(phone()).quality, near: nearAt(CHECKPOINTS[checkpoint]), ready: false, moved: false, paused: false, message: '', payment: newPayment(), atBridge: false, map: false, bell: 'quiet', atBell: false, atStop: null, acting: null, reading: false, checkpoint }) }

export default function Game({ onLeave, onFail, onReady }: { onLeave: () => void; onFail: () => void; onReady: () => void }) {
  useState(begin)
  const ready = useGame((s) => s.ready)
  const paused = useGame((s) => s.paused)
  const { dpr, smooth, deep } = LEVELS[useGame((s) => s.quality)]
  const [warm, setWarm] = useState(false)
  const shown = useSyncExternalStore(watchTab, () => !document.hidden)
  const deeper = deep[Number(phone())]
  useKeys()
  useEffect(() => { if (ready) onReady() }, [ready, onReady])
  return (
    <>
      <div className="absolute inset-0 touch-none" role="img" aria-label={profile.game.canvas}>
        <Canvas shadows="percentage" dpr={[1, dpr[Number(phone())]]} frameloop={warm && shown ? 'always' : 'never'} camera={{ fov: 50, near: 0.2, far: 700 }} onCreated={({ gl, get }) => {
          gl.info.autoReset = false
          if (process.env.NEXT_PUBLIC_TEST === '1') Object.assign(window, { __still: { get, useGame, LEVELS, trailAt, TRAIL_LENGTH } }) // for scripts/stills.mjs
        }} gl={{ toneMappingExposure: 0.9, powerPreference: 'high-performance' }}>
          <Counter />
          <LostContext onFail={onFail} />
          <TapToWalk />
          {pinned(location.search) === null && <Pace />}
          <Listener />
          <Suspense>
            {/* Its own clock is off: Clock below does the stepping */}
            <Physics timeStep="vary" paused>
              <World />
              <Player />
              <Clock paused={paused} />
            </Physics>
            <Warm onDone={setWarm} />
          </Suspense>
          {/* Only lamps, windows and checkpoints are brighter than the threshold */}
          <EffectComposer ref={shallow} multisampling={smooth}>
            <Finish key={Number(deeper)} deep={deeper} />
            <Bloom ref={half} mipmapBlur luminanceThreshold={2} luminanceSmoothing={0.3} intensity={0.55} radius={0.68} levels={3} />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          </EffectComposer>
        </Canvas>
      </div>
      <Hud onLeave={onLeave} />
    </>
  )
}
