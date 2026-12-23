'use client'
import { Suspense, useEffect, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing'
import { Physics, useRapier } from '@react-three/rapier'
import { ToneMappingMode } from 'postprocessing'
import { profile } from '@/content/profile'
import Listener from './audio/Listener'
import Player from './player/Player'
import { input, useKeys } from './player/input'
import { loadCheckpoint, useGame } from './state/store'
import { newPayment } from './stops/bridge/payment'
import Hud from './ui/Hud'
import Loading from './ui/Loading'
import { stats } from './ui/stats'
import { groundAt } from './world/terrain'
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
      for (let far = 1; far < 60; far += 0.2) {
        ray.ray.at(far, at)
        if (at.y > groundAt(at.x, at.z)) continue
        Object.assign(input.tap, { on: true, run: e.timeStamp - last < 350, x: at.x, z: at.z })
        break
      }
      last = e.timeStamp
    }
    canvas.addEventListener('click', tap)
    return () => canvas.removeEventListener('click', tap)
  }, [gl, camera])
  return null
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
const begin = () => useGame.setState({ ready: false, moved: false, paused: false, message: '', payment: newPayment(), atBridge: false, map: false, bell: 'quiet', atBell: false, checkpoint: loadCheckpoint() })

export default function Game({ onLeave, onFail }: { onLeave: () => void; onFail: () => void }) {
  useState(begin)
  const ready = useGame((s) => s.ready)
  const paused = useGame((s) => s.paused)
  useKeys()
  return (
    <>
      <div className="absolute inset-0 touch-none" role="img" aria-label={profile.game.canvas}>
        <Canvas shadows="percentage" dpr={[1, 1.5]} camera={{ fov: 50, near: 0.2, far: 700 }} onCreated={({ gl }) => { gl.info.autoReset = false }} gl={{ toneMappingExposure: 0.9, powerPreference: 'high-performance' }}>
          <Counter />
          <LostContext onFail={onFail} />
          <TapToWalk />
          <Listener />
          <Suspense>
            {/* Its own clock is off: Clock below does the stepping */}
            <Physics timeStep="vary" paused>
              <World />
              <Player />
              <Clock paused={paused} />
            </Physics>
          </Suspense>
          {/* Only lamps, windows and checkpoints are brighter than the threshold */}
          <EffectComposer multisampling={4}>
            <Bloom mipmapBlur luminanceThreshold={2} luminanceSmoothing={0.3} intensity={0.9} radius={0.68} levels={4} />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          </EffectComposer>
        </Canvas>
      </div>
      {!ready && <Loading />}
      <Hud onLeave={onLeave} />
    </>
  )
}
