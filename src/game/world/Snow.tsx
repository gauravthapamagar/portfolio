'use client'
// Loose snow that the wind drives low over the ground near the summit: thin streaks, and soft veils that slide along the snow. The graphics card moves all of it.
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { phone } from '../state/quality'
import { SUN_SEEN, vec } from './air'
import { WIND } from './rope'
import { MIST } from './Sky'
import { hash, terrainAt } from './terrain'
import { grain, wind } from './surface'

/** The patch of ground it blows over, and the heights in it, one every half metre: [x, z, width, depth]. */
const [LEFT, BACK, W, D] = [-32, -32, 64, 48]
function heights() {
  const w = W * 2, d = D * 2, data = new Float32Array(w * d)
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) data[j * w + i] = terrainAt(LEFT + (i + 0.5) / 2, BACK + (j + 0.5) / 2)
  const map = new THREE.DataTexture(data, w, d, THREE.RedFormat, THREE.FloatType)
  map.needsUpdate = true
  return map
}

const BOX = 17 // metres round a point ahead of the camera. What blows out on one side comes back in on the other
const FROM = [30.5, 36] // metres up: from the first flakes to all of them

const SNOW = {
  ...MIST,
  vertexShader: /* glsl */ `
    attribute vec4 own; varying vec2 at; varying float veil, bright, seed;
    uniform float wind; uniform sampler2D ground;
    float land(vec2 q) { // by hand, because cards need not smooth this kind of picture
      vec2 p = (q - vec2(${LEFT.toFixed(1)}, ${BACK.toFixed(1)})) * 2. - .5; ivec2 i = ivec2(floor(p)); vec2 f = fract(p);
      float a = texelFetch(ground, i, 0).r, b = texelFetch(ground, i + ivec2(1, 0), 0).r, c = texelFetch(ground, i + ivec2(0, 1), 0).r, d = texelFetch(ground, i + 1, 0).r;
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    void main() {
      at = uv * 2. - 1.; veil = step(own.w, ${(0.11).toFixed(2)}); seed = own.x;
      vec2 blow = normalize(vec2(${WIND.x}, ${WIND.z})), aside = vec2(-blow.y, blow.x);
      float gust = .6 + .4 * sin(wind * .7 + own.y * 2.) , speed = mix(3.2 + own.z * 3.4, 2.1, veil);
      vec3 look = vec3(-viewMatrix[0].z, 0., -viewMatrix[2].z);
      vec2 mid = cameraPosition.xz + normalize(look.xz + 1e-4) * ${(BOX * 0.42).toFixed(2)};
      vec2 q = own.xy * ${BOX.toFixed(1)} + blow * speed * wind + aside * sin(wind * 1.7 + own.z * 40.) * .22;
      q = mid + mod(q - mid, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)};
      float y = land(q), low = own.z * own.z; // most of it hugs the ground
      float hop = abs(sin(wind * (1.5 + own.z) + own.x * 50.));
      vec3 p = vec3(q.x, y + mix(.04 + low * 1.25 * (.45 + .55 * hop), .17 + own.x * .24, veil), q.y);
      // Along the ground, not through it
      vec3 way = normalize(vec3(blow.x, land(q + blow * .5) - y, blow.y));
      float edge = max(abs(q.x - mid.x), abs(q.y - mid.y)) / ${(BOX / 2).toFixed(1)};
      vec3 eye = normalize(p - cameraPosition);
      float near = distance(p, cameraPosition), sun = pow(max(dot(eye, ${vec(SUN_SEEN)}), 0.), 4.);
      bright = (.78 + .55 * sun) * smoothstep(${FROM[0].toFixed(1)}, ${FROM[1].toFixed(1)}, y) * smoothstep(1., .72, edge) * smoothstep(1., 2.6, near) * gust;
      vec3 up = normalize(cross(way, eye)), wide = mix(way * (.05 + own.z * .07), way * (1.6 + own.z * 1.6), veil), high = mix(up * (.005 + own.x * .006 + near * .0004), up * (.2 + own.x * .28), veil);
      gl_Position = bright < .02 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p + wide * at.x + high * at.y, 1.);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D grain; uniform float wind; varying vec2 at; varying float veil, bright, seed;
    void main() {
      float soft = (1. - at.x * at.x) * (1. - at.y * at.y), a = soft * 1.1;
      if (veil > .5) a = soft * smoothstep(.38, .78, texture2D(grain, vec2(at.x * .3 - wind * .16 + seed * 7., at.y * .16 + seed * 3.)).r + soft * .16) * .8;
      // The sun catches the top of a drift, and its foot is in its own shade: that is what shows it on white ground
      float lit = clamp(bright * 1.3 - .25, 0., 1.) * mix(1., smoothstep(-.7, .25, at.y), veil);
      gl_FragColor = vec4(mix(vec3(.5, .6, .78), vec3(1.75, 1.46, 1.14), lit), min(a * bright, .95));
    }`,
}

export default function Snow() {
  const { geometry, uniforms } = useMemo(() => {
    const many = phone() ? 260 : 900, geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry() as unknown as THREE.InstancedBufferGeometry)
    geometry.setAttribute('own', new THREE.InstancedBufferAttribute(Float32Array.from({ length: many * 4 }, (_, k) => hash(k, 401)), 4))
    geometry.instanceCount = many
    return { geometry, uniforms: { wind, grain: { value: grain.value }, ground: { value: heights() } } }
  }, [])
  useEffect(() => () => { geometry.dispose(); uniforms.ground.value.dispose() }, [geometry, uniforms])
  return <mesh geometry={geometry} frustumCulled={false} renderOrder={6}><shaderMaterial args={[SNOW]} uniforms={uniforms} side={THREE.DoubleSide} /></mesh>
}
