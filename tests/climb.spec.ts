import { test, expect, type Page } from '@playwright/test'
import { profile } from '../src/content/profile'
import type { Payment } from '../src/game/stops/bridge/payment'

type Trek = { heard: Record<string, number>; audio?: string; bell: string; frames: number; quality: number; geometries: number; near: Record<string, boolean>; across: number; distance: number; x: number; z: number; speed: number; grounded: boolean; progress: number; checkpoint: number; returns: number; seen: boolean; triangles: number; calls: number; payment: Payment; atBridge: boolean }
type TrekWindow = Window & { __trek?: Trek; __log?: Trek[] }
const { game, start, stops } = profile

let errors: string[]
test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
})

const read = (page: Page) => page.evaluate(() => (window as TrekWindow).__trek!)
const begin = async (page: Page, checkpoint?: number, query = '') => {
  if (checkpoint) await page.addInitScript((n) => localStorage.setItem('the-climb:checkpoint', n), String(checkpoint))
  await page.goto(`/${query}`)
  await page.getByRole('link', { name: start.play }).press('Enter')
  await page.waitForFunction(() => (window as TrekWindow).__trek?.grounded)
  await expect(page.getByText(game.loading)).toHaveCount(0)
}

const step = (page: Page, now: Payment['step']) => page.waitForFunction((s) => (window as TrekWindow).__trek!.payment.step === s, now, { timeout: 60_000 })
/** Runs onto the bridge until the planks drop, and lands back at the checkpoint. */
const crash = async (page: Page) => {
  await page.keyboard.down('ShiftLeft')
  await page.keyboard.down('KeyW')
  await step(page, 'crashed')
  await page.waitForFunction(() => { const t = (window as TrekWindow).__trek!; return t.returns === 1 && t.grounded && t.atBridge })
  await page.keyboard.up('KeyW')
  await page.keyboard.up('ShiftLeft')
}

test('held keys run from the start to the summit, in view and inside the laptop limits', async ({ page }) => {
  test.setTimeout(240_000) // about 40 s with a GPU, slower without
  await begin(page, 0, '?quality=2') // the heaviest level
  await page.evaluate(() => {
    const w = window as TrekWindow
    w.__log = []
    setInterval(() => w.__log!.push(w.__trek!), 100)
  })
  await crash(page)
  await page.keyboard.press('KeyE')
  await page.keyboard.down('ShiftLeft')
  await page.keyboard.down('KeyW')
  let last = 0
  for (;;) {
    const from = last
    await page.waitForFunction((s) => (window as TrekWindow).__trek!.progress > s + 2, from, { timeout: 10_000 }) // fails here if stuck
    last = (await read(page)).progress
    if ((await read(page)).checkpoint === stops.length - 1) break
  }
  await page.keyboard.up('KeyW')
  await page.keyboard.up('ShiftLeft')
  const log = await page.evaluate(() => (window as TrekWindow).__log!)
  expect(log.at(-1)!.returns, 'fell only with the planks').toBe(1)
  expect(log.at(-1)!.payment.step).toBe('delivered')
  expect([...new Set(log.map((t) => t.checkpoint))], 'every checkpoint, in order').toEqual(stops.map((_, i) => i))
  // A bridge post passes in front as the camera swings out, and the gorge hides the fall
  expect(log.filter((t) => !t.seen && !t.atBridge && t.payment.step !== 'crashed').map((t) => t.progress), 'places where rock hid the trekker').toEqual([])
  expect(log.filter((t) => !t.seen && t.atBridge && t.payment.step !== 'crashed').length, 'tenths of a second behind a post').toBeLessThan(15)
  expect(Math.max(...log.map((t) => t.triangles))).toBeLessThan(300_000)
  expect(Math.max(...log.map((t) => t.calls))).toBeLessThan(150)
  await expect(page.getByRole('button', { name: game.ring })).toBeVisible()
  expect(errors).toEqual([])
})

const panel = (page: Page, stop: number) => page.getByRole('dialog', { name: profile.panels[stop].title })
/** Everything the panel of a stop must show, and that the picture of the work was not loaded before it opened. */
const shows = async (page: Page, stop: number, pictures: string[]) => {
  const { meta, text, points, link, alt } = profile.panels[stop], box = panel(page, stop)
  expect(pictures, 'no picture of the work before E').toEqual([])
  await page.keyboard.press('KeyE')
  await expect(box).toBeVisible({ timeout: 15_000 })
  for (const line of [meta ?? text, text, ...points]) await expect(box).toContainText(line)
  if (link) await expect(box.getByRole('link', { name: link.label })).toHaveAttribute('href', link.href)
  else await expect(box.getByRole('link')).toHaveCount(0)
  if (alt) await expect.poll(() => box.getByAltText(alt).evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
  else await expect(box.getByRole('img')).toHaveCount(0)
  const close = box.getByRole('button', { name: game.resume })
  await expect(close).toBeFocused()
  await expect(close).toBeInViewport({ ratio: 1 })
}
const watchPictures = (page: Page) => { const list: string[] = []; page.on('request', (r) => { if (/candeo|caregene/.test(r.url())) list.push(r.url()) }); return list }
/** Starts the game at a stop without the home page, which shows the same pictures. */
const beginAt = async (page: Page, stop: number) => {
  await page.route(/candeo|caregene/, (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="10"/>' }))
  await begin(page, stop)
  await page.keyboard.press('KeyW', { delay: 60 })
}
for (const stop of [0, 1, 2, 3, 4]) test(`stop ${stop + 1}: E does its thing, then a panel shows the work, with keys alone and on a sideways phone`, async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 }) // a phone on its side has the least room
  await beginAt(page, stop)
  await expect(page.getByRole('button', { name: game.prompts[stop] })).toBeVisible()
  await shows(page, stop, watchPictures(page))
  await page.keyboard.press('Escape')
  await expect(panel(page, stop)).toBeHidden()
  await expect(page.getByText(game.count(1))).toBeVisible()
  await begin(page) // loads the page again
  await expect(page.getByText(game.count(1)), 'still seen after a reload').toBeVisible({ timeout: 20_000 })
  expect(errors).toEqual([])
})
test('with reduced motion every panel opens at once', async ({ page }) => {
  test.setTimeout(90_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await begin(page)
  for (const stop of [0, 1, 2, 3, 4]) {
    await page.keyboard.press('KeyM')
    await page.getByRole('dialog', { name: game.mapTitle }).getByRole('button', { name: stops[stop].name }).press('Enter')
    await expect(page.getByRole('button', { name: game.prompts[stop] })).toBeVisible()
    await page.keyboard.press('KeyE')
    await expect(panel(page, stop)).toBeVisible({ timeout: 700 })
    await page.keyboard.press('Enter') // the button that closes it has the focus
    await expect(panel(page, stop)).toBeHidden()
  }
  expect(errors).toEqual([])
})
test('walking away from a falling tent opens no panel', async ({ page }) => {
  await begin(page, 3)
  await page.keyboard.press('KeyW', { delay: 60 })
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('button', { name: game.skip })).toBeVisible()
  await page.keyboard.down('ShiftLeft')
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(5000)
  await page.keyboard.up('KeyW')
  await page.keyboard.up('ShiftLeft')
  await expect(panel(page, 3)).toBeHidden()
  expect(errors).toEqual([])
})

test('the bridge breaks once, and ten retries with real keys move the money once', async ({ page }) => {
  test.setTimeout(120_000)
  const { bridge } = game
  await begin(page, 2)
  await expect(page.getByText(bridge.goals.waiting)).toBeVisible()
  await crash(page)
  const trace = page.getByRole('region', { name: bridge.trace })
  await expect(trace).toContainText(game.simulation)
  await expect(trace).toContainText(bridge.status)
  await expect(trace).toContainText(bridge.noReply)
  await expect(page.getByText(bridge.goals.crashed)).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(page.getByText(bridge.paid)).toBeVisible()
  // The bridge is whole again, so the panel not read yet comes before another retry
  await page.keyboard.press('KeyE')
  await panel(page, 2).getByRole('button', { name: game.resume }).click()
  for (let i = 1; i < 9; i++) await page.keyboard.press(i % 2 ? 'Enter' : 'KeyE')
  await page.getByRole('button', { name: bridge.again }).click()
  await expect(trace).toContainText(`attempt 11${bridge.sameKey}`)
  await expect(trace).toContainText(bridge.entries(1))
  expect((await read(page)).payment.ledger).toEqual([{ key: 'trek-0042', amount: 1500 }])
  await page.keyboard.down('KeyW')
  await step(page, 'delivered')
  await page.keyboard.up('KeyW')
  await expect(page.getByText(bridge.goals.delivered)).toBeVisible()
  expect((await read(page)).returns).toBe(1)
  expect(errors).toEqual([])
})

test('the bell starts a sweep, then shows every link', async ({ page }) => {
  await begin(page, 5)
  await page.keyboard.press('ArrowUp')
  await page.waitForFunction(() => (window as TrekWindow).__trek!.speed < 0.1)
  const from = await read(page)
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('button', { name: game.skip })).toBeVisible()
  await page.waitForFunction(() => (window as TrekWindow).__trek!.bell === 'rung', null, { timeout: 40_000 })
  const card = page.getByRole('region', { name: game.summit }), { contact } = profile
  for (const [name, href] of [[start.resume, '/resume'], [contact.hireMe.label, contact.hireMe.href], [contact.startProject.label, contact.startProject.href], [game.links.github, contact.github], [game.links.linkedin, contact.linkedin], [game.links.email, `mailto:${contact.email}`]])
    await expect(card.getByRole('link', { name })).toHaveAttribute('href', href)
  expect((await read(page)).progress, 'stands still through the sweep').toBeCloseTo(from.progress, 0)

  await page.keyboard.press('KeyE') // again, and skipped at once with a key
  await expect(card).toBeHidden()
  await page.keyboard.press('Space')
  await expect(card).toBeVisible()
  await page.keyboard.press('KeyS', { delay: 300 }) // walking on puts the card away
  await expect(card).toBeHidden()
  await expect(page.getByRole('button', { name: game.ring })).toBeVisible()
  expect(errors).toEqual([])
})

test('with reduced motion the bell shows the links without a sweep', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await begin(page, 5)
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('region', { name: game.summit })).toBeVisible({ timeout: 2000 })
  await expect(page.getByRole('button', { name: game.skip })).toHaveCount(0)
  expect(errors).toEqual([])
})

test('the trail map reaches every stop with keys alone', async ({ page }) => {
  await begin(page)
  const map = page.getByRole('dialog', { name: game.mapTitle })
  for (const i of [5, 2, 4, 1, 3, 0]) {
    await page.keyboard.press('KeyM')
    await expect(map).toBeVisible()
    await map.getByRole('button', { name: stops[i].name }).press('Enter')
    await expect(map).toBeHidden()
    await page.waitForFunction((n) => { const t = (window as TrekWindow).__trek!; return t.checkpoint === n && t.grounded }, i)
  }
  await page.keyboard.press('KeyM')
  await page.keyboard.press('KeyM') // closes it again
  await expect(map).toBeHidden()
  await page.keyboard.press('KeyM')
  await page.keyboard.press('Escape')
  await expect(map).toBeHidden()
  await expect(page.getByRole('dialog', { name: game.paused })).toBeHidden()
  expect(errors).toEqual([])
})

const soundButton = (page: Page) => page.getByRole('button', { name: game.sound })
test('sound loads only once it is on, follows the climb, and stops when turned off', async ({ page }) => {
  test.setTimeout(120_000)
  const files: string[] = []
  page.on('request', (r) => { if (r.url().includes('/sound/')) files.push(r.url().split('/').pop()!) })
  await begin(page, 2)
  await page.keyboard.press('KeyW', { delay: 500 })
  await expect(soundButton(page)).toHaveAttribute('aria-pressed', 'false')
  expect([files, (await read(page)).heard, (await read(page)).audio]).toEqual([[], {}, undefined])

  await soundButton(page).click()
  await expect(soundButton(page)).toHaveAttribute('aria-pressed', 'true')
  await page.waitForFunction(() => (window as TrekWindow).__trek!.audio === 'running')
  await page.keyboard.press('Space', { delay: 300 }) // jumps, and does not press the button again
  await page.waitForFunction(() => (window as TrekWindow).__trek!.heard.land > 0)
  await crash(page)
  await page.keyboard.press('KeyE')
  await page.waitForFunction(() => (window as TrekWindow).__trek!.heard.reply === 1)
  const { heard } = await read(page)
  expect(heard).toMatchObject({ jump: 1, pickup: 1, crash: 1, reply: 1 })
  expect(Object.keys(heard).filter((k) => k.startsWith('wood')).length, 'boots on planks').toBeGreaterThan(1)
  expect(files.sort()).toEqual(['effects.mp3', 'music.mp3'])

  await soundButton(page).press('Enter')
  await page.waitForFunction(() => (window as TrekWindow).__trek!.audio === 'suspended')
  await page.keyboard.press('KeyW', { delay: 800 })
  expect((await read(page)).heard, 'silent').toEqual(heard)
  expect(errors).toEqual([])
})

test('sound can be turned on and off in the pause menu and while the bell rings, and volumes are saved', async ({ page }) => {
  await begin(page, 5)
  await page.keyboard.press('Escape')
  const menu = page.getByRole('dialog', { name: game.paused })
  await menu.getByRole('button', { name: game.sound }).press('Enter')
  await menu.getByRole('slider', { name: game.music }).press('Home')
  await menu.getByRole('slider', { name: game.effects }).press('End')
  expect(await page.evaluate(() => localStorage.getItem('the-climb:volumes'))).toBe('{"music":0,"effects":1}')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => (window as TrekWindow).__trek!.audio === 'running') // downloaded and unpacked
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('KeyE')
  await page.waitForFunction(() => (window as TrekWindow).__trek!.heard.bell === 1)
  expect((await read(page)).heard.unfurl).toBe(1)
  await soundButton(page).press('Enter') // does not skip the sweep
  await expect(soundButton(page)).toHaveAttribute('aria-pressed', 'false')
  expect((await read(page)).bell).toBe('ringing')
  expect(errors).toEqual([])
})

test('sound that fails to load says so and turns itself off', async ({ page }) => {
  await page.route('**/sound/*', (route) => route.abort())
  await begin(page)
  await soundButton(page).click()
  await expect(page.getByText(game.noSound)).toBeVisible()
  await expect(soundButton(page)).toHaveAttribute('aria-pressed', 'false')
})

test('leaving the trail falls, then returns to the saved checkpoint', async ({ page }) => {
  await begin(page, 2)
  const from = await read(page)
  expect(from.checkpoint).toBe(2)
  await page.keyboard.down('ShiftLeft')
  await page.keyboard.down('KeyD') // off the outer edge
  await expect(page.getByText(game.fell)).toBeVisible({ timeout: 30_000 })
  await page.keyboard.up('KeyD')
  await page.keyboard.up('ShiftLeft')
  await page.waitForFunction(() => { const t = (window as TrekWindow).__trek!; return t.grounded && t.speed < 0.1 })
  const now = await read(page)
  expect(Math.hypot(now.x - from.x, now.z - from.z)).toBeLessThan(1)
  expect(errors).toEqual([])
})

test('jump, checkpoint key, pause menu and saved progress', async ({ page }) => {
  test.setTimeout(120_000) // loads the game twice, slow without a GPU
  await begin(page)
  await expect(page.getByText('Hold to run').first()).toBeVisible() // controls shown at the start
  await page.keyboard.down('Space')
  await page.waitForFunction(() => !(window as TrekWindow).__trek!.grounded)
  await page.keyboard.up('Space')

  await page.keyboard.down('ArrowUp')
  await page.waitForFunction(() => (window as TrekWindow).__trek!.checkpoint === 1)
  await page.keyboard.press('Escape') // while still holding a walking key
  const menu = page.getByRole('dialog', { name: game.paused })
  await expect(menu.getByText('Hold to run')).toBeVisible()
  const { progress } = await read(page)
  await page.waitForTimeout(700)
  expect((await read(page)).progress, 'paused').toBe(progress)
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await page.waitForFunction(() => (window as TrekWindow).__trek!.speed < 0.1) // the held key was cleared
  await page.keyboard.up('ArrowUp')

  await page.keyboard.down('KeyW')
  await page.waitForFunction((s) => (window as TrekWindow).__trek!.progress > s + 5, progress)
  await page.keyboard.press('KeyR')
  await page.waitForFunction((s) => (window as TrekWindow).__trek!.progress < s + 3, progress) // the checkpoint is 2 m past where it was saved
  await page.keyboard.up('KeyW')

  await page.goBack() // the browser's Back button leaves the game
  await expect(page.getByRole('heading', { level: 1, name: profile.name })).toBeVisible()
  await page.reload()
  await page.getByRole('link', { name: start.play }).click()
  await page.waitForFunction(() => (window as TrekWindow).__trek?.grounded)
  expect((await read(page)).checkpoint).toBe(1)
  expect(errors).toEqual([])
})

test.describe('on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 200, height: 420 } })
  test('a tap walks there and stops', async ({ page }) => {
    await begin(page)
    await expect(page.getByText(game.sign.join(' '))).toBeAttached() // the trail sign, as real text
    const { progress } = await read(page)
    await page.touchscreen.tap(150, 330) // on the trail, seen from the opening view
    await page.waitForFunction((s) => (window as TrekWindow).__trek!.progress > s + 2, progress)
    await page.waitForFunction(() => (window as TrekWindow).__trek!.speed < 0.1)
    expect((await read(page)).returns).toBe(0)
    await expect(page.getByRole('button', { name: game.jump })).toBeVisible()
    expect(errors).toEqual([])
  })
  test('the joystick walks, runs, and stops when let go', async ({ page }) => {
    await begin(page)
    const box = (await page.locator('[data-joystick]').boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2
    const { progress } = await read(page)
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 24)
    await page.waitForFunction((s) => (window as TrekWindow).__trek!.progress > s + 2, progress)
    expect((await read(page)).speed, 'half way walks').toBeLessThan(2.6)
    await page.mouse.move(x, y - 90)
    await page.waitForFunction(() => (window as TrekWindow).__trek!.speed > 4)
    await page.mouse.up()
    await page.waitForFunction(() => (window as TrekWindow).__trek!.speed < 0.1)
    expect((await read(page)).returns).toBe(0)
    expect(errors).toEqual([])
  })
  test('taps alone reach the summit, and no tap leads off the trail', async ({ page }) => {
    test.setTimeout(150_000)
    await begin(page, 4)
    expect((await read(page)).quality, 'a phone starts on medium').toBe(1)
    await page.evaluate(() => { const w = window as TrekWindow; w.__log = []; setInterval(() => w.__log!.push(w.__trek!), 100) })
    // Up the trail (above the prompt on so small a screen), the rock on one side, the drop on the other, then the sky
    const places = [[100, 170], [185, 240], [100, 170], [15, 240], [100, 170], [100, 20]]
    for (let i = 0; (await read(page)).checkpoint < 5; i++) {
      const [x, y] = places[i % places.length]
      await page.touchscreen.tap(x, y)
      await page.touchscreen.tap(x, y) // runs
      await page.waitForTimeout(900)
      expect((await read(page)).distance, `after a tap at ${x}, ${y}`).toBeLessThan(3)
    }
    const log = await page.evaluate(() => (window as TrekWindow).__log!)
    expect(Math.max(...log.map((t) => t.triangles)), 'the phone limits').toBeLessThan(120_000)
    expect(Math.max(...log.map((t) => t.calls))).toBeLessThan(80)
    expect(Math.max(...log.map((t) => Math.abs(t.across))), 'from 0 in the middle of the screen to 1 at its edge').toBeLessThan(0.8)
    expect((await read(page)).returns).toBe(0)
    expect(errors).toEqual([])
  })
})

test('a hidden tab draws nothing, and the climb goes on from the same place', async ({ page }) => {
  await begin(page)
  await page.keyboard.press('KeyW', { delay: 600 })
  await page.waitForFunction(() => (window as TrekWindow).__trek!.speed < 0.1)
  const hide = (hidden: boolean) => page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { value, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
  await hide(true)
  await page.waitForTimeout(300)
  const from = await read(page)
  await page.waitForTimeout(1000)
  expect((await read(page)).frames).toBe(from.frames)
  await hide(false)
  await page.waitForFunction((n) => (window as TrekWindow).__trek!.frames > n + 5, from.frames)
  expect((await read(page)).progress).toBeCloseTo(from.progress, 1)
  expect(errors).toEqual([])
})

test('a frame rate held down by something else does not cost picture quality', async ({ page }) => {
  await page.addInitScript(() => { window.requestAnimationFrame = (draw) => window.setTimeout(() => draw(performance.now()), 125) }) // 8 a second, whatever is drawn
  await begin(page)
  await page.waitForFunction(() => (window as TrekWindow).__trek!.quality === 1)
  await page.waitForFunction(() => (window as TrekWindow).__trek!.quality === 2)
  expect(errors).toEqual([])
})

test('stops are built when near and thrown away when far', async ({ page }) => {
  test.setTimeout(90_000)
  await begin(page, 0, '?quality=0')
  const visit = async (i: number) => {
    await page.keyboard.press('KeyM')
    await page.getByRole('dialog', { name: game.mapTitle }).getByRole('button', { name: stops[i].name }).press('Enter')
    await page.waitForFunction((n) => { const t = (window as TrekWindow).__trek!; return t.checkpoint === n && t.grounded }, i)
    await page.waitForTimeout(500)
    return read(page)
  }
  expect((await visit(0)).near).toMatchObject({ village: true, bridge: true, stupa: false, summit: false })
  // The ground is sent to the graphics card the first time it is seen, so compare the second round with the first
  const round = async () => { let last = 0; for (const i of [1, 2, 3, 4, 0, 5]) last = (await visit(i)).geometries; return last }
  const first = await round()
  expect((await read(page)).near).toMatchObject({ village: false, bridge: false, summit: true })
  expect(await round(), 'nothing is left behind').toBe(first)
  expect(errors).toEqual([])
})

test('the loading screen draws the trail and keeps the resume in reach', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  let load = () => {}
  const held = new Promise<void>((done) => { load = done })
  await page.route('**/*.js*', async (route) => { await held; await route.continue().catch(() => {}) })
  await page.getByRole('link', { name: start.play }).click()
  await expect(page.getByRole('status').filter({ hasText: game.loading })).toBeVisible()
  const lit = () => page.evaluate(() => [...document.querySelectorAll('.scene-wide .scene-trail')].map((bar) => +(getComputedStyle(bar).opacity > '0.5')))
  await expect.poll(async () => (await lit()).at(-1)).toBe(1) // reaches the summit
  await expect(page.getByRole('link', { name: start.resume })).toHaveAttribute('href', '/resume')
  load()
  await page.waitForFunction(() => (window as TrekWindow).__trek?.grounded)
  await expect(page.locator('.scene-trail')).toHaveCount(0) // gone, not only see-through
  expect(errors).toEqual([])
})

test('the debug panel shows only with ?debug', async ({ page }) => {
  await begin(page, 0, '?debug')
  await expect(page.getByText(/\d+ draw calls/)).toBeVisible()
  await begin(page)
  await expect(page.getByText(/\d+ draw calls/)).toHaveCount(0)
})

test('no WebGL goes to the resume page', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null })
  await page.goto('/')
  await page.getByRole('link', { name: start.play }).click()
  await expect(page).toHaveURL('/resume')
})

test('a game that fails to load goes to the resume page', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.route('**/*.js*', (route) => route.abort())
  await page.getByRole('link', { name: start.play }).click()
  await page.waitForURL('/resume')
})

test('graphics that crash and stay lost go to the resume page', async ({ page }) => {
  await begin(page)
  await page.evaluate(() => document.querySelector('canvas')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  await expect(page).toHaveURL('/resume', { timeout: 15_000 })
})
