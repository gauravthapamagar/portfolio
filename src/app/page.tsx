import Link from "next/link";
import { profile } from "@/content/profile";
import ContactFooter from "./_contact/ContactFooter";
import Play, { StartButton } from "./_start/Play";
import Scene, { Stops } from "./_start/Scene";
import Work from "./_work/Work";

const { start, home } = profile;
const NAV = "underline-offset-[6px] decoration-sun decoration-2 hover:underline";

export default function Home() {
  return (
    <Play>
    <main>
      {/* A little shorter than the window, so the work below shows */}
      <section className="start relative isolate flex min-h-[91svh] flex-col overflow-hidden px-[1.375rem] py-6 text-white landscape:px-16 landscape:py-[3.4em]">
        <header>
          <nav aria-label={home.nav.label} className="flex justify-end gap-6 text-lg font-bold landscape:gap-[1.8em] landscape:text-[1.25em]">
            <a href="#work" className={NAV}>{home.nav.work}</a>
            <Link href="/resume" className={NAV}>{home.nav.resume}</Link>
            <a href="#contact" className={NAV}>{start.contact}</a>
          </nav>
        </header>

        <h1 className="mt-8 text-[3.5rem] leading-[0.92] font-extrabold tracking-[-0.035em] landscape:mt-[0.5em] landscape:text-[5.4em]">{profile.name}</h1>
        <p className="mt-4 max-w-md text-[1.1875rem] leading-[1.35] font-bold landscape:mt-[0.9em] landscape:max-w-[19.6em] landscape:text-[1.5em]">{start.lead}</p>

        <div className="mt-auto flex flex-col gap-2.5 pt-8 text-lg landscape:mt-0 landscape:flex-row landscape:gap-3 landscape:pt-[1.3em] landscape:text-[1.25em]">
          <a href="#work" className="btn btn-main">{start.work}</a>
          <StartButton className="btn" />
        </div>

        {/* Behind the text, and last, so a screen reader starts with the name */}
        <div className="absolute inset-0 -z-10">
          <Scene />
          <div className="start-shade absolute inset-0" />
          <Stops />
        </div>
      </section>
      <Work />
      <ContactFooter />
    </main>
    </Play>
  );
}
