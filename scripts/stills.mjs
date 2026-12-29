// Photographs the real game for the start screen: src/app/_start/*.webp, the lamps and flags in positions.json, and the share picture.
// Run the site with NEXT_PUBLIC_TEST=1 on port 3100 (as playwright.config.ts does), then: node scripts/stills.mjs (add --share for the share picture alone)
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { chromium } from '@playwright/test'

const sharp = createRequire(createRequire(import.meta.url).resolve('next/package.json'))('sharp')
const OUT = 'src/app/_start'
const FRAMES = 16
// `flags`: the parts of the picture that move, in % of it: left, top, width, height
const SHOTS = {
  wide: { size: { width: 3200, height: 1440 }, fov: 33, from: [-22, 43, 131], to: [-7, 24.5, 0], flags: { summit: [47.531, 14.514, 10.469, 22.292], bridge: [63.5, 73.333, 11.188, 6.944] } },
  phone: { size: { width: 1266, height: 1688 }, fov: 46, from: [-24, 40, 122], to: [-4, 30, 0], flags: { summit: [39.968, 28.732, 23.697, 17.536] } },
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const buf = (url) => Buffer.from(url.split(',')[1], 'base64')
const positions = JSON.parse(await readFile(`${OUT}/positions.json`, 'utf8'))

await Promise.all(Object.entries(process.argv.includes('--share') ? {} : SHOTS).map(async ([name, { size, fov, from, to, flags }]) => {
  const page = await browser.newPage({ viewport: size })
  page.setDefaultTimeout(180_000)
  page.on('pageerror', (e) => console.error(name, e.message))
  // The flags must loop, so they keep one speed and everything else stands still
  await page.addInitScript(() => {
    const send = WebGL2RenderingContext.prototype.shaderSource
    WebGL2RenderingContext.prototype.shaderSource = function (shader, text) {
      send.call(this, shader, text.replace(/\bwind \* ([\d.]+)/g, (_, speed) => (['.8', '5.', '6.'].includes(speed) ? 'wind * 5.' : 'wind * 0.')).replace(/\bwind \* vec2/g, '0. * vec2'))
    }
  })
  await page.goto('http://localhost:3100/?quality=2')
  await page.getByRole('link', { name: 'Play The Climb' }).click()
  await page.waitForFunction(() => window.__still?.useGame.getState().ready)

  await page.evaluate(async ({ fov, from, to }) => {
    const { get, useGame, LEVELS, wind } = window.__still
    // All stops at once, the flags open, the bridge mended with its new planks, and shadows over the whole mountain
    Object.assign(LEVELS[2], { reach: [200, 200], shadows: 8192 })
    const { near, payment } = useGame.getState()
    useGame.setState({ quality: 1 })
    useGame.setState({ quality: 2, near: Object.fromEntries(Object.keys(near).map((k) => [k, true])), bell: 'rung', found: [0, 1, 2, 3, 4, 5], payment: { ...payment, step: 'delivered' } })
    const set = useGame.setState
    useGame.setState = (next) => { if (!next.near) set(next) }
    const pose = { time: 0 }
    get().internal.subscribe({ current: () => {
      const { camera, scene } = get()
      camera.position.set(...from); camera.fov = fov; camera.far = 900; camera.lookAt(...to); camera.updateProjectionMatrix(); camera.updateMatrixWorld()
      wind.value = pose.time
      scene.getObjectsByProperty('type', 'Mesh').forEach((m) => { if (m.isInstancedMesh && m.geometry.type === 'IcosahedronGeometry') m.visible = false }) // CSS draws the smoke
      const sun = scene.getObjectsByProperty('isDirectionalLight', true).find((l) => l.castShadow), box = sun.shadow.camera
      const away = sun.position.clone().sub(sun.target.position)
      sun.target.position.set(0, 18, 4); sun.position.copy(sun.target.position).add(away)
      Object.assign(box, { left: -62, right: 62, top: 62, bottom: -62 }); box.updateProjectionMatrix()
    } }, 0.5, { getState: get })
    let clock = 0
    window.frame = (time = 0, crop) => {
      const { gl, setFrameloop, advance } = get(), canvas = gl.domElement
      setFrameloop('never'); pose.time = time; clock = Math.max(clock, get().clock.elapsedTime) + 1 / 20; advance(clock)
      if (!crop) return canvas.toDataURL('image/png')
      const c = document.createElement('canvas'); [c.width, c.height] = [crop.width, crop.height]
      c.getContext('2d').drawImage(canvas, crop.left, crop.top, crop.width, crop.height, 0, 0, crop.width, crop.height)
      return c.toDataURL('image/png')
    }
    window.lamps = () => { // where the flames are, if nothing stands in front
      const { scene, camera, raycaster } = get(), list = []
      const lights = scene.getObjectsByProperty('isInstancedMesh', true).find((m) => m.geometry.parameters?.radius === 0.085)
      const place = lights.matrix.clone(), at = lights.position.clone(), solid = scene.getObjectsByProperty('isMesh', true).filter((m) => m.renderOrder < 1 && m !== lights && !m.isSkinnedMesh)
      for (let i = 0; i < lights.count; i++) {
        lights.getMatrixAt(i, place); at.setFromMatrixPosition(place)
        raycaster.set(camera.position, at.clone().sub(camera.position).normalize()); raycaster.far = at.distanceTo(camera.position) - 0.4
        const seen = !raycaster.intersectObjects(solid, false).length, p = at.project(camera)
        if (seen && Math.abs(p.x) < 1 && Math.abs(p.y) < 1) list.push([(p.x + 1) * 50, (1 - p.y) * 50].map((n) => +n.toFixed(2)))
      }
      return list
    }
    window.only = (what) => { // 'clouds': the cloud sea and the sky alone. 'mask': white where the cloud sea shows
      const { scene } = get(), Basic = lightless(scene)
      scene.traverse((o) => {
        if (!o.isMesh) return
        const sea = o.geometry.type === 'RingGeometry', sky = o.renderOrder === 3
        if (what === 'clouds') { o.visible = sea || sky; return }
        o.visible = !sky
        if (sea) { o.material = o.material.clone(); o.material.fragmentShader = 'void main() { gl_FragColor = vec4(1.); }' }
        else o.material = new Basic({ color: 0, fog: false, side: 2 })
      })
    }
    const lightless = (scene) => scene.getObjectsByProperty('isInstancedMesh', true).find((m) => m.geometry.parameters?.radius === 0.085).material.constructor
    // A few frames, so React, the plants and the shadows settle
    for (let i = 0; i < 20; i++) { window.frame(); await new Promise((r) => setTimeout(r, 60)) }
    // The planks drop in over a second
    for (let i = 0; i < 100; i++) window.frame(0, { left: 0, top: 0, width: 1, height: 1 })
  }, { fov, from, to })

  await sharp(buf(await page.evaluate(() => window.frame()))).webp({ quality: 86 }).toFile(`${OUT}/${name}.webp`)
  positions[name].lamps = await page.evaluate(() => window.lamps())
  positions[name].flags = []
  for (const [part, box] of Object.entries(flags)) {
    const px = [size.width, size.height, size.width, size.height].map((full, i) => Math.round((box[i] / 100) * full))
    const crop = { left: px[0], top: px[1], width: px[2], height: px[3] }, frames = []
    for (let k = 0; k < FRAMES; k++) frames.push({ input: buf(await page.evaluate(([t, c]) => window.frame(t, c), [((k / FRAMES) * Math.PI * 2) / 5, crop])), left: 0, top: k * crop.height })
    await sharp({ create: { width: crop.width, height: crop.height * FRAMES, channels: 3, background: '#000' } }).composite(frames).webp({ quality: 78 }).toFile(`${OUT}/flags-${name}-${part}.webp`)
    positions[name].flags.push(px.map((v, i) => +((v / [size.width, size.height][i % 2]) * 100).toFixed(3)))
  }
  if (name === 'wide') {
    await page.evaluate(() => window.only('clouds'))
    await sharp(buf(await page.evaluate(() => window.frame()))).resize(1600).webp({ quality: 70 }).toFile(`${OUT}/clouds.webp`)
    await page.evaluate(() => window.only('mask'))
    const { data, info } = await sharp(buf(await page.evaluate(() => window.frame()))).resize(1600).greyscale().linear(1.4, -20).raw().toBuffer({ resolveWithObject: true })
    await sharp({ create: { width: info.width, height: info.height, channels: 3, background: '#fff' } }).joinChannel(data, { raw: { width: info.width, height: info.height, channels: 1 } }).webp({ quality: 60, alphaQuality: 70 }).toFile(`${OUT}/clouds-mask.webp`)
  }
  await page.close()
  console.log(name, 'done')
}))
await writeFile(`${OUT}/positions.json`, `${JSON.stringify(positions)}\n`)

// The share picture: the start screen with larger text and nothing to press
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
await page.goto('http://localhost:3100/')
await page.addStyleTag({ content: `nextjs-portal, .scene-pins, .start header, .start h1 ~ div { display: none !important }
  .start { min-height: 100vh; padding: 130px 60px } .start h1 { font-size: 100px; margin-top: 0; max-width: 460px }
  .start h1 + p { font-size: 34px; line-height: 1.3; max-width: 460px; margin-top: 40px }
  .start .start-shade { background: linear-gradient(100deg, rgb(58 28 84 / 0.86), rgb(58 28 84 / 0.76) 27%, transparent 50%) }` })
await page.waitForLoadState('networkidle')
await writeFile('src/app/opengraph-image.jpg', await page.screenshot({ type: 'jpeg', quality: 82 }))
await browser.close()
