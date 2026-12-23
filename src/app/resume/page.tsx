import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Download, Mail } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa6";
import { profile } from "@/content/profile";
import wide from "../_start/wide.webp";

const { contact, resumePage: copy } = profile;

export const metadata: Metadata = { title: copy.title, description: copy.description };

const LINK = "underline decoration-sun decoration-2 underline-offset-4 hover:decoration-4";

function Paths() {
  return (
    <div className="flex flex-col gap-x-8 gap-y-5 sm:flex-row">
      {[contact.hireMe, contact.startProject].map((path, i) => (
        <div key={path.label} className="sm:max-w-56">
          <a href={path.href} className={`btn block text-lg ${i ? "" : "btn-main"}`}>{path.label}</a>
          <p className="mt-2 text-lilac">{path.text}</p>
        </div>
      ))}
    </div>
  );
}

function Contacts() {
  return (
    <ul className="flex flex-wrap gap-x-7 gap-y-3 font-medium">
      <li><a className={`${LINK} inline-flex items-center gap-2`} href={`mailto:${contact.email}`}><Mail size={18} aria-hidden />{contact.email}</a></li>
      <li><a className={`${LINK} inline-flex items-center gap-2`} href={contact.github}><FaGithub size={18} aria-hidden />GitHub</a></li>
      <li><a className={`${LINK} inline-flex items-center gap-2`} href={contact.linkedin}><FaLinkedin size={18} aria-hidden />LinkedIn</a></li>
    </ul>
  );
}

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="relative pb-16 pl-9 md:grid md:grid-cols-[11rem_1fr] md:gap-10 md:pl-12">
      {/* A lamp beside the trail that runs down the page */}
      <span aria-hidden className="absolute top-2 -left-3 size-5 rotate-45 rounded-[3px] border-4 border-paper bg-sun" />
      <h2 className="mb-6 text-2xl font-extrabold tracking-tight">{title}</h2>
      <div className="space-y-10">{children}</div>
    </section>
  );
}

function Entry(props: { title: string; meta: string; tech?: string[]; points: string[]; link?: { label: string; href: string } }) {
  return (
    <article>
      <h3 className="text-xl font-bold">{props.title}</h3>
      <p className="mt-0.5 text-muted">{props.meta}</p>
      {props.points.length > 1 ? (
        <ul className="mt-3 list-disc space-y-1.5 pl-5 marker:text-dirt">{props.points.map((p) => <li key={p}>{p}</li>)}</ul>
      ) : (
        <p className="mt-3">{props.points[0]}</p>
      )}
      {props.tech && <p className="mt-3 text-sm font-semibold text-muted">{props.tech.join(", ")}</p>}
      {props.link && (
        <a href={props.link.href} className={`${LINK} mt-3 inline-flex items-center gap-1 font-bold`}>
          {props.link.label}<ArrowUpRight size={18} aria-hidden />
        </a>
      )}
    </article>
  );
}

export default function Resume() {
  return (
    <div className="bg-paper text-[1.0625rem] leading-relaxed text-ink">
      <header className="relative isolate overflow-hidden bg-ink text-white">
        <Image src={wide} alt="" sizes="(max-width: 1023px) 1200px, 90vw" preload className="absolute inset-y-0 right-0 -z-20 size-full object-cover object-[48%_0] lg:w-2/3" />
        <div className="absolute inset-0 -z-10 bg-ink/80 lg:bg-transparent lg:bg-linear-to-r lg:from-ink lg:from-34% lg:via-ink/75 lg:via-50% lg:to-transparent lg:to-75%" />
        <div className="mx-auto max-w-5xl px-6 pt-5 pb-7">
          <Link href="/" className="inline-flex items-center gap-1.5 font-semibold underline-offset-4 hover:underline"><ArrowLeft size={18} aria-hidden />{copy.back}</Link>
          <h1 className="mt-4 text-4xl leading-none font-extrabold tracking-[-0.03em] sm:text-5xl">{profile.name}</h1>
          <p className="mt-2 text-lg"><b>{profile.role}.</b> {profile.availability}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={contact.hireMe.href} className="btn btn-main">{contact.hireMe.label}</a>
            <a href={contact.startProject.href} className="btn">{contact.startProject.label}</a>
            {profile.resumePdf && (
              <a href={profile.resumePdf} download className="btn inline-flex! items-center gap-2"><Download size={18} aria-hidden />{copy.download}</a>
            )}
          </div>
          <div className="mt-5"><Contacts /></div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 pt-10">
        <div className="border-l-4 border-dotted border-dirt">
          <Section title={copy.experience}>
            {profile.experience.map((e) => (
              <Entry key={e.company} title={`${e.role}, ${e.company}`} meta={e.period} points={e.note ? [e.note, ...e.points] : e.points} link={e.link} />
            ))}
          </Section>
          <Section title={copy.work}>
            {profile.work.map((w) => <Entry key={w.title} {...w} meta={`${w.context}, ${w.date}`} />)}
          </Section>
          <Section title={copy.code}>
            {profile.codeProjects.map((c) => <Entry key={c.title} {...c} meta={c.date} points={[c.summary]} />)}
          </Section>
          <Section id="skills" title={copy.skills}>
            <dl className="space-y-4">
              {profile.skills.map((s) => (
                <div key={s.group}><dt className="font-bold">{s.group}</dt><dd>{s.items.join(", ")}</dd></div>
              ))}
            </dl>
          </Section>
          <Section title={copy.education}>
            <Entry title={profile.education.degree} meta={profile.education.period} points={[profile.education.school]} />
          </Section>
        </div>
      </main>

      <footer id="contact" className="bg-ink text-white">
        <div className="mx-auto max-w-5xl px-6 py-16">
          <h2 className="mb-2 text-4xl font-extrabold tracking-tight">{copy.contact}</h2>
          <p className="mb-8 text-lg">{profile.availability}</p>
          <Paths />
          <div className="mt-10"><Contacts /></div>
          <p className="mt-10"><Link href="/credits" className={LINK}>{profile.creditsPage.heading}</Link></p>
        </div>
      </footer>
    </div>
  );
}
