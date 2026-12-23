import type { Metadata } from "next";
import Link from "next/link";
import { profile } from "@/content/profile";
import Screen from "./_start/Screen";

export const metadata: Metadata = { title: profile.notFound.title };

export default function NotFound() {
  return (
    <main>
      <Screen text={<h1>{profile.notFound.text}</h1>}>
        <Link href="/" className="btn btn-main">{profile.resumePage.back}</Link>
        <Link href="/resume" className="btn">{profile.start.resume}</Link>
      </Screen>
    </main>
  );
}
