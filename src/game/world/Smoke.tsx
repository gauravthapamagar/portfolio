'use client'
// Chimney smoke: soft puffs, each lit from the sun's side and darker on the other. The graphics card moves them.
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { phone } from '../state/quality'
import { SUN, vec } from './air'
import { WIND } from './rope'
import { grain, wind } from './surface'
import { MIST } from './Sky'

const SMOKE = {
  ...MIST,
  vertexShader: /* glsl */ `
    attribute vec4 from; varying vec2 at; varying float life, own;
    uniform float wind;
    void main() {
      own = fract(from.w * 7.31);
      life = fract(wind * .085 + from.w);
      at = uv * 2. - 1.;
      vec3 p = from.xyz + vec3(${WIND.x}, 0., ${WIND.z}) * (life * .5 + life * life * 3.4) + vec3(0., 3.7 * pow(life, .85), 0.);
      p += vec3(sin(life * 7. + own * 6. + wind * .3), 0., cos(life * 6. + own * 9.)) * .3 * life;
      vec4 seen = viewMatrix * vec4(p, 1.);
      seen.xy += at * (.27 + life * 1.05);
      gl_Position = projectionMatrix * seen;
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D grain; uniform float wind; varying vec2 at; varying float life, own;
    void main() {
      float r = length(at);
      if (r > .98) discard;
      vec2 q = at * .2 + vec2(own * 3., own * 7. - wind * .012);
      float cloud = texture2D(grain, q).r, puff = cloud * .62 + texture2D(grain, q * 2.6 + wind * .008).a * .38;
      float body = smoothstep(.1, .75, (1. - r) * 1.25 + (puff - .5) * 1.5) * smoothstep(1., .7, r);
      // Round like a ball, with the lumps of the smoke on it
      vec3 n = normalize(vec3(at + (cloud - texture2D(grain, q + .025).r) * 6., sqrt(max(.05, 1. - r * r))));
      float day = smoothstep(-.55, .9, dot(n, (viewMatrix * vec4(${vec(SUN)}, 0.)).xyz));
      gl_FragColor = vec4(mix(vec3(.38, .42, .49), vec3(1.02, .9, .76), day), body * smoothstep(0., .06, life) * pow(1. - life, 1.3) * .8);
    }`,
}

/** `from`: the tops of the chimneys. */
export default function Smoke({ from }: { from: THREE.Vector3[] }) {
  const { geometry, uniforms } = useMemo(() => {
    const each = phone() ? 9 : 12, geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry() as unknown as THREE.InstancedBufferGeometry)
    geometry.setAttribute('from', new THREE.InstancedBufferAttribute(Float32Array.from(from.flatMap(({ x, y, z }, c) => Array.from({ length: each }, (_, i) => [x, y, z, (i + c * 0.37) / each]).flat())), 4))
    geometry.instanceCount = each * from.length
    geometry.boundingSphere = new THREE.Sphere(from[0].clone().setY(from[0].y + 2), 5 + Math.max(...from.map((p) => p.distanceTo(from[0]))))
    return { geometry, uniforms: { wind, grain: { value: grain.value } } }
  }, [from])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} renderOrder={5}><shaderMaterial args={[SMOKE]} uniforms={uniforms} /></mesh>
}
/** The top of a chimney at `local` on a building. */
export const chimney = (local: [number, number, number], { x, y, z, turn, size }: { x: number; y: number; z: number; turn: number; size: number }) =>
  new THREE.Vector3(...local).multiplyScalar(size).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn).add(new THREE.Vector3(x, y, z))
