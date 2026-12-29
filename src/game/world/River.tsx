'use client'
// The river in the gorge. Its ripples run downhill. At the high level on a laptop it mirrors the cliffs, the bridge and the sky; otherwise only the sky.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { LEVELS, phone } from '../state/quality'
import { useGame } from '../state/store'
import { HAZE, HEAVEN, SUN, vec } from './air'
import { grain, wind } from './surface'
import { smooth } from './terrain'
import { GORGE, bend } from './trail'

/** Things on this layer are drawn again for the reflection. */
export const MIRRORED = 1
/** Height of the water. */
export const WATER = -2.3
const FROM = 19, TO = 50 // metres along z
const MIDDLE = new THREE.Vector3(GORGE.x, WATER, 32), SEEN = 34 // from further away the cliffs hide it

function shape() {
  const g = new THREE.PlaneGeometry(8.4, TO - FROM, 4, 24), p = g.getAttribute('position')
  // Lies flat once the mesh is turned: x across, y towards the mountain, z up
  for (let i = 0; i < p.count; i++) {
    const z = MIDDLE.z - (p.getY(i) + MIDDLE.z - (FROM + TO) / 2)
    p.setXYZ(i, p.getX(i) + bend(z), MIDDLE.z - z, -smooth(43, 50, z) * 7) // over the edge into the clouds
  }
  return g
}

const SHADER = {
  name: 'River',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, sky: { value: null }, grain: { value: null }, wind: { value: 0 }, mirror: { value: 0 } },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix; varying vec4 shown; varying vec3 vAt;
    void main() { shown = textureMatrix * vec4(position, 1.); vAt = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse, grain; uniform float wind, mirror; varying vec4 shown; varying vec3 vAt;
    ${HEAVEN} ${HAZE}
    float swell(vec2 p) { return texture2D(grain, vec2(p.x * .16, p.y * .07 - wind * .075)).r * .6 + texture2D(grain, vec2(p.x * .42 + .3, p.y * .21 - wind * .16)).a * .3 + texture2D(grain, p * .9 - vec2(wind * .05, wind * .42)).r * .1; }
    void main() {
      vec3 air = vAt - cameraPosition, eye = -normalize(air);
      float across = vAt.x - ${GORGE.x.toFixed(1)} - sin(vAt.z * .16) * 1.4;
      vec2 p = vec2(across, vAt.z);
      float here = swell(p), e = .07;
      vec3 n = normalize(vec3(here - swell(p + vec2(e, 0.)), .19, here - swell(p + vec2(0., e))));
      vec3 back = reflect(-eye, n);
      back.y = abs(back.y);
      vec3 sky = min(heaven(back), 2.);
      vec2 q = shown.xy / shown.w + n.xz * vec2(.16, .1);
      vec3 seen = mix(sky * mix(.35, 1., smoothstep(.2, .9, back.y)), texture2D(tDiffuse, q).rgb, mirror);
      float edge = .04 + .96 * pow(1. - max(dot(n, eye), 0.), 5.);
      float bank = smoothstep(1.2, 3.4, abs(across) + (here - .5) * 1.6);
      vec3 deep = mix(vec3(.035, .105, .1), vec3(.13, .15, .115), bank); // melt water over stones
      // Torn white streaks where two currents meet, most along the banks and over the edge
      float one = texture2D(grain, vec2(p.x * .34 + .1 * sin(p.y * .7), p.y * .075 - wind * .11)).r, two = texture2D(grain, vec2(p.x * .55, p.y * .13 - wind * .19)).a;
      float fine = texture2D(grain, vec2(p.x * 1.7, p.y * .8 - wind * .8)).r;
      float foam = smoothstep(.1, .0, abs(one - two)) * smoothstep(.38, .62, fine) * (.25 + .75 * bank);
      foam = max(foam, smoothstep(43., 47., vAt.z) * smoothstep(.3, .6, fine));
      vec3 c = mix(deep, seen, clamp(edge * 1.5 + .14, 0., 1.));
      c = mix(c, vec3(.78, .84, .88), foam * .75);
      c += vec3(1.8, 1.35, .9) * pow(max(dot(n, normalize(eye + ${vec(SUN)})), 0.), 180.) * (1. - foam);
      vec4 mist = haze(air);
      gl_FragColor = vec4(mix(c, mist.rgb, mist.a), length(air));
    }`,
}

const view = new THREE.Frustum(), matrix = new THREE.Matrix4(), pool = new THREE.Box3(new THREE.Vector3(GORGE.x - 4, WATER, FROM), new THREE.Vector3(GORGE.x + 4, WATER, 44))
export default function River({ sky }: { sky: THREE.Texture }) {
  const { gl, scene } = useThree()
  const mirrors = useGame((s) => LEVELS[s.quality].deep[0]) && !phone()
  const river = useMemo(() => {
    const geometry = shape(), r = new Reflector(geometry, { shader: SHADER, textureWidth: 512, textureHeight: 512, multisample: 0, clipBias: 0.02 })
    Object.assign((r.material as THREE.ShaderMaterial).uniforms, { wind, sky: { value: sky }, grain: { value: grain.value } })
    r.rotation.x = -Math.PI / 2
    r.position.copy(MIDDLE)
    const reflect = r.onBeforeRender
    r.onBeforeRender = () => {} // drawn below instead, before the frame and only every second time
    return { mesh: r, geometry, reflect }
  }, [sky])
  useEffect(() => () => { river.geometry.dispose(); river.mesh.dispose() }, [river])
  const water = useRef<Reflector>(null), odd = useRef(false)
  useFrame(({ camera }) => {
    const mesh = water.current!, away = camera.position.distanceTo(MIDDLE)
    mesh.visible = away < SEEN + 16
    const { mirror } = (mesh.material as THREE.ShaderMaterial).uniforms
    // Only from the bridge can you look down on the water
    const strength = 1 - smooth(8.5, 11, Math.abs(camera.position.x - GORGE.x))
    if (!mirrors || !strength || away > SEEN) { mirror.value = 0; return }
    camera.updateMatrixWorld()
    if (!view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsBox(pool)) return
    // Every second frame is enough under ripples
    if ((odd.current = !odd.current) && mirror.value) return
    mirror.value = strength
    mesh.updateMatrixWorld()
    mesh.getReflectionCamera(camera).layers.set(MIRRORED)
    river.reflect.call(mesh, gl, scene, camera, mesh.geometry, mesh.material as THREE.Material, null as unknown as THREE.Group)
  })
  return <primitive ref={water} object={river.mesh} renderOrder={0.6} dispose={null} />
}
