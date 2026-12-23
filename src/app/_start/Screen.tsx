import type { ReactNode } from "react";
import { profile } from "@/content/profile";
import Scene from "./Scene";

/** One line and its buttons over the still, laid out like the start screen. Used while the game loads and by the 404 page. */
export default function Screen({ trail, text, children }: { trail?: boolean; text: ReactNode; children: ReactNode }) {
  return (
    <div className="start relative isolate flex h-full min-h-svh flex-col overflow-hidden px-[1.375rem] py-6 text-white landscape:px-16 landscape:py-[3.4em]">
      <div className="absolute inset-0 -z-10">
        <Scene trail={trail} />
        <div className="start-shade absolute inset-0" />
      </div>
      <p className="text-lg font-bold landscape:text-[1.625em]">{profile.name}</p>
      <div className="mt-5 max-w-[11em] text-4xl leading-[1.08] font-extrabold tracking-[-0.025em] text-balance landscape:mt-[0.5em] landscape:text-[3em]">{text}</div>
      <div className="mt-auto flex flex-col gap-2.5 pt-8 text-lg landscape:mt-0 landscape:flex-row landscape:gap-3 landscape:pt-[1.3em] landscape:text-[1.25em]">{children}</div>
    </div>
  );
}
