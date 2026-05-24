"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Mail, ArrowDown } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import MorphingText from "@/components/effects/MorphingText";
import FloatingOrbs from "@/components/effects/FloatingOrbs";

const ParticleField = dynamic(() => import("@/components/effects/ParticleField"), {
  ssr: false,
});

const GridBackground = dynamic(() => import("@/components/effects/GridBackground"), {
  ssr: false,
});

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.15 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export default function Hero() {
  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden">
      {/* Interactive grid — lights up where mouse moves */}
      <GridBackground cellSize={50} glowRadius={250} />

      {/* Particle network — interactive, pushes away from mouse */}
      <ParticleField count={60} interactive />

      {/* Floating gradient orbs */}
      <FloatingOrbs variant="mixed" />

      {/* Soft radial gradient center glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(74,222,128,0.06)_0%,transparent_55%)]" />

      {/* Top-down vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_0%,rgba(0,0,0,0.4)_100%)]" />

      {/* Animated orbs behind content */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.2, 0.35, 0.2] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/3 left-1/2 -translate-x-1/2 h-[500px] w-[500px] rounded-full bg-neon-green/[0.04] blur-[150px]"
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.3, 0.15] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        className="absolute top-1/2 left-1/3 h-[400px] w-[400px] rounded-full bg-neon-cyan/[0.03] blur-[130px]"
      />

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 mx-auto max-w-3xl px-6 text-center"
      >
        <motion.div variants={item}>
          <Badge
            variant="outline"
            className="mb-6 border-neon-green/20 bg-neon-green/[0.06] px-3 py-1 text-neon-green"
          >
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-neon-green animate-pulse" />
            Open to work
          </Badge>
        </motion.div>

        <motion.h1
          variants={item}
          className="text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl"
        >
          Hi, I&apos;m{" "}
          <span className="gradient-text">Gaurav Thapa</span>
        </motion.h1>

        <motion.div variants={item} className="mt-4">
          <MorphingText />
        </motion.div>

        <motion.p
          variants={item}
          className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-neutral-400 sm:text-lg"
        >
          Final-year Software Engineering student building scalable backend
          systems and clean frontend experiences — from Spring Boot
          microservices to Next.js interfaces.
        </motion.p>

        <motion.div
          variants={item}
          className="mt-8 flex flex-wrap items-center justify-center gap-4"
        >
          <motion.a
            href="#projects"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center rounded-lg bg-neon-green px-6 py-2.5 text-sm font-medium text-black transition-shadow hover:shadow-[0_0_20px_#4ade8025]"
          >
            View My Work
            <ArrowDown className="ml-1.5 h-4 w-4" />
          </motion.a>
          <motion.a
            href="#contact"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center rounded-lg border border-white/15 px-6 py-2.5 text-sm font-medium text-neutral-200 transition-all hover:bg-white/5 hover:border-white/25"
          >
            Get In Touch
          </motion.a>
        </motion.div>

        <motion.div
          variants={item}
          className="mt-8 flex items-center justify-center gap-4"
        >
          <motion.a
            href="https://github.com/gauravthapamagar"
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.1, y: -2 }}
            className="rounded-lg p-2.5 text-neutral-500 transition-colors hover:text-neon-green"
            aria-label="GitHub"
          >
            <GithubIcon className="h-5 w-5" />
          </motion.a>
          <motion.a
            href="https://linkedin.com/in/gauravthapamagar/"
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.1, y: -2 }}
            className="rounded-lg p-2.5 text-neutral-500 transition-colors hover:text-neon-cyan"
            aria-label="LinkedIn"
          >
            <LinkedinIcon className="h-5 w-5" />
          </motion.a>
          <motion.a
            href="mailto:gauravthapa926@gmail.com"
            whileHover={{ scale: 1.1, y: -2 }}
            className="rounded-lg p-2.5 text-neutral-500 transition-colors hover:text-neon-green"
            aria-label="Email"
          >
            <Mail className="h-5 w-5" />
          </motion.a>
        </motion.div>
      </motion.div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="flex flex-col items-center gap-2"
        >
          <span className="text-xs text-neutral-600">scroll</span>
          <div className="h-6 w-[1px] bg-gradient-to-b from-neon-green/40 to-transparent" />
        </motion.div>
      </motion.div>
    </section>
  );
}
