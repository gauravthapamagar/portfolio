'use client'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { phone } from '../state/quality'
import { SHINY, alive, shiny } from './build'

const plain = (material: THREE.Material | null) => alive(material)
/** Gold and windows become a second shape on the same corners, because mirroring the sky is too dear for whole walls. */
function split(loose: THREE.BufferGeometry) {
  const all = phone() ? loose : mergeVertices(loose) // shared corners are worked out only once. On a phone, finding them takes longer than it saves
  const kind = all.getAttribute('kind'), solid: number[] = [], bright: number[] = [], corners = all.index?.array ?? Array.from({ length: kind.count }, (_, k) => k)
  for (const k of corners) (SHINY.includes(kind.getX(k)) ? bright : solid).push(k)
  if (!bright.length) return [all]
  const glass = new THREE.BufferGeometry()
  for (const name in all.attributes) glass.setAttribute(name, all.attributes[name])
  all.setIndex(solid)
  glass.setIndex(bright)
  return [all, glass]
}
/** Everything that stands still in one place: one mesh, one draw call, and one more for its gold and its lit rooms. */
export default function Prop({ build }: { build: () => THREE.BufferGeometry }) {
  const [solid, bright] = useMemo(() => split(build()), [build])
  useEffect(() => () => { solid.dispose(); bright?.dispose() }, [solid, bright])
  return (
    <>
      <mesh geometry={solid} castShadow receiveShadow><meshLambertMaterial ref={plain} vertexColors /></mesh>
      {bright && <mesh geometry={bright} receiveShadow><meshStandardMaterial ref={shiny} vertexColors /></mesh>}
    </>
  )
}
/** Never drawn. It has the shader of rooms and gold ready before the first frame, so walking up to a house never waits for it. */
export const RoomsReady = () => <mesh visible={false} receiveShadow><planeGeometry /><meshStandardMaterial ref={shiny} vertexColors /></mesh>
