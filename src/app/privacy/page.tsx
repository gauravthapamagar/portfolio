import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { profile } from "@/content/profile";

const { privacyPage: copy, contact } = profile;

export const metadata: Metadata = { title: copy.title, description: copy.description };

export default function Privacy() {
  return (
    <div className="min-h-svh bg-paper text-[1.0625rem] leading-relaxed text-ink">
      <header className="bg-ink text-white">
        <div className="mx-auto max-w-5xl px-6 pt-6 pb-12">
          <Link href="/" className="inline-flex items-center gap-1.5 font-semibold underline-offset-4 hover:underline"><ArrowLeft size={18} aria-hidden />{profile.resumePage.back}</Link>
          <h1 className="mt-10 text-5xl leading-none font-extrabold tracking-[-0.03em] sm:text-7xl">{copy.heading}</h1>
          <p className="mt-5 max-w-xl text-lg">{copy.text}</p>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-10 px-6 py-14">
        {copy.sections.map(({ title, points }) => (
          <section key={title} className="md:grid md:grid-cols-[11rem_1fr] md:gap-10">
            <h2 className="mb-3 text-2xl font-extrabold tracking-tight">{title}</h2>
            <ul className="list-disc space-y-1.5 pl-5 marker:text-dirt">{points.map((p) => <li key={p}>{p}</li>)}</ul>
          </section>
        ))}
        <p>{copy.question} <a href={`mailto:${contact.email}`} className="underline decoration-sun decoration-2 underline-offset-4 hover:decoration-4">{contact.email}</a></p>
      </main>
    </div>
  );
}
