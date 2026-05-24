"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { GraduationCap, MapPin, Calendar } from "lucide-react";
import GlowCard from "@/components/effects/GlowCard";
import FloatingOrbs from "@/components/effects/FloatingOrbs";
import AuroraBeams from "@/components/effects/AuroraBeams";

const GridBackground = dynamic(() => import("@/components/effects/GridBackground"), {
  ssr: false,
});

export default function Education() {
  return (
    <section id="education" className="relative py-24 overflow-hidden">
      {/* Interactive grid — cyan variant */}
      <GridBackground cellSize={60} color="34, 211, 238" glowRadius={170} />

      {/* Aurora beams */}
      <AuroraBeams variant="cyan" intensity={0.4} />

      {/* Floating orbs */}
      <FloatingOrbs variant="cyan" />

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
            Background
          </p>
          <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
            Education
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-12"
        >
          <GlowCard>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6 transition-colors hover:border-neon-green/20">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-neon-green/10">
                  <GraduationCap className="h-6 w-6 text-neon-green" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white">
                    Nepal College of Information Technology
                  </h3>
                  <p className="mt-1 text-neon-green font-medium">
                    Bachelor of Software Engineering
                  </p>
                  <div className="mt-3 flex flex-wrap gap-4 text-sm text-neutral-500">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      2022 – 2026
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" />
                      Balkumari, Lalitpur
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </GlowCard>
        </motion.div>
      </div>
    </section>
  );
}
