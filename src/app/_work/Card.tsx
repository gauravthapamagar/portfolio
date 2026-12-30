import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Piece } from "@/content/profile";
import { LINK } from "../_contact/ContactFooter";
import candeo from "./candeo.webp";
import caregene from "./caregene.webp";
import climb from "./climb.webp";

export const PICTURES: Record<string, StaticImageData> = { candeo, caregene, climb };

/** One piece of work with its picture, the same on the home page and in the game's panels. */
export default function Card({ piece: p, sizes, as: Title = "h3", className = "mt-5", target, children }: { piece: Piece; sizes: string; as?: "h2" | "h3"; className?: string; target?: "_blank"; children?: ReactNode }) {
  return (
    <>
      {PICTURES[p.id] && <Image src={PICTURES[p.id]} alt={p.alt ?? ""} sizes={sizes} className="aspect-8/5 w-full rounded-xl object-cover" />}
      <div className={className}>
        <Title className="text-2xl font-extrabold tracking-tight">{p.title}</Title>
        {p.meta && <p className="font-medium text-muted">{p.meta}</p>}
        <p className="mt-3">{p.text}</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 marker:text-dirt">{p.points.map((point) => <li key={point}>{point}</li>)}</ul>
        {p.tech && <p className="mt-3 text-sm font-semibold text-muted">{p.tech.join(", ")}</p>}
        {p.link && <a href={p.link.href} target={target} rel={target && "noreferrer"} className={`${LINK} mt-3 inline-flex items-center gap-1 font-bold`}>{p.link.label}<ArrowUpRight size={18} aria-hidden /></a>}
        {children}
      </div>
    </>
  );
}
