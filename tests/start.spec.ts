import { readFileSync } from 'node:fs'
import { test, expect, type Page } from '@playwright/test'
import { profile } from '../src/content/profile'

const { start, contact, home } = profile
const SIZES = [
  { width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 1024, height: 768 },
  { width: 768, height: 1024 }, { width: 844, height: 390 }, { width: 390, height: 844 }, { width: 360, height: 560 },
]

let errors: string[]
test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
})
test.afterEach(() => expect(errors).toEqual([]))

const tabTo = async (page: Page, name: string) => {
  const link = page.getByRole('link', { name, exact: true })
  for (let i = 0; i < 5 && !(await link.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab')
  await expect(link).toBeFocused()
}

test('first screen shows the approved copy at every size, with nothing cut off', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Gaurav Thapa | Software Engineer')
  for (const size of SIZES) {
    await page.setViewportSize(size)
    for (const text of [profile.name, start.lead, start.work, start.play, home.nav.work, home.nav.resume, start.contact]) {
      const box = await page.locator('.start').getByText(text, { exact: true }).boundingBox()
      const at = `${text} at ${size.width}x${size.height}`
      expect(box, at).not.toBeNull()
      expect(box!.x, at).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width, at).toBeLessThanOrEqual(size.width)
      expect(box!.y + box!.height, at).toBeLessThanOrEqual(size.height)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `no sideways scroll at ${size.width}`).toBeLessThanOrEqual(size.width)
  }
})

test('stop labels never cover the text or each other', async ({ page }) => {
  await page.goto('/')
  for (const size of [{ width: 1280, height: 700 }, { width: 1440, height: 789 }, { width: 1440, height: 900 }, { width: 1536, height: 730 }, { width: 1920, height: 1080 }, { width: 2560, height: 1080 }]) {
    await page.setViewportSize(size)
    const hits = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('.scene-pin > span, .start nav > a, .start > h1, .start > p, .start > div > a')]
        .map((el) => { const r = document.createRange(); r.selectNodeContents(el); return { t: el.textContent, r: el.tagName === 'P' || el.tagName === 'H1' ? r.getBoundingClientRect() : el.getBoundingClientRect() } })
      if (boxes.filter((b) => b.r.width).length < 13) return ['labels are missing']
      return boxes.flatMap((a, i) => [
        ...(a.r.top < 0 || a.r.bottom > innerHeight || a.r.right > innerWidth ? [`${a.t} is cut off`] : []),
        ...boxes.slice(i + 1).filter((b) => a.r.left < b.r.right && b.r.left < a.r.right && a.r.top < b.r.bottom && b.r.top < a.r.bottom).map((b) => `${a.t} / ${b.t}`),
      ])
    })
    expect(hits, `${size.width}x${size.height}`).toEqual([])
  }
})

test('the keyboard alone reaches the resume, contact and the way back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await tabTo(page, home.nav.resume)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/resume')
  await expect(page.getByRole('heading', { level: 1, name: profile.name })).toBeVisible()
  await tabTo(page, profile.resumePage.back)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/')
  await tabTo(page, start.contact)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/#contact')
  await expect(page.getByRole('heading', { name: 'Contact' })).toBeInViewport()
})

test('the home page shows each piece of work with its picture and link', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: start.work }).click()
  await expect(page.getByRole('heading', { name: home.work })).toBeInViewport()
  for (const { title, alt, link } of profile.featured) {
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    const picture = page.getByAltText(alt)
    await picture.scrollIntoViewIfNeeded()
    await expect.poll(() => picture.evaluate((el: HTMLImageElement) => el.naturalWidth), title).toBeGreaterThan(0)
    if (link) await expect(page.getByRole('link', { name: link.label })).toHaveAttribute('href', link.href)
  }
  await expect(page.getByText(/^Concept, in development/)).toBeVisible()
})

test.describe('with JavaScript off', () => {
  test.use({ javaScriptEnabled: false })
  test('the home page still shows the work and both contact paths', async ({ page }) => {
    await page.goto('/')
    for (const { title } of profile.featured) await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    for (const path of [contact.hireMe, contact.startProject]) await expect(page.locator('#contact').getByRole('link', { name: path.label })).toHaveAttribute('href', path.href)
  })
  test('start leads to the full resume and both contact paths', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: start.play }).click()
    await expect(page).toHaveURL('/resume')
    for (const { title } of [...profile.work, ...profile.codeProjects]) await expect(page.getByRole('heading', { name: title })).toBeVisible()
    for (const { company } of profile.experience) await expect(page.getByRole('heading', { name: company })).toBeVisible()
    for (const { group } of profile.skills) await expect(page.getByText(group, { exact: true })).toBeVisible()
    await expect(page.getByText(profile.education.school)).toBeVisible()
    for (const path of [contact.hireMe, contact.startProject]) {
      const link = page.locator('#contact').getByRole('link', { name: path.label })
      await expect(link).toHaveAttribute('href', path.href)
      await expect(link).toBeVisible()
    }
    await expect(page.getByRole('link', { name: 'Download' })).toHaveAttribute('href', profile.resumePdf!)
    const pdf = await page.request.get(profile.resumePdf!)
    expect(pdf.headers()['content-type']).toBe('application/pdf')
    expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-')
  })
})

test('reduced motion stops the scene and offers the work first', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  const top = async (name: string) => (await page.getByRole('link', { name }).boundingBox())!.y
  expect(await top(start.work)).toBeLessThan(await top(start.play))
})

test('every page has its own title, description and share picture', async ({ page, request }) => {
  const seen = new Set<string>()
  for (const [path, title] of [['/', profile.pageTitle], ['/resume', profile.resumePage.title], ['/credits', profile.creditsPage.title]]) {
    await page.goto(path)
    await expect(page).toHaveTitle(title)
    const meta = (name: string) => page.locator(`meta[name="${name}"], meta[property="${name}"]`).first().getAttribute('content')
    const description = (await meta('description'))!
    seen.add(description)
    expect(await meta('og:title')).toBe(title)
    expect(await meta('og:description')).toBe(description)
    expect(await meta('twitter:card')).toBe('summary_large_image')
    expect(await meta('og:image:alt')).toBeTruthy()
    const picture = await request.get(new URL((await meta('og:image'))!).pathname)
    expect(picture.headers()['content-type']).toBe('image/jpeg')
    expect((await picture.body()).length, 'WhatsApp skips large pictures').toBeLessThan(300_000)
  }
  expect(seen.size).toBe(3)
})

test('the credits page names every asset in ASSETS.md, and the resume links to it', async ({ page }) => {
  await page.goto('/resume')
  await page.getByRole('link', { name: profile.creditsPage.heading }).click()
  await expect(page).toHaveURL('/credits')
  const sources = [...readFileSync('ASSETS.md', 'utf8').matchAll(/\| (https:\S+) \| ([^|]+) \| ([^|.]+)/g)]
  expect(sources.length).toBeGreaterThan(15)
  for (const [, source, author] of sources) await expect(page.getByRole('listitem').filter({ has: page.locator(`a[href="${source}"]`) }), source).toContainText(author.trim())
  const music = page.getByRole('listitem').filter({ hasText: 'Swaraj_Sonavane' })
  await expect(music.getByRole('link', { name: 'CC BY 4.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/4.0/')
  await expect(music).toContainText('Changed')
})

test('a wrong address shows the 404 page with both ways on', async ({ page }) => {
  expect((await page.goto('/no-such-trail'))!.status()).toBe(404)
  await expect(page).toHaveTitle(profile.notFound.title)
  await expect(page.getByRole('heading', { name: profile.notFound.text })).toBeVisible()
  await expect(page.getByRole('link', { name: start.resume })).toHaveAttribute('href', '/resume')
  await page.getByRole('link', { name: profile.resumePage.back }).click()
  await expect(page).toHaveURL('/')
  errors = errors.filter((e) => !e.includes('404')) // the browser reports the page itself
})
