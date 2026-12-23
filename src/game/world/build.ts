// Builds props from simple shapes. Everything static in one place becomes one mesh, so it costs one draw call.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** The shared colours, from reference/concept-scene.js. */
export const COLOURS = {
  brick: '#c9703f', roof: '#ad5432', wood: '#4a2a22', stone: '#8d7c80', gold: '#f4b942',
  pine: '#2f6b57', pineLight: '#3d8160', flower: '#d42e58', flowerLight: '#e8436a',
  grass: '#6f9a4a', moss: '#3f7a56', meadow: '#c79a45', path: '#e4b98a', rock: '#675a76', rockLight: '#857084', snow: '#fff4f0', cloud: '#ffe3da',
}
/** Brighter than white, so only these bloom. */
export const GLOW = { window: [6, 3.4, 1.1], lamp: [9, 5.2, 1.7], saved: [0.2, 2.6, 3.4], marker: [6, 3.6, 0.6] } satisfies Record<string, [number, number, number]>

type Vec = [number, number, number]
type Place = { at?: Vec; turn?: Vec; size?: Vec; bone?: number }
const spare = new THREE.Object3D()

/** One coloured piece. `bone` ties it to a joint of the trekker. */
export function part(shape: THREE.BufferGeometry, colour: string | Vec, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], bone }: Place = {}) {
  const g = shape.index ? shape.toNonIndexed() : shape.clone()
  shape.dispose()
  g.deleteAttribute('uv')
  spare.position.set(...at)
  spare.rotation.set(...turn)
  spare.scale.set(...size)
  spare.updateMatrix()
  g.applyMatrix4(spare.matrix)
  const count = g.getAttribute('position').count
  const c = new THREE.Color()
  if (typeof colour === 'string') c.set(colour)
  else c.setRGB(...colour)
  const colours = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) c.toArray(colours, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  if (bone !== undefined) {
    const index = new Uint16Array(count * 4), weight = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) { index[i * 4] = bone; weight[i * 4] = 1 }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4))
    g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4))
  }
  return g
}

export function merge(parts: THREE.BufferGeometry[], place?: Place) {
  const g = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  if (place) {
    spare.position.set(...(place.at ?? [0, 0, 0]))
    spare.rotation.set(...(place.turn ?? [0, 0, 0]))
    spare.scale.set(...(place.size ?? [1, 1, 1]))
    spare.updateMatrix()
    g.applyMatrix4(spare.matrix)
  }
  g.computeVertexNormals() // no shared corners, so every face stays flat
  return g
}
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)

/** Seconds, for everything that sways or flickers. */
export const wind = { value: 0 }
/** Instanced plants lean in the wind, more towards the top. */
export function sways(material: THREE.Material | null, amount: number) {
  if (!material) return
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader = `uniform float wind;\n${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float lean = max(0., position.y - .5) * ${amount.toFixed(3)}, own = instanceMatrix[3].x * .5 + instanceMatrix[3].z * .3;
      transformed.x += lean * (sin(wind * 1.4 + own) + .4 * sin(wind * 3.7 + own * 2.));
      transformed.z += lean * .6 * sin(wind * 1.1 + own * 1.7);`)}`
  }
  material.customProgramCacheKey = () => `sways${amount}`
}
/** Flags on a rope. The `drop` attribute is 0 at the rope and 1 at the loose edge. */
export function flutters(material: THREE.Material | null) {
  if (!material) return
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader = `uniform float wind;\nattribute float drop;\n${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float gust = .7 + .3 * sin(wind * .8 + position.x * .4);
      transformed.z += (.02 + .13 * drop) * sin(position.x * 7. - wind * 5.) * gust + drop * .1 * gust;
      transformed.y += drop * .05 * sin(position.x * 5. - wind * 6.);`)}`
  }
  material.customProgramCacheKey = () => 'flutters'
}
/** Lamp flames flicker, each in its own time. */
export function flickers(material: THREE.Material | null) {
  if (!material) return
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader = `uniform float wind;\nvarying float flame;\n${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float own = instanceMatrix[3].x * 3. + instanceMatrix[3].z;
      flame = .82 + .12 * sin(wind * 5. + own) + .08 * sin(wind * 13. + own * 2.);`)}`
    shader.fragmentShader = `varying float flame;\n${shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= flame;')}`
  }
  material.customProgramCacheKey = () => 'flickers'
}
