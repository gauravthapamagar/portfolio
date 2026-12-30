// Photographs the real game: the start screen in src/app/_start (pictures, lamps, flags and trail in positions.json), The Climb's card, and the share picture.
// Run the site with NEXT_PUBLIC_TEST=1 on port 3100 (as playwright.config.ts does), then: node scripts/stills.mjs
// Add --share for the share picture alone. It photographs the home page, so build the site again first, or the page still has the old pictures.
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { chromium } from '@playwright/test'

const sharp = createRequire(createRequire(import.meta.url).resolve('next/package.json'))('sharp')
const OUT = 'src/app/_start'
const FRAMES = 16, SECONDS = 1.8 // one round of the flags, as in globals.css
// `flags`: the parts of the picture that move, in % of it: left, top, width, height
const SHOTS = {
  wide: { size: { width: 3200, height: 1440 }, fov: 37, from: [-26, 37, 112], to: [-9, 23.5, 0], flags: { summit: [50.5, 12, 6, 12], bridge: [66.5, 72, 11, 7.5] } },
  phone: { size: { width: 1266, height: 1688 }, fov: 46, from: [-26, 38, 118], to: [-6, 29, 0], flags: { summit: [48, 26.5, 12, 9.5] } },
  card: { size: { width: 1280, height: 800 }, fov: 54, from: [-32.6, 5.6, 37.6], to: [-39.1, 4.5, 29.4] },
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const buf = (url) => Buffer.from(url.split(',')[1], 'base64')
const positions = JSON.parse(await readFile(`${OUT}/positions.json`, 'utf8'))

await Promise.all(Object.entries(process.argv.includes('--share') ? {} : SHOTS).map(async ([name, { size, fov, from, to, flags }]) => {
  const page = await browser.newPage({ viewport: size })
  page.setDefaultTimeout(180_000)
  page.on('pageerror', (e) => console.error(name, e.message))
  // The camera stands 120 m away, where no player goes. The haze starts behind the mountain, so it looks as clear as it does to a player
  if (flags) await page.addInitScript(() => {
    const send = WebGL2RenderingContext.prototype.shaderSource
    WebGL2RenderingContext.prototype.shaderSource = function (shader, text) {
      const clear = text.replace('exp(-far * (.0026 + valley))', 'exp(-max(far - 90., 0.) * .0026 - max(far - 60., 0.) * valley)')
      if (clear !== text) window.clear = true
      send.call(this, shader, clear)
    }
  })
  await page.goto('http://localhost:3100/?quality=2')
  await page.getByRole('link', { name: 'Play The Climb' }).click()
  await page.waitForFunction(() => window.__still?.useGame.getState().ready)
  if (flags && !(await page.evaluate(() => window.clear))) throw new Error('The haze in air.ts was rewritten: change the line above too')

  await page.evaluate(async ({ fov, from, to }) => {
    const { get, useGame, LEVELS, trailAt, TRAIL_LENGTH } = window.__still
    // All stops at once, real boughs on every tree, the flags open, the bridge mended with its new planks, and shadows over the whole mountain
    Object.assign(LEVELS[2], { reach: [200, 200], shadows: 8192, trees: [400, 400] })
    const { near, payment } = useGame.getState()
    useGame.setState({ quality: 1 })
    useGame.setState({ quality: 2, near: Object.fromEntries(Object.keys(near).map((k) => [k, true])), bell: 'rung', payment: { ...payment, step: 'delivered' } })
    const set = useGame.setState
    useGame.setState = (next) => { if (!next.near) set(next) }
    get().internal.subscribe({ current: () => {
      const { camera, scene } = get()
      camera.position.set(...from); camera.fov = fov; camera.far = 900; camera.lookAt(...to); camera.updateProjectionMatrix(); camera.updateMatrixWorld()
      const sun = scene.getObjectsByProperty('isDirectionalLight', true).find((l) => l.castShadow), box = sun.shadow.camera
      const away = sun.position.clone().sub(sun.target.position)
      sun.target.position.set(0, 18, 4); sun.position.copy(sun.target.position).add(away)
      Object.assign(box, { left: -62, right: 62, top: 62, bottom: -62 }); box.updateProjectionMatrix()
    } }, 0.5, { getState: get })
    let clock = 0
    const step = (seconds) => { const { setFrameloop, advance } = get(); setFrameloop('never'); clock = Math.max(clock, get().clock.elapsedTime) + seconds; advance(clock) }
    window.frame = (seconds = 1 / 20, crop) => {
      const canvas = get().gl.domElement
      step(seconds)
      if (!crop) return canvas.toDataURL('image/png')
      const c = document.createElement('canvas'); [c.width, c.height] = [crop.width, crop.height]
      c.getContext('2d').drawImage(canvas, crop.left, crop.top, crop.width, crop.height, 0, 0, crop.width, crop.height)
      return c.toDataURL('image/png')
    }
    const onPicture = (p) => { p.project(get().camera); return [(p.x + 1) * 50, (1 - p.y) * 50].map((n) => +n.toFixed(2)) }
    window.lamps = () => { // where the flames are, if nothing stands in front
      const { scene, camera, raycaster } = get(), list = []
      const lights = scene.getObjectsByProperty('isInstancedMesh', true).find((m) => m.geometry.parameters?.radius === 0.085)
      const place = lights.matrix.clone(), at = lights.position.clone(), solid = scene.getObjectsByProperty('isMesh', true).filter((m) => m.renderOrder < 1 && m !== lights && !m.isSkinnedMesh && m.geometry.type !== 'PlaneGeometry')
      for (let i = 0; i < lights.count; i++) {
        lights.getMatrixAt(i, place); at.setFromMatrixPosition(place)
        raycaster.set(camera.position, at.clone().sub(camera.position).normalize()); raycaster.far = at.distanceTo(camera.position) - 0.4
        if (raycaster.intersectObjects(solid, false).length) continue
        const [x, y] = onPicture(at)
        if (x > 0 && x < 100 && y > 0 && y < 100) list.push([x, y])
      }
      return list
    }
    window.trail = () => Array.from({ length: 60 }, (_, i) => { const p = get().camera.position.clone(); trailAt((i / 59) * TRAIL_LENGTH, p); return onPicture(p) })
    let sea
    window.only = (what) => { // 'clouds': the cloud sea and the sky alone. Then the whole picture with a white sea and with a black one: where they differ, the sea shows
      get().scene.traverse((o) => {
        if (!o.isMesh) return
        if (o.geometry.type === 'RingGeometry') sea = o
        if (what === 'clouds') { o.wasThere ??= o.visible; o.visible = o.geometry.type === 'RingGeometry' || o.renderOrder === 3 } else o.visible = o.wasThere
      })
      if (what !== 'clouds') { sea.material = sea.material.clone(); sea.material.fragmentShader = `void main() { gl_FragColor = vec4(vec3(${what === 'white' ? '1.' : '0.'}), 1000.); }` }
    }
    // Some seconds, so React, the plants, the shadows, the ropes and the new planks settle
    for (let i = 0; i < 20; i++) { step(1 / 20); await new Promise((r) => setTimeout(r, 60)) }
    for (let i = 0; i < 100; i++) step(1 / 20)
  }, { fov, from, to })

  const photo = sharp(buf(await page.evaluate(() => window.frame()))).webp({ quality: 86 })
  if (!flags) await photo.toFile('src/app/_work/climb.webp')
  else {
    await photo.toFile(`${OUT}/${name}.webp`)
    positions[name] = { ...positions[name], lamps: await page.evaluate(() => window.lamps()), trail: await page.evaluate(() => window.trail()), flags: [] }
  }
  for (const [part, box] of Object.entries(flags ?? {})) {
    const px = [size.width, size.height, size.width, size.height].map((full, i) => Math.round((box[i] / 100) * full))
    const crop = { left: px[0], top: px[1], width: px[2], height: px[3] }, film = []
    for (let k = 0; k < FRAMES * 2; k++) film.push(await sharp(buf(await page.evaluate(([t, c]) => { window.frame(t / 2, c); return window.frame(t / 2, c) }, [SECONDS / FRAMES, crop]))).removeAlpha().raw().toBuffer())
    // The wind never repeats itself, so the second round fades into the first and the end meets the start
    const loop = Buffer.concat(Array.from({ length: FRAMES }, (_, k) => film[k].map((v, i) => Math.round((v * k + film[k + FRAMES][i] * (FRAMES - k)) / FRAMES))))
    await sharp(loop, { raw: { width: crop.width, height: crop.height * FRAMES, channels: 3 } }).webp({ quality: 78 }).toFile(`${OUT}/flags-${name}-${part}.webp`)
    positions[name].flags.push(px.map((v, i) => +((v / [size.width, size.height][i % 2]) * 100).toFixed(3)))
  }
  if (name === 'wide') {
    const look = async (what) => { await page.evaluate((w) => window.only(w), what); await page.evaluate(() => { window.frame() }); return sharp(buf(await page.evaluate(() => window.frame(0.001)))).resize(1600) }
    await (await look('clouds')).webp({ quality: 70 }).toFile(`${OUT}/clouds.webp`)
    const { data: white, info } = await (await look('white')).greyscale().raw().toBuffer({ resolveWithObject: true })
    const black = await (await look('black')).greyscale().raw().toBuffer(), most = white.reduce((m, v, i) => Math.max(m, v - black[i]), 1)
    const alpha = Buffer.from(white.map((v, i) => Math.max(0, Math.min(255, ((v - black[i]) / most) * 340 - 60))))
    await sharp({ create: { width: info.width, height: info.height, channels: 3, background: '#fff' } }).joinChannel(alpha, { raw: { width: info.width, height: info.height, channels: 1 } }).webp({ quality: 60, alphaQuality: 70 }).toFile(`${OUT}/clouds-mask.webp`)
  }
  await page.close()
  console.log(name, 'done')
}))
await writeFile(`${OUT}/positions.json`, `${JSON.stringify(positions)}\n`)

if (process.argv.includes('--share')) { // the start screen with larger text and nothing to press
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
  await page.goto('http://localhost:3100/')
  await page.addStyleTag({ content: `nextjs-portal, .scene-pins, .start header, .start h1 ~ div { display: none !important }
    .start { min-height: 100vh; padding: 130px 60px } .start h1 { font-size: 100px; margin-top: 0; max-width: 460px }
    .start h1 + p { font-size: 34px; line-height: 1.3; max-width: 460px; margin-top: 40px }
    .start .start-shade { background: linear-gradient(100deg, rgb(22 36 58 / 0.84), rgb(22 36 58 / 0.68) 28%, transparent 52%) }` })
  await page.waitForLoadState('networkidle')
  await writeFile('src/app/opengraph-image.jpg', await page.screenshot({ type: 'jpeg', quality: 82 }))
}
await browser.close()
