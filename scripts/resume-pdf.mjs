// Prints the resume PDF from src/content/profile.ts, so the site and the PDF always say the same.
// The layout copies Gaurav's own resume: same order, black on white, a line under each heading.
// Run: node scripts/resume-pdf.mjs (needs Chrome, and the internet for the font)
import { chromium } from '@playwright/test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { FaEnvelope, FaGithub, FaLinkedin } from 'react-icons/fa6'
import { profile } from '../src/content/profile.ts'

const { name, role, contact, resumeSummary, experience, work, codeProjects, skills, softSkills, education, resumePdf } = profile
const safe = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const link = (href, text) => (href ? `<a href="${href}">${safe(text)}</a>` : safe(text))
const reach = (icon, href, text = href.replace('https://', '')) => `<span>${renderToStaticMarkup(createElement(icon))}${link(href, text)}</span>`
const dates = (text) => text.replace(' to ', ' - ').replace('present', 'Present')
const list = (points) => `<ul>${points.map((p) => `<li>${safe(p)}</li>`).join('')}</ul>`
const row = (left, date) => `<header><h3>${left}</h3><time>${dates(date)}</time></header>`
const section = (title, body) => `<section><h2>${title}</h2>${body}</section>`
const candeo = work.find((w) => w.title.startsWith('Candeo')) // the three projects on Gaurav's own resume

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name} | ${role}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:ital,wght@0,400..800;1,400..800&display=block">
<style>
  @page { size: A4; margin: 7mm 8.5mm }
  * { margin: 0; padding: 0; box-sizing: border-box }
  body { font: 9.6pt/13.9pt Figtree, sans-serif; color: #000; font-variant-ligatures: none }
  a { color: inherit; text-decoration: none }
  h1 { font-size: 23pt; line-height: 28pt; font-weight: 700; text-align: center }
  .contact { display: flex; justify-content: center; gap: 22pt; margin-top: 3pt }
  .contact span { display: inline-flex; align-items: center; gap: 4pt } svg { width: 11pt; height: 11pt }
  h2 { font-size: 10.8pt; line-height: 14pt; font-weight: 700; border-bottom: .8pt solid #000; margin: 6.5pt 0 3.5pt; padding-bottom: 1.5pt }
  article { margin-bottom: 4.5pt; break-inside: avoid }
  header { display: flex; justify-content: space-between; gap: 12pt }
  h3 { font-size: inherit; font-weight: 700 } h3 span { font-weight: 400 } time { font-weight: 700; white-space: nowrap }
  ul { padding-left: 18pt } li { padding-left: 1pt; margin-bottom: .6pt }
  .soft { display: flex; gap: 30pt; padding-left: 13pt }
</style></head><body>
<h1>${name}</h1>
<p class="contact">${reach(FaEnvelope, `mailto:${contact.email}`, contact.email)}${reach(FaLinkedin, contact.linkedin)}${reach(FaGithub, contact.github)}</p>
${section('Education', `${row(education.school, education.period)}<i>${education.degree}</i>`)}
${section('Professional Summary', `<p>${safe(resumeSummary)}</p>`)}
${section('Technical Skills', skills.map((s) => `<p><b>${safe(s.group)}:</b> ${safe(s.items.join(', '))}</p>`).join(''))}
${section('Experience', experience.map((e) => `<article>${row(link(e.link?.href, e.company), e.period)}<i>${e.role}</i>${list(e.note ? [e.note, ...e.points] : e.points)}</article>`).join(''))}
${section('Projects', [...codeProjects, candeo].map((p) => `<article>${row(`${link(p.link?.href, p.title)}<span>&ensp;|&ensp;<i>${p.tech.join(', ')}</i></span>`, p.date)}${list(p.points)}</article>`).join(''))}
${section('Soft Skills', `<ul class="soft">${softSkills.map((s) => `<li>${safe(s)}</li>`).join('')}</ul>`)}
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
