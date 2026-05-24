"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Briefcase, MapPin, Calendar } from "lucide-react";
import GlowCard from "@/components/effects/GlowCard";
import FloatingOrbs from "@/components/effects/FloatingOrbs";
import AuroraBeams from "@/components/effects/AuroraBeams";

const GridBackground = dynamic(() => import("@/components/effects/GridBackground"), {
  ssr: false,
});

const experiences = [
  {
    company: "CareGene AI",
    role: "Full Stack Developer Intern",
    duration: "Feb 2026 – May 2026",
    location: "Teku, Kathmandu",
    bullets: [
      "Developed a Spring Boot microservice using Java within a microservices-based architecture",
      "Implemented gRPC communication using Protocol Buffers for type-safe inter-service data exchange",
      "Integrated Apache Kafka for asynchronous, event-driven communication",
      "Implemented secure authentication, token introspection, and API rate limiting",
      "Containerized services using Docker, deployed on Kubernetes, configured CI/CD pipelines",
    ],
  },
  {
    company: "Sriyog Consulting",
    role: "Next.js Intern",
    duration: "May 2025 – Sep 2025",
    location: "Kamalpokhari, Kathmandu",
    bullets: [
      "Developed and maintained a full-stack marketing website using Next.js",
      "Translated high-fidelity UI/UX designs into responsive, pixel-perfect interfaces",
      "Integrated RESTful APIs with efficient data fetching and state management",
      "Mentored junior interns on Next.js best practices, SSR/SSG, and Git workflow",
    ],
  },
  {
    company: "Crystal Aims Academy",
    role: "Web Development Instructor",
    duration: "June 2024 – Aug 2024",
    location: "Gongabu, Kathmandu",
    bullets: [
      "Delivered a 2-month web development course covering HTML, CSS, JavaScript",
      "Guided students in building real-world frontend projects",
      "Provided one-on-one mentoring and code reviews",
      "Designed a structured curriculum with hands-on assignments",
    ],
  },
];

export default function Experience() {
  return (
    <section id="experience" className="relative py-24 overflow-hidden">
      {/* Interactive grid */}
      <GridBackground cellSize={65} color="74, 222, 128" glowRadius={160} />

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
        >
          <p className="text-sm font-medium uppercase tracking-wider text-neon-green">
            Career
          </p>
          <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
            Experience
          </h2>
        </motion.div>

        <div className="relative mt-12">
          {/* Timeline line with neon gradient */}
          <div className="absolute left-[7px] top-2 bottom-2 w-px overflow-hidden">
            <div className="h-full w-full bg-gradient-to-b from-neon-green/50 via-neon-green/20 to-transparent" />
            {/* Animated energy pulse */}
            <motion.div
              animate={{ y: ["-100%", "200%"] }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              className="absolute top-0 left-0 h-12 w-full bg-gradient-to-b from-transparent via-neon-green to-transparent opacity-60"
            />
          </div>

          <div className="space-y-10">
            {experiences.map((exp, index) => (
              <motion.div
                key={exp.company}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="relative pl-8"
              >
                {/* Timeline dot with pulse glow */}
                <div className="absolute left-0 top-2 h-[15px] w-[15px] rounded-full border-2 border-neon-green bg-background">
                  <motion.div
                    animate={{ scale: [1, 1.8, 1], opacity: [0.5, 0, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity, delay: index * 0.5 }}
                    className="absolute inset-0 rounded-full border border-neon-green/50"
                  />
                </div>

                <GlowCard>
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6 transition-colors hover:border-neon-green/20">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-white">
                          {exp.role}
                        </h3>
                        <div className="flex items-center gap-2 text-neon-green">
                          <Briefcase className="h-3.5 w-3.5" />
                          <span className="text-sm font-medium">{exp.company}</span>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-col gap-1 text-sm text-neutral-500 sm:mt-0 sm:items-end">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          {exp.duration}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5" />
                          {exp.location}
                        </div>
                      </div>
                    </div>

                    <ul className="mt-4 space-y-2">
                      {exp.bullets.map((bullet, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-sm text-neutral-400"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-neon-green/50" />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </div>
                </GlowCard>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
