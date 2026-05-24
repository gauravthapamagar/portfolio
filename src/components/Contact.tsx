"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Mail } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/icons";
import GlowCard from "@/components/effects/GlowCard";
import FloatingOrbs from "@/components/effects/FloatingOrbs";
import AuroraBeams from "@/components/effects/AuroraBeams";

const GridBackground = dynamic(() => import("@/components/effects/GridBackground"), {
  ssr: false,
});

const contactLinks = [
  {
    icon: Mail,
    label: "Email",
    value: "gauravthapa926@gmail.com",
    href: "mailto:gauravthapa926@gmail.com",
    glowColor: "rgba(57, 255, 20, 0.15)",
  },
  {
    icon: LinkedinIcon,
    label: "LinkedIn",
    value: "linkedin.com/in/gauravthapamagar",
    href: "https://linkedin.com/in/gauravthapamagar/",
    glowColor: "rgba(0, 255, 247, 0.15)",
  },
  {
    icon: GithubIcon,
    label: "GitHub",
    value: "github.com/gauravthapamagar",
    href: "https://github.com/gauravthapamagar",
    glowColor: "rgba(57, 255, 20, 0.15)",
  },
];

export default function Contact() {
  return (
    <section id="contact" className="relative py-24 overflow-hidden">
      {/* Interactive grid — mixed */}
      <GridBackground cellSize={55} color="34, 211, 238" glowRadius={200} />

      {/* Aurora beams */}
      <AuroraBeams variant="mixed" intensity={0.5} />

      {/* Floating orbs */}
      <FloatingOrbs variant="mixed" />

      {/* Section edge fades */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-background to-transparent z-[1]" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent z-[1]" />

      <div className="relative z-10 mx-auto max-w-5xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <p className="text-sm font-medium uppercase tracking-wider text-neon-cyan">
            Contact
          </p>
          <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
            Get In Touch
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-neutral-400 leading-relaxed">
            I&apos;m currently open to new opportunities. Whether you have a
            question, a project idea, or just want to say hi — my inbox is
            always open.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-12 grid gap-4 sm:grid-cols-3"
        >
          {contactLinks.map((link) => (
            <GlowCard key={link.label} glowColor={link.glowColor}>
              <a
                href={link.href}
                target={link.label !== "Email" ? "_blank" : undefined}
                rel={link.label !== "Email" ? "noopener noreferrer" : undefined}
                className="group flex flex-col items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-6 text-center transition-all duration-300 hover:border-neon-green/30"
              >
                <motion.div
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  className="flex h-12 w-12 items-center justify-center rounded-xl bg-neon-green/10 text-neon-green transition-all duration-300 group-hover:bg-neon-green/20 group-hover:shadow-[0_0_12px_#4ade8018]"
                >
                  <link.icon className="h-5 w-5" />
                </motion.div>
                <div>
                  <p className="text-sm font-medium text-white">{link.label}</p>
                  <p className="mt-1 text-xs text-neutral-500 break-all">
                    {link.value}
                  </p>
                </div>
              </a>
            </GlowCard>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
