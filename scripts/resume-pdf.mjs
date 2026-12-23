// Prints the resume PDF from src/content/profile.ts, so the site and the PDF always say the same.
// Run: node scripts/resume-pdf.mjs (needs Chrome, and the internet for the font)
import { chromium } from '@playwright/test'
import { profile } from '../src/content/profile.ts'

const { name, role, contact, resumeSummary, experience, work, codeProjects, skills, education, resumePdf } = profile
const safe = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const link = (href, text = href.replace(/^https:\/\/(www\.)?/, '')) => `<a href="${href}">${safe(text)}</a>`
const list = (points) => `<ul>${points.map((p) => `<li>${safe(p)}</li>`).join('')}</ul>`
const entry = ({ title, side, date, points, more, note }) => `<article><header><h3>${safe(title)}${side ? `<span> | ${safe(side)}</span>` : ''}</h3><time>${date}</time></header>${note ? `<p class="note">${safe(note)}</p>` : ''}${list(points)}${more ? `<p class="more">${more}</p>` : ''}</article>`
const section = (title, body) => `<section><h2>${title}</h2>${body}</section>`

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name} | ${role}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&display=block">
<style>
  @page { size: A4; margin: 12mm 15mm 10mm }
  * { margin: 0; padding: 0; box-sizing: border-box }
  body { font: 9.5pt/1.38 'Bricolage Grotesque', sans-serif; color: #211d33; font-variant-ligatures: none }
  a { color: inherit; text-decoration: underline; text-decoration-color: #c9a24a; text-underline-offset: 2px }
  h1 { font-size: 25pt; line-height: 1; font-weight: 800; letter-spacing: -.02em }
  .role { font-size: 12.5pt; font-weight: 600; color: #8f2419; margin: 4px 0 5px }
  .contact { display: flex; gap: 16px }
  .summary { margin-top: 7px }
  h2 { font-size: 11pt; font-weight: 700; color: #8f2419; border-bottom: 1px solid #c9b58c; margin: 10px 0 5px; padding-bottom: 2px }
  article { margin-bottom: 6px; break-inside: avoid }
  header { display: flex; justify-content: space-between; align-items: baseline; gap: 12px }
  h3 { font-size: 10pt; font-weight: 700 } h3 span { font-weight: 400 }
  time { white-space: nowrap; font-weight: 600 }
  ul { padding-left: 14px } li::marker { color: #c9a24a }
  .note { color: #55506a }
  .more { padding-left: 14px }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 1px 14px } dt { font-weight: 700 }
</style></head><body>
<h1>${name}</h1><p class="role">${role}</p>
<p class="contact">${link(`mailto:${contact.email}`, contact.email)}${link(contact.linkedin)}${link(contact.github)}</p>
<p class="summary">${safe(resumeSummary)}</p>
${section('Experience', experience.map((e) => entry({ title: e.role, side: e.company, date: e.period, points: e.points, note: e.note, more: e.link && link(e.link.href, e.link.label) })).join(''))}
${section('Projects', [...work.map((w) => entry({ title: w.title, side: `${w.context}, ${w.tech.join(', ')}`, date: w.date, points: w.points, more: w.link && link(w.link.href) })), ...codeProjects.map((c) => entry({ title: c.title, side: c.tech.join(', '), date: c.date, points: c.points, more: link(c.link.href) }))].join(''))}
${section('Skills', `<dl>${skills.map((s) => `<dt>${s.group}</dt><dd>${safe(s.items.join(', '))}</dd>`).join('')}</dl>`)}
${section('Education', `<header><h3>${education.degree}<span> | ${education.school}</span></h3><time>${education.period}</time></header>`)}
</body></html>`

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
await page.setContent(html, { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
const pdf = await page.pdf({ path: `public${resumePdf}`, preferCSSPageSize: true, printBackground: true, tagged: true })
await browser.close()
const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length
console.log(`public${resumePdf}: ${pages} page(s), ${Math.round(pdf.length / 1024)} KB`)
if (pages !== 1) { console.error('The resume must fit on one page.'); process.exit(1) }
