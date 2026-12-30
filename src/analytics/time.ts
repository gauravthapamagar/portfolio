// Nepal is always 5:45 ahead of UTC, with no daylight saving
const OFFSET = 5.75 * 3600_000
export const DAY = 86_400_000
export const KEEP_DAYS = 90
export const TIME_ZONE = 'Asia/Kathmandu'

export const dayOf = (time: number) => new Date(time + OFFSET).toISOString().slice(0, 10)
export const hourOf = (time: number) => new Date(time + OFFSET).getUTCHours()
export const startOf = (day: string) => Date.parse(`${day}T00:00:00Z`) - OFFSET

type Query = Record<string, string | string[] | undefined>
export type Range = { name: 'today' | '7' | '30' | 'custom'; days: string[] }

/** The days a filter covers, oldest first, never past today or older than what is kept. */
export function parseRange(query: Query, now: number): Range {
  const today = dayOf(now)
  const oldest = dayOf(now - (KEEP_DAYS - 1) * DAY)
  const valid = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(startOf(d))
  const list = (from: string, to: string) => {
    const days: string[] = []
    for (let t = startOf(from); t <= startOf(to); t += DAY) days.push(dayOf(t))
    return days
  }
  const clamp = (d: string) => (d < oldest ? oldest : d > today ? today : d)
  if (query.range === 'custom' && valid(query.from) && valid(query.to)) {
    const [from, to] = [clamp(query.from), clamp(query.to)].sort()
    return { name: 'custom', days: list(from, to) }
  }
  if (query.range === 'today') return { name: 'today', days: [today] }
  const name = query.range === '30' ? '30' : '7'
  return { name, days: list(dayOf(now - (Number(name) - 1) * DAY), today) }
}
