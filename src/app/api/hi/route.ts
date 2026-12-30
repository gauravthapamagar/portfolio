import { z } from 'zod'
import { saveMessage } from '../../../analytics/messages'
import { isBot, overLimit, readBody, visitorHash } from '../../../analytics/request'
import { dayOf } from '../../../analytics/time'

const schema = z.strictObject({
  name: z.string().trim().min(1).max(60),
  message: z.string().trim().max(500),
  website: z.string().max(200), // hidden from people, so only a bot fills it in
})

export async function POST(req: Request) {
  const read = await readBody(req, 4096)
  if (read instanceof Response) return read
  const parsed = schema.safeParse(read.body)
  if (!parsed.success) return new Response(null, { status: 400 })
  const { name, message, website } = parsed.data
  if (website || isBot(req.headers.get('user-agent') ?? '')) return new Response(null, { status: 204 })

  try {
    const now = Date.now()
    if (await overLimit(`hi:${visitorHash(req, now, 'hi')}`, 3, 3600)) return new Response(null, { status: 429 })
    if (await saveMessage({ day: dayOf(now), name, message })) return new Response(null, { status: 204 })
  } catch (e) {
    console.error('Message not saved:', e instanceof Error ? e.message : 'unknown error')
  }
  return new Response(null, { status: 503 })
}
