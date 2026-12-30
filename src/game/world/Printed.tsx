'use client'
// Flat things with a picture on them: the sign, the notice and the map, drawn in code with the site's own font.
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/** A picture `w` by `h` pixels, drawn by `draw`. */
export function print(w: number, h: number, draw: (c: CanvasRenderingContext2D, font: string) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!, getComputedStyle(document.body).fontFamily)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** The picture that `make` draws, thrown away with the stop. */
export function usePrint(make: () => THREE.Texture) {
  const texture = useMemo(() => make(), [make])
  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

export const Paper = ({ map }: { map: THREE.Texture }) => <meshStandardMaterial map={map} roughness={0.9} />

const blank = new THREE.DataTexture(new Uint8Array(4).fill(255), 1, 1)
/** Never drawn. Like `RoomsReady`, so walking up to a stop never waits for these two shaders. */
export const PrintsReady = () => (
  <>
    <mesh visible={false} receiveShadow><planeGeometry /><Paper map={blank} /></mesh>
    <mesh visible={false}><planeGeometry /><meshBasicMaterial map={blank} /></mesh>
  </>
)
