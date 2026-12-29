import Link from "next/link";
import { Mail } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa6";
import { profile } from "@/content/profile";
import HiBox from "./HiBox";

const { contact } = profile;

export const LINK = "underline decoration-sun decoration-2 underline-offset-4 hover:decoration-4";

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

export function Contacts() {
  return (
    <ul className="flex flex-wrap gap-x-7 gap-y-3 font-medium">
      <li><a className={`${LINK} inline-flex items-center gap-2`} href={`mailto:${contact.email}`}><Mail size={18} aria-hidden />{contact.email}</a></li>
      <li><a className={`${LINK} inline-flex items-center gap-2`} href={contact.github}><FaGithub size={18} aria-hidden />GitHub</a></li>
      <li><a className={`${LINK} inline-flex items-center gap-2`} href={contact.linkedin}><FaLinkedin size={18} aria-hidden />LinkedIn</a></li>
    </ul>
  );
}

/** The end of the home and resume pages. */
export default function ContactFooter() {
  return (
    <footer id="contact" className="bg-ink text-white">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="mb-2 text-4xl font-extrabold tracking-tight">{profile.resumePage.contact}</h2>
        <p className="mb-8 text-lg">{profile.availability}</p>
        <Paths />
        <div className="mt-10"><Contacts /></div>
        <HiBox />
        <p className="mt-10"><Link href="/credits" className={LINK}>{profile.creditsPage.heading}</Link><Link href="/privacy" className={`${LINK} ml-7`}>{profile.privacyPage.heading}</Link></p>
      </div>
    </footer>
  );
}
