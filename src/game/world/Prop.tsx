'use client'
import { useEffect, useMemo } from 'react'
import type { BufferGeometry } from 'three'
import { alive } from './build'

const plain = (material: Parameters<typeof alive>[0]) => alive(material)
/** Everything that stands still in one place: one mesh, one draw call. */
export default function Prop({ build }: { build: () => BufferGeometry }) {
  const geometry = useMemo(() => build(), [build])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial ref={plain} vertexColors flatShading roughness={0.92} /></mesh>
}
