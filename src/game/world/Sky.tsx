'use client'
// The sky picture, snowy peaks and the sea of clouds. All of it is far away and none of it can be touched.
// It is drawn last (`renderOrder`), so nothing is painted twice where the mountain stands in front.
import { useEffect, useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useLoader, useThree } from '@react-three/fiber'
import { phone } from '../state/quality'
import { HEAVEN, SKY_FAR, SUN, SUN_SEEN } from './air'
import { merge } from './build'
import { KIND, grain, surface, wind } from './surface'
import laptopSky from './sky/laptop.webp'
import phoneSky from './sky/phone.webp'
import { hash, noise, ridge } from './terrain'

/** Terrain below this is hidden by the clouds, so it is never built. */
export const CLOUDS = -5

const skyUniforms = (sky: THREE.Texture) => ({ wind, grain: { value: grain.value }, sky: { value: sky } })
const DOME = {
  side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 p; ${HEAVEN} void main(){ vec3 c = heaven(normalize(p)); gl_FragColor = vec4(c * min(1., 2.3 / max(c.r, max(c.g, c.b))), ${SKY_FAR.toFixed(1)}); }`, // below what glows
}
function Dome({ sky }: { sky: THREE.Texture }) {
  const uniforms = useMemo(() => skyUniforms(sky), [sky])
  return <mesh frustumCulled={false} renderOrder={3}><sphereGeometry args={[600, 24, 16]} /><shaderMaterial args={[DOME]} uniforms={uniforms} /></mesh>
}

/** The sky lights everything a little, so shadows are filled with its colours and metal has something to mirror. From below comes what the clouds throw back. */
const ROOM = { ...DOME, fragmentShader: `varying vec3 p; ${HEAVEN} void main(){ vec3 d = normalize(p); gl_FragColor = vec4(mix(vec3(.62, .57, .52), min(heaven(d), 6.), smoothstep(-.08, .04, d.y)), 1.); }` }
function Glow({ sky }: { sky: THREE.Texture }) {
  const get = useThree((s) => s.get)
  useEffect(() => {
    const { gl, scene } = get()
    const maker = new THREE.PMREMGenerator(gl), room = new THREE.Scene()
    const ball = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ ...ROOM, uniforms: skyUniforms(sky) }))
    room.add(ball)
    const light = maker.fromScene(room, 0.02)
    scene.environment = light.texture
    scene.environmentIntensity = 0.42
    ball.geometry.dispose(); ball.material.dispose(); maker.dispose()
    return () => { scene.environment = null; light.dispose() }
  }, [get, sky])
  return null
}

const PEAKS = 24
/** Every fourth of the circle is its own mesh, so the peaks behind the camera are skipped. */
function buildPeaks(quarter: number) {
  const rock = new THREE.Color('#5d6068')
  return merge(Array.from({ length: PEAKS / 4 }, (_, n) => {
    const i = quarter * (PEAKS / 4) + n
    const angle = (i / PEAKS) * Math.PI * 2 + (hash(i, 31) - 0.5) * 0.12
    const away = 195 + hash(i, 32) * 70, tall = 40 + hash(i, 33) * 38, wide = tall * (0.95 + hash(i, 34) * 0.3)
    const cone = new THREE.ConeGeometry(wide, tall, phone() ? 15 : 26, phone() ? 6 : 11, true)
    const p = cone.getAttribute('position')
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k), down = 0.5 - y / tall, a = Math.atan2(p.getZ(k), p.getX(k))
      const s = 1 + (ridge(Math.cos(a) * 2 + i * 7, Math.sin(a) * 2 + down * 2.2) - 0.55) * 0.95 * Math.min(1, down * 3)
      p.setXYZ(k, p.getX(k) * s, y + (noise(Math.cos(a) * 3 + i * 5, Math.sin(a) * 3 + down * 9) - 0.5) * tall * 0.09, p.getZ(k) * s)
    }
    cone.computeVertexNormals()
    const g = cone.toNonIndexed(), corners = g.getAttribute('position').count
    cone.dispose()
    g.deleteAttribute('uv')
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(corners * 3).map((_, k) => rock.toArray()[k % 3]), 3))
    g.setAttribute('push', new THREE.BufferAttribute(new Float32Array(corners * 3), 3))
    g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(corners).fill(KIND.peak), 1))
    return g.translate(Math.cos(angle) * away, tall / 2 - 16, Math.sin(angle) * away)
  }))
}
const rocky = (material: THREE.Material | null) => surface(material, 'peaks', [KIND.peak])
function Peaks() {
  const quarters = useMemo(() => [0, 1, 2, 3].map(buildPeaks), [])
  return quarters.map((geometry) => <mesh key={geometry.uuid} geometry={geometry} renderOrder={2}><meshLambertMaterial ref={rocky} vertexColors /></mesh>)
}

/** A sea of clouds that rolls slowly round the mountain: one sheet, shaped and lit by the graphics card. */
function CloudSea({ sky }: { sky: THREE.Texture }) {
  const geometry = useMemo(() => {
    const g = new THREE.RingGeometry(24, 560, phone() ? 56 : 110, phone() ? 26 : 46).rotateX(-Math.PI / 2), p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) { // finer rings near the mountain
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), u = Math.max(0, r - 24) / 536, to = 24 + 536 * u ** 2.6
      p.setXYZ(i, (x / r) * to, 0, (z / r) * to)
    }
    return g
  }, [])
  const uniforms = useMemo(() => skyUniforms(sky), [sky])
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} position-y={CLOUDS - 3} frustumCulled={false} renderOrder={1}>
      <shaderMaterial uniforms={uniforms} vertexShader={`
        varying vec3 at; uniform sampler2D grain; uniform float wind; ${SWELL}
        void main() { at = position; at.y = swell(position.xz); gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.); }`}
        fragmentShader={`
        varying vec3 at; uniform sampler2D grain; uniform float wind; ${HEAVEN} ${SWELL}
        void main() {
          float away = distance(at.xz, cameraPosition.xz), e = 1.2 + away * .012;
          vec3 n = normalize(vec3(swell(at.xz - vec2(e, 0.)) - swell(at.xz + vec2(e, 0.)), 2. * e, swell(at.xz - vec2(0., e)) - swell(at.xz + vec2(0., e))));
          float fluff = texture2D(grain, at.xz * .05 + wind * .003).r * .6 + texture2D(grain, at.xz * .17).a * .4;
          n = normalize(n + (fluff - .5) * vec3(1.5, 0., 1.1));
          float day = clamp(dot(n, vec3(${SUN.toArray().map((n) => n.toFixed(3)).join()})), 0., 1.), deep = smoothstep(-3., 5., at.y + (fluff - .5) * 2.5);
          vec3 cloud = mix(vec3(.36, .44, .56), vec3(1.2, 1.02, .82), day * .95 + deep * .25) * (.6 + .5 * deep);
          vec3 d = normalize(at + vec3(0., ${(CLOUDS - 3).toFixed(1)}, 0.) - cameraPosition);
          cloud += vec3(1., .7, .4) * pow(max(dot(d, vec3(${SUN_SEEN.toArray().map((n) => n.toFixed(3)).join()})), 0.), 8.) * .4;
          gl_FragColor = vec4(mix(cloud, heaven(normalize(vec3(d.x, .01, d.z))) * .9, smoothstep(60., 420., away) * .92), away);
        }`} />
    </mesh>
  )
}
const SWELL = /* glsl */ `
  float swell(vec2 q) {
    float big = textureLod(grain, q * .0052 + wind * vec2(.0009, .0004), 0.).r, small = textureLod(grain, q * .019 - wind * vec2(.0016, .0007), 0.).a;
    return pow(big, 1.4) * 21. - 8. + abs(small - .5) * 13.;
  }`

/** The shader unpacks the picture itself. Smaller copies would show a seam behind the walker. */
const PICTURE = { minFilter: THREE.LinearFilter, generateMipmaps: false, wrapS: THREE.RepeatWrapping }
export default function Sky() {
  const sky = useLoader(THREE.TextureLoader, (phone() ? phoneSky : laptopSky).src)
  useLayoutEffect(() => { Object.assign(sky, PICTURE, { needsUpdate: true }) }, [sky])
  return <><Glow sky={sky} /><Dome sky={sky} /><Peaks /><CloudSea sky={sky} /></>
}
