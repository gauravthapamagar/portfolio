'use client'
// Tested with the versions in CLAUDE.md. Load through next/dynamic with ssr:false,
// called from a client component.
// ecctrl 2.0.2 does NOT read drei's KeyboardControls by itself, whatever its
// README example suggests. Pass input every frame with setMovement().
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { Physics, RigidBody } from '@react-three/rapier'
import { EffectComposer, Bloom, SMAA, ToneMapping } from '@react-three/postprocessing'
import { Ecctrl, type EcctrlHandle } from 'ecctrl'

const KEYS: Record<string, 'forward' | 'backward' | 'leftward' | 'rightward' | 'run' | 'jump'> = {
  ArrowUp: 'forward', KeyW: 'forward', ArrowDown: 'backward', KeyS: 'backward',
  ArrowLeft: 'leftward', KeyA: 'leftward', ArrowRight: 'rightward', KeyD: 'rightward',
  ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump',
}

function useInput() {
  const held = useRef(new Set<string>())
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (!KEYS[e.code] || t.closest?.('input,textarea,select,button,a,[role=dialog]')) return
      e.preventDefault() // stops the page scrolling
      held.current.add(e.code)
    }
    const up = (e: KeyboardEvent) => { held.current.delete(e.code) }
    const clear = () => held.current.clear() // no stuck keys after switching tab
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [])
  return held
}

const goal = new THREE.Vector3()
function Player() {
  const body = useRef<EcctrlHandle>(null)
  const held = useInput()
  useFrame(({ camera }, dt) => {
    const h = body.current
    if (!h) return
    const input = { forward: false, backward: false, leftward: false, rightward: false, run: false, jump: false }
    held.current.forEach((code) => { input[KEYS[code]] = true })
    h.setMovement(input)
    const p = h.currPos
    goal.set(p.x, p.y + 4, p.z + 8)
    camera.position.lerp(goal, 1 - Math.exp(-5 * dt)) // same feel at any frame rate
    camera.lookAt(p.x, p.y + 1, p.z)
    if (process.env.NEXT_PUBLIC_TEST === '1') // read by the browser tests
      (window as unknown as { __trek: object }).__trek = { x: p.x, y: p.y, z: p.z, speed: h.moveSpeed, grounded: h.isOnGround }
  })
  return (
    // ecctrl makes run a toggle by default; we want it only while Shift is held
    <Ecctrl ref={body} position={[0, 2, 0]} maxWalkVel={2} maxRunVel={5} enableToggleRun={false}>
      <mesh castShadow><capsuleGeometry args={[0.3, 0.7, 4, 8]} /><meshStandardMaterial color="#1f6f8b" flatShading /></mesh>
    </Ecctrl>
  )
}

export default function Game() {
  return (
    // "percentage" because PCFSoftShadowMap was removed from three
    <Canvas shadows="percentage" camera={{ position: [0, 5, 9], fov: 45 }} dpr={[1, 1.5]}>
      <color attach="background" args={['#b77f9c']} />
      <hemisphereLight intensity={1} />
      <directionalLight castShadow position={[-8, 9, 6]} intensity={3} color="#ffc48a" />
      <Physics>
        <Player />
        <RigidBody type="fixed" colliders="cuboid">
          <mesh receiveShadow position={[0, -0.5, -40]}><boxGeometry args={[30, 1, 120]} /><meshStandardMaterial color="#6f9a4a" /></mesh>
        </RigidBody>
      </Physics>
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={1} intensity={0.4} /><SMAA /><ToneMapping />
      </EffectComposer>
    </Canvas>
  )
}
