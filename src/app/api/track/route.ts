import { z } from 'zod'
import { saveEvent } from '../../../analytics/events'
import { browserOf, clickOf, countryOf, deviceOf, isBot, overLimit, readBody, visitorHash } from '../../../analytics/request'

const schema = z.strictObject({
  type: z.enum(['view', 'click']),
  path: z.string().max(200).regex(/^\/[^?#]*$/),
  href: z.string().max(300).optional(),
  source: z.string().regex(/^[a-z0-9._ -]{1,50}$/),
  medium: z.string().regex(/^[a-z0-9._ -]{1,50}$/).nullable(),
  session: z.uuid(),
})
const done = () => new Response(null, { status: 204 })

export async function POST(req: Request) {
  if (process.env.VERCEL_ENV !== 'production') return done() // not localhost, not previews
  const userAgent = req.headers.get('user-agent') ?? ''
  if (isBot(userAgent)) return done()

  const read = await readBody(req, 1024)
  if (read instanceof Response) return read
  const parsed = schema.safeParse(read.body)
  if (!parsed.success) return new Response(null, { status: 400 })
  const { type, path, href, source, medium, session } = parsed.data
  if (path.startsWith('/admin')) return done()
  const click = type === 'click' ? clickOf(href ?? '') : null
  if (type === 'click' && !click) return done()

  try {
    const time = Date.now()
    const visitor = visitorHash(req, time, 'visit')
    if (await overLimit(`track:${visitor}`, 60, 60)) return new Response(null, { status: 429 })
    await saveEvent({
      time, type: click?.kind ?? 'view', path, label: click?.label ?? null, source, medium, session, visitor,
      device: deviceOf(userAgent), browser: browserOf(userAgent), country: countryOf(req),
    })
  } catch (e) {
    console.error('Event not saved:', e instanceof Error ? e.message : 'unknown error')
  }
  return done()
}
