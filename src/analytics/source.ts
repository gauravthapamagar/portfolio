// Where a visit came from. Runs once, in the browser, on the first page load of a session.
export const DIRECT = 'direct'
export type Source = { source: string; medium: string | null }

const clean = (text: string | null) => (text ?? '').toLowerCase().replace(/[^a-z0-9._ -]/g, '').trim().slice(0, 50)
const under = (host: string, ...domains: string[]) => domains.some((d) => host === d || host.endsWith(`.${d}`))

function known(name: string) {
  if (name === 'ig' || under(name, 'instagram.com', 'com.instagram.android')) return 'instagram' // Instagram adds utm_source=ig itself
  if (under(name, 'linkedin.com', 'lnkd.in', 'com.linkedin.android')) return 'linkedin'
  if (under(name, 'github.com')) return 'github'
  if (/^(www\.)?google(\.com?)?(\.[a-z]{2})?$/.test(name) || name === 'com.google.android.googlequicksearchbox') return 'google'
  return name
}

/** utm tags first, then the referrer, then the app's name in the user agent. */
export function detectSource(search: string, referrer: string, userAgent: string, ownHost: string): Source {
  const params = new URLSearchParams(search)
  const medium = clean(params.get('utm_medium')) || null
  const utm = clean(params.get('utm_source'))
  if (utm) return { source: known(utm), medium }

  const app = /instagram/i.test(userAgent) ? 'instagram' : /linkedinapp/i.test(userAgent) ? 'linkedin' : null
  let host = ''
  try { host = clean(new URL(referrer).hostname) } catch {}
  const bare = (h: string) => h.replace(/^www\./, '')
  if (host && bare(host) !== bare(ownHost)) {
    const source = known(host)
    // Instagram's own browser is enough on its own, whatever site it reports
    return { source: app === 'instagram' ? app : source, medium }
  }
  return { source: app ?? DIRECT, medium }
}
