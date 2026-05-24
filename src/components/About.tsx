"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import Image from "next/image";
import { Briefcase, MapPin } from "lucide-react";
import GlowCard from "@/components/effects/GlowCard";
import FloatingOrbs from "@/components/effects/FloatingOrbs";
import AuroraBeams from "@/components/effects/AuroraBeams";

const GridBackground = dynamic(() => import("@/components/effects/GridBackground"), {
  ssr: false,
});

export default function About() {
  return (
    <section id="about" className="relative py-24 overflow-hidden">
      {/* Interactive grid background */}
      <GridBackground cellSize={60} color="74, 222, 128" glowRadius={180} />

      {/* Aurora beams */}
      <AuroraBeams variant="green" intensity={0.6} />

      {/* Floating orbs */}
      <FloatingOrbs variant="green" />

      {/* Section edge fades */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-background to-transparent z-[1]" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent z-[1]" />

      <div className="relative z-10 mx-auto max-w-5xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-sm font-medium uppercase tracking-wider text-neon-green">
            About
          </p>
          <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
            Get to know me
          </h2>
        </motion.div>

        <div className="mt-12 grid gap-12 md:grid-cols-2">
          {/* Left — Avatar + Text */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="space-y-6"
          >
            {/* Avatar with rotating glow ring */}
            <div className="relative mx-auto h-48 w-48 md:mx-0">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                className="absolute -inset-1 rounded-2xl"
                style={{
                  background: "conic-gradient(from 0deg, #4ade80, #22d3ee, transparent, transparent, #4ade80)",
                  filter: "blur(4px)",
                  opacity: 0.35,
                }}
              />
              <div className="relative h-full w-full overflow-hidden rounded-2xl border border-neon-green/20">
                <Image
                  src="/gaurav_professional_image.jpg"
                  alt="Gaurav Thapa"
                  fill
                  sizes="192px"
                  className="object-cover"
                  priority
                />
              </div>
            </div>

            <div className="space-y-4 text-neutral-400 leading-relaxed">
              <p>
                I&apos;m a final-year BSc Software Engineering student at Nepal
                College of Information Technology (2022–2026), passionate about
                building real-world products that solve real problems.
              </p>
              <p>
                I&apos;ve worked across the full stack — designing gRPC
                microservices in Java, building event-driven pipelines with
                Kafka, and crafting pixel-perfect interfaces with Next.js and
                React.
              </p>
              <p>
                Beyond code, I&apos;ve taught web development to beginners and
                co-built a side business. I care deeply about clean
                architecture, good developer experience, and shipping things
                that actually work.
              </p>
            </div>
          </motion.div>

          {/* Right — Currently card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex items-start"
          >
            <GlowCard className="w-full">
              <div className="w-full rounded-xl border border-white/10 bg-white/[0.03] p-6">
                <div className="flex items-center gap-2 text-sm font-medium text-neon-green">
                  <span className="inline-block h-2 w-2 rounded-full bg-neon-green animate-pulse-glow" />
                  Currently
                </div>
                <div className="mt-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neon-green/10">
                      <Briefcase className="h-5 w-5 text-neon-green" />
                    </div>
                    <div>
                      <p className="font-medium text-white">
                        Full Stack Developer Intern
                      </p>
                      <p className="text-sm text-neutral-400">CareGene AI</p>
                      <p className="mt-1 text-xs text-neutral-500">
                        Feb 2026 – May 2026
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-neutral-500">
                    <MapPin className="h-3.5 w-3.5" />
                    Teku, Kathmandu
                  </div>
                </div>
              </div>
            </GlowCard>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
