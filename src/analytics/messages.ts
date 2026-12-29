import { redis } from './redis'

/** Only the day is kept, not the time, so a message cannot be matched to a visit. */
export type Message = { day: string; name: string; message: string }
const KEY = 'messages'
const MAX = 500

/** False when the box is full. */
export async function saveMessage(message: Message) {
  const [count] = await redis(['HLEN', KEY])
  if (Number(count) >= MAX) return false
  await redis(['HSET', KEY, crypto.randomUUID(), JSON.stringify(message)])
  return true
}

export async function loadMessages(): Promise<(Message & { id: string })[]> {
  const [flat] = (await redis(['HGETALL', KEY])) as [string[]]
  const messages: (Message & { id: string })[] = []
  for (let i = 0; i < flat.length; i += 2) messages.push({ id: flat[i], ...(JSON.parse(flat[i + 1]) as Message) })
  return messages.sort((a, b) => b.day.localeCompare(a.day))
}

export const deleteMessage = (id: string) => redis(['HDEL', KEY, id])
