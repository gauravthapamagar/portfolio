import Link from "next/link";
import { profile } from "@/content/profile";
import Scene, { Stops } from "./_start/Scene";

const { start } = profile;

export default function Home() {
  return (
    <main className="start relative isolate flex min-h-svh flex-col overflow-hidden px-[1.375rem] py-6 text-white landscape:px-16 landscape:py-[3.4em]">
      <div className="absolute inset-0 -z-10">
        <Scene />
        <div className="start-shade absolute inset-0" />
        <Stops />
      </div>

      <header className="flex items-baseline justify-between font-bold">
        <p className="text-lg landscape:text-[1.625em]">{profile.name}</p>
        <Link href="/resume#contact" className="text-lg underline decoration-2 underline-offset-[6px] hover:decoration-sun landscape:text-[1.25em]">
          {start.contact}
        </Link>
      </header>

      <h1 className="mt-5 text-6xl leading-[0.92] font-extrabold tracking-[-0.035em] landscape:mt-[0.12em] landscape:text-[5.75em]">{start.title}</h1>
      <p className="mt-4 max-w-md text-[1.1875rem] leading-[1.35] font-bold landscape:mt-[0.9em] landscape:max-w-[19.6em] landscape:text-[1.5em]">{start.lead}</p>
      <p className="mt-2 max-w-md font-medium leading-[1.45] landscape:max-w-[22em] landscape:text-[1.3em]">{start.text}</p>

      {/* With reduced motion on, the resume comes first */}
      <div className="mt-auto flex flex-col gap-2.5 pt-8 text-lg [reading-flow:flex-visual] landscape:mt-0 landscape:flex-row landscape:gap-3 landscape:pt-[1.3em] landscape:text-[1.25em]">
        {/* shortcut: no game yet, so this goes where a failed game load would go; phase 2 makes it start the game */}
        <Link href="/resume" className="btn btn-main motion-reduce:order-last motion-reduce:bg-white">{start.play}</Link>
        <Link href="/resume" className="btn motion-reduce:bg-sun">{start.resume}</Link>
      </div>
    </main>
  );
}
