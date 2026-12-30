import { beforeEach, describe, expect, it, vi } from 'vitest'
import { profile } from '../content/profile'
import { DELETE } from '../app/api/admin/messages/route'
import { POST as hi } from '../app/api/hi/route'
import { POST as track } from '../app/api/track/route'
import { authOptions, isAdmin } from './auth'
import type { Event } from './events'
import { clickOf, isBot } from './request'
import { detectSource } from './source'
import { summarize } from './stats'
import { dayOf, parseRange, startOf } from './time'

const login = vi.hoisted(() => ({ id: undefined as string | undefined }))
vi.mock('next-auth', () => ({ getServerSession: async () => (login.id ? { user: { id: login.id } } : null) }))

const HOST = 'www.example.com'
const INSTAGRAM = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36 Instagram 350.0.0.0 Android'
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36'
const IP = '203.0.113.7'
const SESSION = '7f0c5a52-6f0e-4d0b-9f5e-2a9f6c1f3b11'
const view = { type: 'view', path: '/', source: 'instagram', medium: null, session: SESSION }

// Just enough of Upstash to run the real code against
const db = { lists: new Map<string, string[]>(), hash: new Map<string, string>(), counts: new Map<string, number>(), expires: new Map<string, number>(), down: false }
const commands: Record<string, (key: string, ...args: (string | number)[]) => unknown> = {
  LLEN: (k) => db.lists.get(k)?.length ?? 0,
  RPUSH: (k, v) => db.lists.set(k, [...(db.lists.get(k) ?? []), String(v)]).size,
  EXPIREAT: (k, at) => db.expires.set(k, Number(at)).size,
  SET: (k) => { if (!db.counts.has(k)) db.counts.set(k, 0) },
  INCR: (k) => db.counts.set(k, (db.counts.get(k) ?? 0) + 1).get(k),
  HLEN: () => db.hash.size,
  HSET: (_, id, v) => db.hash.set(String(id), String(v)).size,
  HDEL: (_, id) => Number(db.hash.delete(String(id))),
}

beforeEach(() => {
  for (const part of [db.lists, db.hash, db.counts, db.expires]) part.clear()
  db.down = false
  login.id = undefined
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.test')
  vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'x')
  vi.stubEnv('ANALYTICS_SECRET', 'secret')
  vi.stubEnv('NEXTAUTH_SECRET', 'secret')
  vi.stubEnv('ADMIN_GITHUB_ID', '42')
  vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
    if (db.down) throw new Error('down')
    const run = JSON.parse(String(init.body)) as [string, string, ...string[]][]
    return Response.json(run.map(([name, ...args]) => ({ result: commands[name](...args) ?? null })))
  })
})

const request = (body: unknown, headers: Record<string, string> = {}, method = 'POST') =>
  new Request(`https://${HOST}/api`, {
    method,
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { host: HOST, origin: `https://${HOST}`, 'user-agent': INSTAGRAM, 'x-real-ip': IP, 'x-vercel-ip-country': 'NP', ...headers },
  })
const saved = () => [...db.lists.values()].flat().map((e) => JSON.parse(e) as Event)

describe('source', () => {
  const from = (referrer: string, ua = CHROME, search = '') => detectSource(search, referrer, ua, HOST).source
  it('finds Instagram from the referrer or the app alone', () => {
    expect(from('https://instagram.com/')).toBe('instagram')
    expect(from('https://l.instagram.com/?u=x')).toBe('instagram')
    expect(from('', INSTAGRAM)).toBe('instagram')
    expect(from('https://other.com/', INSTAGRAM)).toBe('instagram')
  })
  it('is not fooled by lookalike hosts', () => {
    expect(from('https://notinstagram.com/')).toBe('notinstagram.com')
    expect(from('https://instagram.com.evil.com/')).toBe('instagram.com.evil.com')
    expect(from('https://google.evil.com/')).toBe('google.evil.com')
  })
  it('knows LinkedIn, GitHub and Google', () => {
    for (const r of ['https://www.linkedin.com/feed', 'https://lnkd.in/x', 'android-app://com.linkedin.android/']) expect(from(r)).toBe('linkedin')
    expect(from('', `${CHROME} LinkedInApp`)).toBe('linkedin')
    expect(from('https://github.com/x')).toBe('github')
    for (const r of ['https://www.google.com/', 'https://www.google.com.np/', 'https://google.co.uk/']) expect(from(r)).toBe('google')
  })
  it('puts utm first and falls back to direct', () => {
    expect(detectSource('?utm_source=ig&utm_medium=Social', 'https://github.com/', CHROME, HOST)).toEqual({ source: 'instagram', medium: 'social' })
    expect(from('')).toBe('direct')
    expect(from('not a url')).toBe('direct')
    expect(from('https://example.com/resume')).toBe('direct') // our own domain, without www
  })
})

describe('tracking API', () => {
  it('saves a visit without the IP or user agent', async () => {
    expect((await track(request(view))).status).toBe(204)
    expect(saved()).toMatchObject([{ type: 'view', source: 'instagram', device: 'Android', browser: 'Instagram app', country: 'NP', session: SESSION }])
    const everything = JSON.stringify([[...db.lists], [...db.counts]])
    expect(everything).not.toContain(IP)
    expect(everything).not.toContain('Mozilla')
  })
  it('gives a visitor one code a day, and another the next day', async () => {
    vi.useFakeTimers({ now: Date.parse('2026-12-27T10:00:00Z') })
    await track(request(view)); await track(request(view))
    vi.setSystemTime(Date.parse('2026-12-28T10:00:00Z'))
    await track(request(view))
    vi.useRealTimers()
    const [a, b, c] = saved().map((e) => e.visitor)
    expect(a).toBe(b)
    expect(c).not.toBe(a)
    expect(db.expires.get('events:2026-12-27')! * 1000).toBe(startOf('2026-12-27') + 90 * 86_400_000)
  })
  it('refuses bad input', async () => {
    for (const bad of [{ ...view, type: 'other' }, { ...view, extra: 1 }, { ...view, session: 'me' }, { ...view, path: 'x' }, { ...view, path: '/?q=1' }, { ...view, source: '<b>' }, null, 'not json'])
      expect((await track(request(bad))).status).toBe(400)
    expect((await track(request({ ...view, path: `/${'x'.repeat(2000)}` }))).status).toBe(413)
    expect((await track(request(view, { origin: 'https://evil.com' }))).status).toBe(403)
    expect((await track(request(view, { origin: '' }))).status).toBe(403)
    expect(saved()).toEqual([])
  })
  it('counts only known links', async () => {
    await track(request({ ...view, type: 'click', href: profile.contact.github }))
    await track(request({ ...view, type: 'click', href: 'https://evil.com' }))
    expect(saved().map((e) => [e.type, e.label])).toEqual([['github', 'GitHub']])
  })
  it('ignores bots, previews, localhost and the portal', async () => {
    for (const ua of ['facebookexternalhit/1.1', 'WhatsApp/2.23', 'LinkedInBot/1.0', 'Mozilla/5.0 (compatible; Googlebot/2.1)', 'curl/8', '']) {
      expect(isBot(ua)).toBe(true)
      expect((await track(request(view, { 'user-agent': ua }))).status).toBe(204)
    }
    for (const ua of [INSTAGRAM, CHROME, 'Mozilla/5.0 (Linux; Android 13; CUBOT P80) Chrome/130.0']) expect(isBot(ua)).toBe(false)
    await track(request({ ...view, path: '/admin/analytics' }))
    for (const env of ['preview', 'development', undefined]) { vi.stubEnv('VERCEL_ENV', env); await track(request(view)) }
    expect(saved()).toEqual([])
  })
  it('limits the rate, and hides a broken store from the page', async () => {
    for (let i = 0; i < 60; i++) await track(request(view))
    expect((await track(request(view))).status).toBe(429)
    db.down = true
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await track(request(view))).status).toBe(204)
    expect(JSON.stringify(log.mock.calls)).not.toContain(IP)
    log.mockRestore()
  })
})

it('names every link on the site that should count', () => {
  const { contact } = profile
  expect(clickOf('mailto:')?.kind).toBe('contact')
  expect(clickOf('/resume#contact')?.kind).toBe('contact')
  expect(clickOf('/#contact')?.kind).toBe('contact')
  expect(clickOf('/resume#skills')?.kind).toBe('resume')
  expect(clickOf(profile.resumePdf!)?.label).toBe('Resume PDF')
  expect(clickOf(contact.linkedin)?.kind).toBe('linkedin')
  expect(clickOf('https://www.candeohimalayatreks.com/')).toEqual({ kind: 'project', label: 'Candeo Himalaya Treks' })
  expect(clickOf(profile.codeProjects[0].link.href)?.kind).toBe('project')
  expect(clickOf('/credits')).toBeNull()
})

describe('say hi', () => {
  const hello = { name: '@someone', message: '<script>', website: '' }
  it('keeps the message and the day, and nothing about the visit', async () => {
    expect((await hi(request(hello))).status).toBe(204)
    expect(JSON.parse([...db.hash.values()][0])).toEqual({ day: dayOf(Date.now()), name: '@someone', message: '<script>' })
  })
  it('drops spam, bad input and floods, and says when it failed', async () => {
    expect((await hi(request({ ...hello, website: 'x' }))).status).toBe(204)
    expect(db.hash.size).toBe(0)
    expect((await hi(request({ ...hello, name: ' ' }))).status).toBe(400)
    expect((await hi(request(hello, { origin: 'https://evil.com' }))).status).toBe(403)
    for (let i = 0; i < 3; i++) await hi(request(hello))
    expect((await hi(request(hello))).status).toBe(429)
    db.down = true
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await hi(request(hello))).status).toBe(503)
    log.mockRestore()
  })
})

describe('access', () => {
  const remove = (id: string, headers = {}) => DELETE(request({ id }, headers, 'DELETE'))
  it('lets only the owner delete', async () => {
    db.hash.set(SESSION, '{}')
    expect((await remove(SESSION)).status).toBe(401)
    login.id = '43'
    expect((await remove(SESSION)).status).toBe(401)
    login.id = '42'
    expect((await remove(SESSION, { origin: 'https://evil.com' })).status).toBe(403)
    expect(db.hash.size).toBe(1)
    expect((await remove(SESSION)).status).toBe(204)
    expect(db.hash.size).toBe(0)
  })
  it('lets nobody in when the settings are missing', async () => {
    login.id = 'undefined'
    vi.stubEnv('ADMIN_GITHUB_ID', undefined)
    expect(await isAdmin()).toBe(false)
    vi.stubEnv('ADMIN_GITHUB_ID', '')
    login.id = ''
    expect(await isAdmin()).toBe(false)
  })
  it('refuses every other GitHub account at sign in', () => {
    const signIn = (id: string) => authOptions.callbacks!.signIn!({ account: { provider: 'github', providerAccountId: id, type: 'oauth' }, user: { id } })
    expect(signIn('42')).toBe(true)
    expect(signIn('43')).toBe(false)
  })
})

describe('portal numbers', () => {
  const at = Date.parse('2026-12-27T15:57:00Z') // 9:42 PM in Kathmandu
  const event = (e: Partial<Event>): Event => ({ time: at, type: 'view', path: '/', label: null, source: 'instagram', medium: null, device: 'Android', browser: 'Chrome', country: 'NP', session: 'a', visitor: 'v1', ...e })
  const all = [
    event({}), event({ path: '/resume' }), event({ type: 'resume', label: 'Resume PDF' }),
    event({ session: 'b', visitor: 'v2', source: 'direct', country: null }), event({ session: 'c', visitor: 'v3', source: 'direct' }),
  ]
  it('adds up visits, visitors and the Instagram share', () => {
    const s = summarize(all, ['2026-12-27'], false)
    expect(s).toMatchObject({ views: 4, visits: 3, visitors: 3, instagram: 1, instagramShare: 33, sources: [{ name: 'Direct/unknown', count: 2 }, { name: 'Instagram', count: 1 }] })
    expect(s.overTime[21]).toEqual({ name: '21:00', count: 3 })
    expect(s.recent.find((r) => r.id === 'a')!.text).toBe('Instagram, Android, Nepal, viewed Home, viewed Resume and projects, clicked Resume PDF')
  })
  it('shows only Instagram when asked, with the share still out of everyone', () => {
    expect(summarize(all, ['2026-12-27'], true)).toMatchObject({ views: 2, visits: 1, visitors: 1, instagramShare: 33 })
    expect(summarize([], ['2026-12-27'], false)).toMatchObject({ visits: 0, instagramShare: 0 })
  })
  it('uses Kathmandu days and keeps custom dates in bounds', () => {
    const lateEvening = Date.parse('2026-12-26T18:20:00Z') // already the 27th in Kathmandu
    expect(parseRange({ range: 'today' }, lateEvening).days).toEqual(['2026-12-27'])
    expect(parseRange({ range: '30' }, at).days).toHaveLength(30)
    expect(parseRange({ range: 'custom', from: '2026-12-25', to: '2026-12-24' }, at).days).toEqual(['2026-12-24', '2026-12-25'])
    expect(parseRange({ range: 'custom', from: '1970-01-01', to: '2099-01-01' }, at).days).toHaveLength(90)
    expect(parseRange({ range: 'custom', from: 'x', to: '2026-13-45' }, at).name).toBe('7')
  })
})
