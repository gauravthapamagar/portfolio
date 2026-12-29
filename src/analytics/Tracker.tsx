'use client'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { detectSource, type Source } from './source'

const SESSION = 'visit'
export const EXCLUDE = 'no-analytics'

type Visit = Source & { session: string }
let visit: Visit | undefined
let lastPath: string | undefined

/** The first source is kept for the whole session. */
function getVisit(): Visit {
  if (visit) return visit
  try { visit = JSON.parse(sessionStorage.getItem(SESSION) ?? '') as Visit } catch {}
  if (!visit) {
    visit = { ...detectSource(location.search, document.referrer, navigator.userAgent, location.hostname), session: crypto.randomUUID() }
    try { sessionStorage.setItem(SESSION, JSON.stringify(visit)) } catch {}
  }
  return visit
}

/** Nothing that goes wrong here may reach the page. */
function send(event: { type: 'view' | 'click'; path: string; href?: string }) {
  try {
    if (navigator.webdriver || event.path.startsWith('/admin')) return
    try { if (localStorage.getItem(EXCLUDE)) return } catch {}
    const body = JSON.stringify({ ...event, path: event.path.slice(0, 200), ...getVisit() })
    if (!navigator.sendBeacon?.('/api/track', body)) fetch('/api/track', { method: 'POST', body, keepalive: true }).catch(() => {})
  } catch {}
}

export default function Tracker() {
  const path = usePathname()
  useEffect(() => {
    if (path === lastPath) return
    lastPath = path
    send({ type: 'view', path })
  }, [path])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button > 1) return // the right button only opens a menu
      const link = (e.target as Element | null)?.closest?.('a')
      if (!link?.href || link.hasAttribute('data-untracked')) return
      // No query string: a mailto link carries a whole message there
      const href = link.href.split('?')[0].replace(location.origin, '')
      send({ type: 'click', path: location.pathname, href: href.startsWith('mailto:') ? 'mailto:' : href.slice(0, 300) })
    }
    // Capture, so the path is still the page the link was on
    document.addEventListener('click', onClick, true)
    document.addEventListener('auxclick', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('auxclick', onClick, true)
    }
  }, [])
  return null
}
