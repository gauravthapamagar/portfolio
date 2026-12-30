'use client'
// The sky picture, snowy peaks and the sea of clouds. All of it is far away and none of it can be touched.
// It is drawn last (`renderOrder`), so nothing is painted twice where the mountain stands in front.
import { useEffect, useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useLoader, useThree } from '@react-three/fiber'
import { phone } from '../state/quality'
import { HEAVEN, SKY_FAR, SUN, SUN_SEEN, vec } from './air'
import { peakAt, peaks } from './ground'
import River, { MIRRORED } from './River'
import { grain, wind } from './surface'
import laptopSky from './sky/laptop.webp'
import phoneSky from './sky/phone.webp'
import { hash } from './terrain'

/** Terrain below this is hidden by the clouds, so it is never built. */
export const CLOUDS = -5

const mirrored = (mesh: THREE.Object3D | null) => { mesh?.layers.enable(MIRRORED) }
const skyUniforms = (sky: THREE.Texture) => ({ wind, grain: { value: grain.value }, sky: { value: sky } })
const DOME = {
  side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 p; ${HEAVEN} void main(){ vec3 c = heaven(normalize(p)); gl_FragColor = vec4(c * min(1., 2.3 / max(c.r, max(c.g, c.b))), ${SKY_FAR.toFixed(1)}); }`, // below what glows
}
function Dome({ sky }: { sky: THREE.Texture }) {
  const uniforms = useMemo(() => skyUniforms(sky), [sky])
  return <mesh ref={mirrored} frustumCulled={false} renderOrder={3}><sphereGeometry args={[600, 24, 16]} /><shaderMaterial args={[DOME]} uniforms={uniforms} /></mesh>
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

/** Every fourth of the circle is its own mesh, so the peaks behind the camera are skipped. */
function buildPeaks(quarter: number) {
  const round = phone() ? 52 : 80, deep = phone() ? 13 : 20, g = new THREE.PlaneGeometry(1, 1, round, deep), p = g.getAttribute('position')
  for (let k = 0; k < p.count; k++) {
    const i = k % (round + 1), j = Math.floor(k / (round + 1)), edge = i === 0 || i === round || j === 0 || j === deep
    const a = ((quarter + (i + (edge ? 0 : (hash(k, 31) - 0.5) * 0.6)) / round) * Math.PI) / 2, r = 146 + 206 * ((j + (edge ? 0 : (hash(k, 32) - 0.5) * 0.6)) / deep)
    const x = Math.cos(a) * r, z = Math.sin(a) * r
    p.setXYZ(k, x, (peakAt(x, z) * 2 + peakAt(x + 3, z) + peakAt(x - 3, z) + peakAt(x, z + 3) + peakAt(x, z - 3)) / 6, z) // averaged, or one sharp point makes a spike
  }
  g.deleteAttribute('uv')
  g.computeBoundingSphere()
  return g
}
function Peaks() {
  const quarters = useMemo(() => [0, 1, 2, 3].map(buildPeaks), [])
  return quarters.map((geometry) => <mesh ref={mirrored} key={geometry.uuid} geometry={geometry} renderOrder={2}><meshLambertMaterial ref={peaks} side={THREE.BackSide} /></mesh>) // the sheet is wound so that its top is its back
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
        void main() { at = position; at.y = swell(position.xz);
          at.y = min(at.y, mix(9., -1.5, smoothstep(11., 7., abs(at.x - 18.)) * smoothstep(52., 44., at.z) * step(8., at.z))); // never up into the gorge
          gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.); }`}
        fragmentShader={`
        varying vec3 at; uniform sampler2D grain; uniform float wind; ${HEAVEN} ${SWELL}
        void main() {
          float away = distance(at.xz, cameraPosition.xz), e = 1.2 + away * .012;
          float here = swell(at.xz);
          vec3 n = normalize(vec3(here - swell(at.xz + vec2(e, 0.)), e, here - swell(at.xz + vec2(0., e))));
          float fluff = texture2D(grain, at.xz * .05 + wind * .003).r * .6 + texture2D(grain, at.xz * .17).a * .4;
          n = normalize(n + (fluff - .5) * vec3(1.5, 0., 1.1));
          float day = clamp(dot(n, vec3(${SUN.toArray().map((n) => n.toFixed(3)).join()})), 0., 1.), deep = smoothstep(-3., 5., at.y + (fluff - .5) * 2.5);
          vec3 cloud = mix(vec3(.36, .44, .56), vec3(1.2, 1.02, .82), day * .95 + deep * .25) * (.6 + .5 * deep);
          vec3 d = normalize(at + vec3(0., ${(CLOUDS - 3).toFixed(1)}, 0.) - cameraPosition);
          cloud += vec3(1., .7, .4) * pow(max(dot(d, vec3(${SUN_SEEN.toArray().map((n) => n.toFixed(3)).join()})), 0.), 8.) * .4;
          if (away > 60.) cloud = mix(cloud, heaven(normalize(vec3(d.x, .01, d.z))) * .9, smoothstep(60., 420., away) * .92);
          gl_FragColor = vec4(cloud, away);
        }`} />
    </mesh>
  )
}
const SWELL = /* glsl */ `
  float swell(vec2 q) {
    float big = textureLod(grain, q * .0052 + wind * vec2(.0009, .0004), 0.).r, small = textureLod(grain, q * .019 - wind * vec2(.0016, .0007), 0.).a;
    return pow(big, 1.4) * 21. - 8. + abs(small - .5) * 13.;
  }`

/** Soft cards that hide nothing behind them. Smoke.tsx uses the same blending. */
export const MIST = {
  transparent: true, depthWrite: false,
  // Its alpha must not touch the distances kept there, see Finish.tsx
  blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */ `
    varying vec2 at; varying float own, warm;
    void main() {
      at = uv; own = instanceMatrix[3].x;
      vec4 p = instanceMatrix * vec4(position, 1.);
      warm = pow(max(dot(normalize(p.xyz - cameraPosition), ${vec(SUN_SEEN)}), 0.), 3.);
      gl_Position = projectionMatrix * viewMatrix * p;
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D grain; uniform float wind; varying vec2 at; varying float own, warm;
    void main() {
      vec2 q = at * vec2(.9, .34) + vec2(own * .13 + wind * .0035, own * .07);
      float puff = texture2D(grain, q).r * .65 + texture2D(grain, q * 2.7 - vec2(wind * .004, 0.)).a * .35;
      vec2 c = at * 2. - 1.;
      float soft = (1. - smoothstep(.35, 1., abs(c.x))) * smoothstep(0., .3, at.y) * (1. - smoothstep(.3, 1., at.y));
      gl_FragColor = vec4(mix(vec3(.62, .71, .84), vec3(1.15, .96, .76), warm), soft * smoothstep(.3, .62, puff + soft * .12) * .72);
    }`,
}
/** A few soft banks of mist that drift at the foot of the far peaks. */
function Mist() {
  const uniforms = useMemo(() => ({ wind, grain: { value: grain.value } }), []), count = phone() ? 9 : 14
  const place = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh) return
    const o = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      const a = ((i + (hash(i, 41) - 0.5) * 0.7) / count) * Math.PI * 2, r = 150 + hash(i, 42) * 34
      o.position.set(Math.cos(a) * r, 5 + hash(i, 43) * 7, Math.sin(a) * r)
      o.lookAt(0, o.position.y, 0)
      o.scale.set(100 + hash(i, 44) * 50, 24 + hash(i, 45) * 12, 1)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
    }
  }
  return <instancedMesh ref={place} args={[undefined, undefined, count]} frustumCulled={false} renderOrder={4}><planeGeometry /><shaderMaterial args={[MIST]} uniforms={uniforms} /></instancedMesh>
}

/** The shader unpacks the picture itself. Smaller copies would show a seam behind the walker. */
const PICTURE = { minFilter: THREE.LinearFilter, generateMipmaps: false, wrapS: THREE.RepeatWrapping }
export default function Sky() {
  const sky = useLoader(THREE.TextureLoader, (phone() ? phoneSky : laptopSky).src)
  useLayoutEffect(() => { Object.assign(sky, PICTURE, { needsUpdate: true }) }, [sky])
  return <><Glow sky={sky} /><Dome sky={sky} /><Peaks /><CloudSea sky={sky} /><River sky={sky} /><Mist /></>
}
