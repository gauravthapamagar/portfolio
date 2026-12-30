import { createHmac } from 'node:crypto'
import { profile } from '../content/profile'
import { redis } from './redis'
import { dayOf } from './time'

// Link previews and crawlers. Cubot is a phone brand, not a bot.
const BOT = /(?<!cu)bot|crawl|spider|slurp|preview|facebookexternalhit|facebookcatalog|meta-external|whatsapp|embedly|headless|lighthouse|pingdom|vercel|curl|wget|python|node|axios|http-?client|okhttp|java\//i
export const isBot = (userAgent: string) => !userAgent || BOT.test(userAgent)

export const deviceOf = (ua: string) =>
  /iphone|ipod/i.test(ua) ? 'iPhone' : /ipad/i.test(ua) ? 'iPad' : /android/i.test(ua) ? 'Android'
  : /windows/i.test(ua) ? 'Windows' : /macintosh/i.test(ua) ? 'Mac' : /linux|cros/i.test(ua) ? 'Linux' : 'Other'

export const browserOf = (ua: string) =>
  /instagram/i.test(ua) ? 'Instagram app' : /linkedinapp/i.test(ua) ? 'LinkedIn app' : /edg/i.test(ua) ? 'Edge'
  : /samsungbrowser/i.test(ua) ? 'Samsung Internet' : /opr\/|opera/i.test(ua) ? 'Opera' : /firefox|fxios/i.test(ua) ? 'Firefox'
  : /chrome|crios/i.test(ua) ? 'Chrome' : /safari/i.test(ua) ? 'Safari' : 'Other'

export const countryOf = (req: Request) => {
  const code = req.headers.get('x-vercel-ip-country') ?? ''
  return /^[A-Z]{2}$/.test(code) ? code : null
}

/** A code for one visitor on one day. The IP and user agent only ever exist in memory. */
export function visitorHash(req: Request, now: number, purpose: 'visit' | 'hi') {
  const secret = process.env.ANALYTICS_SECRET
  if (!secret) throw new Error('ANALYTICS_SECRET is not set')
  const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? ''
  return createHmac('sha256', secret).update([purpose, dayOf(now), ip, req.headers.get('user-agent')].join('|')).digest('hex').slice(0, 16)
}

export const sameOrigin = (req: Request) => {
  try { return new URL(req.headers.get('origin') ?? '').host === req.headers.get('host') } catch { return false }
}

/** The JSON body, or a refusal when it is from another site, too big or not JSON. */
export async function readBody(req: Request, maxBytes: number): Promise<{ body: unknown } | Response> {
  if (!sameOrigin(req)) return new Response(null, { status: 403 })
  if (Number(req.headers.get('content-length')) > maxBytes) return new Response(null, { status: 413 })
  const text = await req.text()
  if (Buffer.byteLength(text) > maxBytes) return new Response(null, { status: 413 })
  try { return { body: JSON.parse(text) } } catch { return new Response(null, { status: 400 }) }
}

export async function overLimit(name: string, max: number, seconds: number) {
  const key = `limit:${name}`
  const [, count] = await redis(['SET', key, 0, 'EX', seconds, 'NX'], ['INCR', key])
  return Number(count) > max
}

const same = (a: string, b: string) => a.replace(/\/$/, '') === b.replace(/\/$/, '')

/** What a clicked link is, or null for links that are not counted. */
export function clickOf(href: string): { kind: 'project' | 'resume' | 'github' | 'linkedin' | 'contact'; label: string } | null {
  const { contact } = profile
  if (href === 'mailto:' || href === '/resume#contact' || href === '/#contact') return { kind: 'contact', label: 'Contact' }
  if (href === profile.resumePdf) return { kind: 'resume', label: 'Resume PDF' }
  if (href.split('#')[0] === '/resume') return { kind: 'resume', label: 'Resume' }
  if (same(href, contact.github)) return { kind: 'github', label: 'GitHub' }
  if (same(href, contact.linkedin)) return { kind: 'linkedin', label: 'LinkedIn' }
  const projects = [
    ...profile.work.map((w) => ({ title: w.title, link: w.link })),
    ...profile.codeProjects.map((c) => ({ title: c.title, link: c.link })),
    ...profile.panels.map((p) => ({ title: p.title, link: p.link })),
  ]
  const project = projects.find((p) => p.link && same(href, p.link.href))
  return project ? { kind: 'project', label: project.title } : null
}
