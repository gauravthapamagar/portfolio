import { z } from 'zod'
import { isAdmin } from '../../../../analytics/auth'
import { deleteMessage } from '../../../../analytics/messages'
import { readBody } from '../../../../analytics/request'

const schema = z.strictObject({ id: z.uuid() })

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return new Response(null, { status: 401 })
  const read = await readBody(req, 200)
  if (read instanceof Response) return read
  const parsed = schema.safeParse(read.body)
  if (!parsed.success) return new Response(null, { status: 400 })
  try {
    await deleteMessage(parsed.data.id)
    return new Response(null, { status: 204 })
  } catch {
    return new Response(null, { status: 503 })
  }
}
