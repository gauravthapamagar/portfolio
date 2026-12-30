import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { profile } from "@/content/profile";
import { LINK } from "../_contact/ContactFooter";
import { StartButton } from "../_start/Play";
import Card from "./Card";

const { home } = profile;
const H2 = "text-3xl font-extrabold tracking-tight sm:text-4xl";

/** Everything on the home page between the first screen and the contact part. */
export default function Work() {
  return (
    <div className="bg-paper text-[1.0625rem] leading-relaxed text-ink">
      <div className="mx-auto max-w-5xl px-6 pt-5 pb-20">
        <section id="work" className="scroll-mt-5">
          <h2 className={H2}>{home.work}</h2>
          <ul className="mt-8 grid gap-x-10 gap-y-14 md:grid-cols-2">
            {profile.featured.map((p) => (
              <li key={p.id} className="md:last:odd:col-span-2 md:last:odd:grid md:last:odd:grid-cols-2 md:last:odd:items-center md:last:odd:gap-x-10">
                <Card piece={p} sizes="(max-width: 767px) 100vw, 29rem">
                  {p.id === "climb" && <StartButton className={`${LINK} mt-3 inline-block font-bold`}>{home.playNow}</StartButton>}
                </Card>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-20 grid gap-x-10 gap-y-16 md:grid-cols-2">
          <section>
            <h2 className={H2}>{home.code}</h2>
            <ul className="mt-6 space-y-7">
              {[...profile.codeProjects, ...profile.work.filter((w) => !w.link).map((w) => ({ ...w, summary: w.points[0], link: null }))].map((p) => (
                <li key={p.title}>
                  <h3 className="text-xl font-bold">{p.title}</h3>
                  <p className="mt-1">{p.summary}</p>
                  <p className="mt-1 text-sm font-semibold text-muted">{p.tech.join(", ")}</p>
                  {p.link && <a href={p.link.href} className={`${LINK} mt-1 inline-flex items-center gap-1 font-bold`}>{p.link.label}<ArrowUpRight size={18} aria-hidden /></a>}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className={H2}>{home.experience}</h2>
            <ul className="mt-6 space-y-7">
              {profile.experience.map((e) => (
                <li key={e.company}>
                  <h3 className="text-xl font-bold">{e.role}</h3>
                  <p>{e.company}</p>
                  <p className="text-muted">{e.period}</p>
                </li>
              ))}
            </ul>
            <Link href="/resume" className="btn btn-main mt-8">{profile.start.resume}</Link>
          </section>
        </div>
      </div>
    </div>
  );
}
