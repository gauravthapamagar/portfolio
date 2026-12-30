'use client'
// The last pass over the whole picture: motion blur, contact shadows, sun shafts and colour grading.
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useThree } from '@react-three/fiber'
import { Effect, ShaderPass } from 'postprocessing'
import { shutter, trekker } from '../state/trekker'
import { SKY_FAR, SUN_SEEN } from './air'

const GRADE = /* glsl */ `
  vec3 grade(vec3 c) {
    float l = dot(c, vec3(.2126, .7152, .0722));
    if (l > 1.8) return c; // lamps and windows keep their colour
    c = mix(vec3(l), c, 1.02) * mix(.84, 1.05, smoothstep(0., .45, l)); // deeper shade
    return c * mix(vec3(.95, .99, 1.07), vec3(1.04, 1., .95), smoothstep(.02, .7, l)); // cool shade, warm light
  }`
const MAIN = (deep: boolean) => /* glsl */ `
  ${GRADE}
  uniform sampler2D soft; uniform vec3 sun, who; uniform vec4 blur; uniform mat4 before;
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec3 c = inputColor.rgb;
    ${deep ? `
    #ifdef MOVING // how far each point moved since the last frame. The trekker moves with the camera and stays sharp
      vec3 at = normalize(vec3((uv * 2. - 1.) * blur.xy, -1.)) * inputColor.a;
      vec4 was = before * vec4(at, 1.);
      vec2 trail = (uv - (was.xy / was.w * .5 + .5)) * blur.z * smoothstep(1., 1.9, distance(at, who));
      trail *= min(1., .03 / (length(trail) + 1e-5));
      float sum = 1.;
      if (dot(trail, trail) > 1e-7) for (int i = 0; i < 6; i++) {
        vec4 one = texture2D(inputBuffer, uv + trail * (float(i) - 2.5) / 5.);
        float own = step(inputColor.a * .75, one.a); // nothing near is smeared over what is behind it
        c += min(one.rgb, vec3(4.)) * own; sum += own;
      }
      c /= sum;
    #endif
    vec2 s = texture2D(soft, uv).rg, off = (sun.xy - uv) * vec2(aspect, 1.);
    if (max(c.r, c.g) < 1.8) c *= s.g;
    c += vec3(1., .74, .45) * s.r * exp(-dot(off, off) * 2.2) * sun.z;` : ''}
    outputColor = vec4(grade(c), 1.);
  }`

/**
 * Red: how much open sky lies between each point and the sun. Green: how much of the open air close to each point is free.
 * Both are soft, so they are worked out on a picture half as wide and half as high. Full size costs 3 ms more.
 * Every surface writes its distance as alpha, see air.ts.
 */
const softMaterial = () => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { picture: { value: null }, texel: { value: new THREE.Vector2() }, lens: { value: new THREE.Vector2() }, sun: { value: new THREE.Vector3() } },
  vertexShader: 'varying vec2 uv2; void main() { uv2 = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: /* glsl */ `
  varying vec2 uv2;
  uniform sampler2D picture;
  uniform vec2 texel, lens;
  uniform vec3 sun; // where it is on the screen, and how strong its shafts are
  float far(vec2 p) { return textureLod(picture, p, 0.).a; }
  vec3 at(vec2 p) { return normalize(vec3((p * 2. - 1.) * lens, -1.)) * far(p); }
  float open(float turn) {
    vec3 here = at(uv2);
    if (-here.z > 45.) return 1.;
    vec2 dx = vec2(texel.x * 6., 0.), dy = vec2(0., texel.y * 6.); // wide steps: alpha is too coarse for one pixel
    vec3 r = at(uv2 + dx) - here, l = here - at(uv2 - dx), u = at(uv2 + dy) - here, d = here - at(uv2 - dy);
    vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
    float sum = 0.;
    vec2 wide = min(.55 / (lens * -here.z) * .5, vec2(.08));
    for (int i = 0; i < 6; i++) {
      float a = turn * .8 + float(i) * 2.4, reach = sqrt((float(i) + .6) / 6.); // a small turn: a large one shows as grain
      vec3 v = at(uv2 + vec2(cos(a), sin(a)) * reach * wide) - here;
      float d2 = dot(v, v);
      sum += max(dot(v, n) - .012 - .0025 * -here.z, 0.) / (d2 + .02) * smoothstep(.5, .15, d2);
    }
    return mix(1., exp(-sum * .3), smoothstep(45., 25., -here.z));
  }
  void main() {
    float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), light = 0.;
    if (sun.z > 0.) {
      vec2 leap = (sun.xy - uv2) / 12.;
      for (int i = 0; i < 12; i++) light += smoothstep(600., ${SKY_FAR.toFixed(1)}, far(clamp(uv2 + leap * (float(i) + turn), 0., 1.))) * (1. - float(i) / 16.);
    }
    gl_FragColor = vec4(light / 12., open(turn), 0., 1.);
  }`,
})

const spot = new THREE.Vector3(), ahead = new THREE.Vector3()
class FinishEffect extends Effect {
  target = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false })
  material = softMaterial()
  pass = new ShaderPass(this.material)
  last = new THREE.Matrix4()
  ready = false
  constructor(readonly deep: boolean, readonly camera: THREE.Camera) {
    super('Finish', MAIN(deep), { uniforms: new Map<string, THREE.Uniform>([['soft', new THREE.Uniform(null)], ['sun', new THREE.Uniform(new THREE.Vector3())], ['who', new THREE.Uniform(new THREE.Vector3())], ['blur', new THREE.Uniform(new THREE.Vector4())], ['before', new THREE.Uniform(new THREE.Matrix4())]]) })
  }
  setSize(width: number, height: number) {
    this.target.setSize(Math.ceil(width / 2), Math.ceil(height / 2))
    this.material.uniforms.texel.value.set(1 / width, 1 / height)
  }
  update(renderer: THREE.WebGLRenderer, input: THREE.WebGLRenderTarget, delta = 1 / 60) {
    if (!this.deep) return
    const { projectionMatrix: { elements }, position } = this.camera, { picture, lens, sun } = this.material.uniforms
    const facing = this.camera.getWorldDirection(ahead).dot(SUN_SEEN)
    spot.copy(SUN_SEEN).multiplyScalar(500).add(position).project(this.camera)
    sun.value.set(spot.x / 2 + 0.5, spot.y / 2 + 0.5, 0.55 * THREE.MathUtils.smoothstep(facing, 0.55, 0.85))
    lens.value.set(1 / elements[0], 1 / elements[5])
    picture.value = input.texture
    this.pass.render(renderer, null, this.target)
    this.uniforms.get('sun')!.value.copy(sun.value)
    this.uniforms.get('soft')!.value = this.target.texture
    // Two shaders: the blur costs 0.7 ms even where it does nothing. The first frame uses it, so it is built while the game loads
    const moving = shutter.value > 0 || !this.ready
    this.ready = true
    if (moving !== this.defines.has('MOVING')) {
      if (moving) this.defines.set('MOVING', '1')
      else this.defines.delete('MOVING')
      this.setChanged()
    }
    // As long as a shutter open for half of a sixtieth of a second, whatever the frame rate
    this.uniforms.get('blur')!.value.set(lens.value.x, lens.value.y, shutter.value * Math.min(1, 0.5 / 60 / Math.max(delta, 0.001)), 0)
    this.uniforms.get('who')!.value.copy(trekker).applyMatrix4(this.camera.matrixWorldInverse)
    this.uniforms.get('before')!.value.multiplyMatrices(this.last, this.camera.matrixWorld)
    this.last.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse)
  }
}

/** `deep`: also contact shadows and sun shafts. */
export default function Finish({ deep }: { deep: boolean }) {
  const camera = useThree((s) => s.camera)
  const effect = useMemo(() => new FinishEffect(deep, camera), [deep, camera])
  useEffect(() => () => effect.dispose(), [effect])
  return <primitive object={effect} dispose={null} />
}
