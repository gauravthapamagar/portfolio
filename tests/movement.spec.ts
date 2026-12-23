import { test, expect, type Page } from '@playwright/test'

type Trek = { x: number; y: number; z: number; speed: number; grounded: boolean }
type TrekWindow = Window & { __trek?: Trek; __rest?: { y: number; since: number } }

const read = (page: Page) => page.evaluate(() => (window as TrekWindow).__trek!)
// speed is horizontal only, so also wait until the height has stopped changing for 0.4 s
const standing = async (page: Page) => {
  await page.evaluate(() => { delete (window as TrekWindow).__rest })
  await page.waitForFunction(() => {
    const w = window as TrekWindow
    const t = w.__trek
    if (!t) return false
    const still = t.grounded && t.speed < 0.1 && !!w.__rest && Math.abs(t.y - w.__rest.y) < 0.01
    if (!still) w.__rest = { y: t.y, since: performance.now() }
    return still && performance.now() - w.__rest!.since > 400
  })
}

let errors: string[]
test.beforeEach(async ({ page }) => {
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto('/dev/movement')
  await standing(page)
})
test.afterEach(() => expect(errors).toEqual([]))

const KEYS = [
  ['ArrowUp', 'z', -1], ['ArrowDown', 'z', 1], ['ArrowLeft', 'x', -1], ['ArrowRight', 'x', 1],
  ['KeyW', 'z', -1], ['KeyS', 'z', 1], ['KeyA', 'x', -1], ['KeyD', 'x', 1],
] as const

for (const set of [KEYS.slice(0, 4), KEYS.slice(4)]) {
  test(`walks with ${set.map(([k]) => k).join(', ')}`, async ({ page }) => {
    for (const [key, axis, sign] of set) {
      const from = (await read(page))[axis]
      await page.keyboard.down(key)
      await page.waitForFunction(
        ([a, s, f]) => ((window as TrekWindow).__trek![a] - f) * s > 1,
        [axis, sign, from] as const,
      )
      const { speed } = await read(page)
      await page.keyboard.up(key)
      expect(speed, `${key} walks, not runs`).toBeLessThan(3)
      await standing(page) // letting go stops the trekker
    }
  })
}

test('runs while Shift is held', async ({ page }) => {
  await page.keyboard.down('ShiftLeft')
  await page.keyboard.down('KeyW')
  await page.waitForFunction(() => (window as TrekWindow).__trek!.speed > 4)
  await page.keyboard.up('ShiftLeft')
  await page.waitForFunction(() => {
    const { speed } = (window as TrekWindow).__trek!
    return speed > 1 && speed < 3 // back to a walk
  })
  await page.keyboard.up('KeyW')
})

test('jumps with Space and lands again', async ({ page }) => {
  const { y } = await read(page)
  await page.keyboard.down('Space')
  await page.waitForFunction((y0) => {
    const t = (window as TrekWindow).__trek!
    return !t.grounded && t.y > y0 + 0.5
  }, y)
  await page.keyboard.up('Space')
  await standing(page)
  expect(Math.abs((await read(page)).y - y)).toBeLessThan(0.05)
})
