import { redis } from './redis'
import { DAY, KEEP_DAYS, dayOf, startOf } from './time'

export type Event = {
  time: number
  type: 'view' | 'project' | 'resume' | 'github' | 'linkedin' | 'contact'
  path: string
  label: string | null // which link, for clicks
  source: string
  medium: string | null
  device: string
  browser: string
  country: string | null
  session: string
  visitor: string // changes every day
}

// shortcut: one list a day, read whole by the portal, and nothing is saved past 5,000 events a day. Move to SQL if the site gets that busy.
const MAX_PER_DAY = 5000
const keyOf = (day: string) => `events:${day}`

export async function saveEvent(event: Event) {
  const day = dayOf(event.time)
  const key = keyOf(day)
  const [count] = await redis(['LLEN', key])
  if (Number(count) >= MAX_PER_DAY) return
  // Redis deletes the whole day itself, 90 days after it began
  await redis(['RPUSH', key, JSON.stringify(event)], ['EXPIREAT', key, (startOf(day) + KEEP_DAYS * DAY) / 1000])
}

export async function loadEvents(days: string[]): Promise<Event[]> {
  const lists = await redis(...days.map((day) => ['LRANGE', keyOf(day), 0, -1]))
  return (lists as string[][]).flat().map((e) => JSON.parse(e) as Event)
}
