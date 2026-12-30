import { DIRECT } from './source'
import type { Event } from './events'
import { dayOf, hourOf } from './time'

export type Count = { name: string; count: number }

const NAMES: Record<string, string> = { instagram: 'Instagram', linkedin: 'LinkedIn', github: 'GitHub', google: 'Google', [DIRECT]: 'Direct/unknown' }
const PAGES: Record<string, string> = { '/': 'Home', '/resume': 'Resume and projects', '/credits': 'Credits', '/privacy': 'Privacy' }
const regions = new Intl.DisplayNames(['en'], { type: 'region' })

const sourceName = (e: Event) => NAMES[e.source] ?? e.source
const countryName = (e: Event) => (e.country ? regions.of(e.country) ?? e.country : 'Unknown country')
const pageName = (path: string) => PAGES[path] ?? path

function tally(names: string[], top = 10): Count[] {
  const counts = new Map<string, number>()
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1)
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, top)
}

const visitors = (events: Event[]) => new Set(events.map((e) => e.visitor)).size

export function summarize(all: Event[], days: string[], instagramOnly: boolean) {
  const instagram = all.filter((e) => e.source === 'instagram')
  const events = instagramOnly ? instagram : all
  const views = events.filter((e) => e.type === 'view')

  const visits = new Map<string, Event[]>()
  for (const e of events) {
    const visit = visits.get(e.session)
    if (visit) visit.push(e)
    else visits.set(e.session, [e])
  }
  const firsts = [...visits.values()].map((v) => v[0])

  const hourly = days.length === 1
  const slots = hourly ? Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`) : days
  const perSlot = new Map(slots.map((s) => [s, 0]))
  for (const e of firsts) {
    const slot = hourly ? slots[hourOf(e.time)] : dayOf(e.time)
    perSlot.set(slot, (perSlot.get(slot) ?? 0) + 1)
  }

  const everyone = visitors(all)
  return {
    views: views.length,
    visitors: visitors(events),
    visits: visits.size,
    instagram: visitors(instagram),
    instagramShare: everyone ? Math.round((visitors(instagram) / everyone) * 100) : 0,
    overTime: [...perSlot].map(([name, count]) => ({ name, count })),
    sources: tally(firsts.map(sourceName)),
    pages: tally(views.map((e) => pageName(e.path))),
    clicks: tally(events.filter((e) => e.type !== 'view').map((e) => e.label ?? e.type)),
    devices: tally(firsts.map((e) => e.device)),
    browsers: tally(firsts.map((e) => e.browser)),
    countries: tally(firsts.map(countryName)),
    recent: [...visits.entries()]
      .map(([id, v]) => ({
        id,
        time: v[v.length - 1].time,
        text: [
          sourceName(v[0]), v[0].device, countryName(v[0]),
          ...v.slice(0, 12).map((e) => (e.type === 'view' ? `viewed ${pageName(e.path)}` : `clicked ${e.label}`)),
          ...(v.length > 12 ? [`${v.length - 12} more`] : []),
        ].join(', '),
      }))
      .sort((a, b) => b.time - a.time)
      .slice(0, 50),
  }
}
