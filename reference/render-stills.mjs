// Renders the start screen's pictures from concept-scene.js. Run: node reference/render-stills.mjs
// Writes src/app/_start/*.webp and positions.json. Goes away with reference/ in phase 8.
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { chromium } from '@playwright/test'

const sharp = createRequire(createRequire(import.meta.url).resolve('next/package.json'))('sharp')
const OUT = 'src/app/_start'
const FRAMES = 16
// Wider than the reference pictures, so any window shape can be filled
const SHOTS = { overview: { width: 3200, height: 1440 }, phone: { width: 1266, height: 1688 } }

const swap = (s, a, b) => { if (!s.includes(a)) throw new Error(`concept-scene.js changed: ${a}`); return s.replace(a, b) }
let scene = await readFile('reference/concept-scene.js', 'utf8')
scene = swap(scene, 'THREE.PCFSoftShadowMap', 'THREE.PCFShadowMap') // removed from three
scene = swap(scene, 'const FC =', 'const FLAGS = []; const FC =')
scene = swap(scene, 'add(g, mat(FC[i % 5]', 'const flag = add(g, mat(FC[i % 5]')
scene = swap(scene, '.08 * Math.sin(i)]); } }', '.08 * Math.sin(i)]); FLAGS.push({ flag, s, i }); } }')
scene = swap(scene, 'I.receiveShadow = true; scene.add(I); }', 'I.receiveShadow = true; I.name = "clouds"; scene.add(I); }')
scene += `
const at = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return [(v.x + 1) / 2, (1 - v.y) / 2].map(n => +(n * 100).toFixed(2)) }
const png = () => renderer.domElement.toDataURL('image/png')
const wave = t => FLAGS.forEach(({ flag, s, i }) => { const q = flag.geometry.attributes.position
  for (let k = 0; k < q.count; k++) q.setZ(k, Math.sin(q.getX(k) / s * 3.2 + i * 1.7 - t) * .09 * s / .5)
  q.needsUpdate = true; flag.rotation.x = .12 * Math.sin(i * 2) + .4 * Math.sin(t + i * .9) })
window.frame = (t, b) => { wave(t); renderer.shadowMap.autoUpdate = !b; comp.render(); if (!b) return png() // copying out only the flags is far quicker than the whole picture
  const c = document.createElement('canvas'); c.width = b.width; c.height = b.height
  c.getContext('2d').drawImage(renderer.domElement, b.left, b.top, b.width, b.height, 0, 0, b.width, b.height); return c.toDataURL('image/png') }
window.layer = name => { // 'clouds': the cloud sea alone on alpha. 'mask': white where clouds may show
  const clouds = scene.getObjectByName('clouds'), old = []
  scene.fog = name === 'mask' ? null : scene.fog
  const sees = o => name === 'clouds' ? o === clouds : o !== sky
  scene.traverse(o => { if (!o.isMesh) return; old.push([o, o.material])
    if (!sees(o)) { o.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }) }
    else if (name === 'mask') o.material = new THREE.MeshBasicMaterial({ color: o === clouds ? 0xffffff : 0x000000, side: 2 }) })
  renderer.setClearColor(name === 'mask' ? 0xffffff : 0x000000, name === 'mask' ? 1 : 0); renderer.setRenderTarget(null); renderer.toneMappingExposure = .9
  if (name === 'mask') renderer.toneMapping = THREE.NoToneMapping
  renderer.clear(); renderer.render(scene, cam); const out = png(); renderer.toneMapping = THREE.ACESFilmicToneMapping; old.forEach(([o, m]) => { o.material = m }); return out }
const ray = new THREE.Raycaster()
const seen = (x, y, z) => { const p = new THREE.Vector3(x, y, z), d = p.distanceTo(cam.position); ray.set(cam.position, p.sub(cam.position).normalize()); ray.far = d - .4; return !ray.intersectObjects(scene.children, true).length }
window.positions = () => { const lamps = []; scene.updateMatrixWorld(true)
  scene.traverse(o => { if (o.geometry?.type === 'OctahedronGeometry' && o.geometry.parameters.radius < .3) { const { x, y, z } = o.position, p = at(x, y, z); if (p.every(n => n > 0 && n < 100) && seen(x, y, z)) lamps.push(p) } })
  const ends = i => { const xs = [], ys = []; FLAGS.filter(i).forEach(({ flag }) => { const p = at(...flag.position); xs.push(p[0]); ys.push(p[1]) }); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
  return { lamps, smoke: at(SHOT === 'phone' ? -21.4 : -25.8, height(-23.5, 28.6) + 5.8, 27.6) /* the side with dark pines behind it */, summit: ends(f => f.s === .72), bridge: ends(f => f.s === .46),
    stops: [[-38.6, 10.6, 28.6], [-23.5, 8.2, 28.6], [18, 0, 29], [0, 3.6, 17.2], [-22.5, 5, 12.6], [0, 0, -15]].map(([x, dy, z], i) => at(x, i === 2 ? 11.5 : i === 5 ? 54.9 : height(x, z) + dy, z)) } }
`
const html = `<!doctype html><style>body{margin:0;overflow:hidden}.pin{display:none}</style><body><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/examples/jsm/":"/node_modules/three/examples/jsm/"}}</script><script type="module" src="/scene.js"></script>`
const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  if (path === '/') return res.setHeader('content-type', 'text/html').end(html)
  res.setHeader('content-type', 'text/javascript')
  if (path === '/scene.js') return res.end(scene)
  if (!/^\/node_modules\/three\/[\w/.-]+\.js$/.test(path) || path.includes('..')) return res.writeHead(404).end()
  res.end(await readFile(`.${path}`))
}).listen(0, '127.0.0.1')
await new Promise((r) => server.once('listening', r))

const buf = (url) => Buffer.from(url.split(',')[1], 'base64')
await mkdir(OUT, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] })
const positions = {}
await Promise.all(Object.entries(SHOTS).map(async ([shot, size]) => {
  const page = await browser.newPage({ viewport: size })
  page.on('pageerror', (e) => console.error(shot, e.message))
  page.setDefaultTimeout(300_000)
  await page.goto(`http://127.0.0.1:${server.address().port}/?shot=${shot}`)
  await page.waitForFunction(() => window.DONE, null, { timeout: 300_000 })
  const p = await page.evaluate(() => window.positions())
  const name = shot === 'phone' ? 'phone' : 'wide'
  await sharp(buf(await page.evaluate(() => window.frame(0)))).webp({ quality: 88 }).toFile(`${OUT}/${name}.webp`)

  p.flags = []
  for (const part of shot === 'phone' ? ['summit'] : ['summit', 'bridge']) {
    const [x0, y0, x1, y1] = p[part]
    const pad = [(1.2 * 1440 * 2) / size.width, 2] // room for the wave, in %
    const px = (v, full) => Math.round((v / 100) * full)
    const box = { left: px(x0 - pad[0], size.width), top: px(y0 - pad[1], size.height), width: px(x1 - x0 + 2 * pad[0], size.width), height: px(y1 - y0 + 2 * pad[1], size.height) }
    const frames = []
    for (let k = 0; k < FRAMES; k++) {
      const input = buf(await page.evaluate(([t, b]) => window.frame(t, b), [(k / FRAMES) * Math.PI * 2, box]))
      frames.push({ input, left: 0, top: k * box.height })
    }
    await sharp({ create: { width: box.width, height: box.height * FRAMES, channels: 3, background: '#000' } }).composite(frames).webp({ quality: 78 }).toFile(`${OUT}/flags-${name}-${part}.webp`)
    const pct = (v, full) => +((v / full) * 100).toFixed(3)
    p.flags.push([pct(box.left, size.width), pct(box.top, size.height), pct(box.width, size.width), pct(box.height, size.height)])
  }
  delete p.summit
  delete p.bridge
  if (name === 'wide') {
    await sharp(buf(await page.evaluate(() => window.layer('clouds')))).resize(1600).webp({ quality: 70, alphaQuality: 80 }).toFile(`${OUT}/clouds.webp`)
    const { data, info } = await sharp(buf(await page.evaluate(() => window.layer('mask')))).resize(1600).greyscale().raw().toBuffer({ resolveWithObject: true })
    await sharp({ create: { width: info.width, height: info.height, channels: 3, background: '#fff' } }).joinChannel(data, { raw: { width: info.width, height: info.height, channels: 1 } }).webp({ quality: 20, alphaQuality: 90 }).toFile(`${OUT}/clouds-mask.webp`)
  }
  positions[name] = p
  await page.close()
}))
await browser.close()
server.close()
await writeFile(`${OUT}/positions.json`, JSON.stringify(positions) + '\n')
