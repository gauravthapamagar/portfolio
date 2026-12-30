import { test, expect, type Page } from '@playwright/test'
import { profile } from '../src/content/profile'

type Sent = { type: string; path: string; href?: string; source: string; session: string }

/** Collects what the page would send. The tracker skips automated browsers, so this one says it is not. */
async function collect(page: Page) {
  const sent: Sent[] = []
  await page.exposeFunction('__sent', (body: string) => { sent.push(JSON.parse(body)) })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false })
    navigator.sendBeacon = (_, body) => { (window as unknown as { __sent: (b: unknown) => void }).__sent(body); return true }
  })
  return sent
}

test('one visit is counted once per page and keeps its first source', async ({ page }) => {
  const sent = await collect(page)
  await page.goto('/', { referer: 'https://l.instagram.com/' })
  await expect.poll(() => sent.length).toBe(1)
  await page.getByRole('link', { name: profile.home.nav.resume, exact: true }).click()
  await expect(page).toHaveURL('/resume')
  await expect.poll(() => sent.length).toBe(3)
  await page.reload()
  await expect.poll(() => sent.length).toBe(4)
  expect(sent.map((e) => [e.type, e.path, e.href])).toEqual([['view', '/', undefined], ['click', '/', '/resume'], ['view', '/resume', undefined], ['view', '/resume', undefined]])
  expect(new Set(sent.map((e) => e.source))).toEqual(new Set(['instagram']))
  expect(new Set(sent.map((e) => e.session)).size).toBe(1)
  expect(new URL(page.url()).search).toBe('')
  expect(await page.context().cookies()).toEqual([])
})

test('an excluded browser sends nothing', async ({ page }) => {
  const sent = await collect(page)
  await page.goto('/')
  await expect.poll(() => sent.length).toBe(1)
  await page.evaluate(() => localStorage.setItem('no-analytics', '1'))
  await page.goto('/privacy')
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy' })).toBeVisible()
  await page.waitForTimeout(500)
  expect(sent).toHaveLength(1)
})

test('strangers see no numbers and cannot delete', async ({ page, request }) => {
  await page.goto('/admin/analytics')
  await expect(page.getByRole('button', { name: 'Sign in with GitHub' })).toBeVisible()
  await expect(page.getByText('Total views')).toHaveCount(0)
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
  expect((await request.delete('/api/admin/messages', { data: { id: 'x' } })).status()).toBe(401)
})

test('the say hi box sends, and stays hidden once dismissed', async ({ page }) => {
  let body = ''
  await page.route('/api/hi', (route) => { body = route.request().postData()!; return route.fulfill({ status: 204 }) })
  await page.goto('/resume')
  await page.getByLabel(profile.hi.name).fill('@someone')
  await page.getByRole('button', { name: profile.hi.send }).click()
  await expect(page.getByText(profile.hi.sent)).toBeVisible()
  expect(JSON.parse(body)).toEqual({ name: '@someone', message: '', website: '' })
  await page.getByRole('button', { name: profile.hi.dismiss }).click()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: profile.hi.title })).toHaveCount(0)
})
