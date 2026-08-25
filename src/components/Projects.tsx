"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ExternalLink, Calendar } from "lucide-react";
import { GithubIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCallback } from "react";
import FloatingOrbs from "@/components/effects/FloatingOrbs";
import AuroraBeams from "@/components/effects/AuroraBeams";

const projects = [
  {
    title: "CandeoHimalayaTreks Travel Website",
    tech: ["Next.js", "Payload CMS", "PostgreSQL"],
    date: "September 2025",
    bullets: [
      "Full-stack trekking website managing treks, destinations, blogs, and inquiries",
      "Altitude charts, galleries, itinerary sections, and inquiry flows",
      "Deployed and maintained in production",
    ],
    github: "#",
    live: "https://www.candeohimalayatreks.com",
  },
  {
    title: "SRIYOG Services Marketplace",
    tech: ["Next.js", "MongoDB"],
    date: "September 2025",
    bullets: [
      "Local services marketplace connecting people across Nepal with tradespeople in 160+ professions",
      "Location and profession based search, with professional profiles and direct contact",
      "Top Professionals and Recently Joined listings plus a request-callback flow",
      "Built end to end during an internship and running in production",
    ],
    github: "#",
    live: "https://www.shramsansar.com",
  },
  {
    title: "Digital Mental Health Platform",
    tech: ["Next.js", "Django", "PostgreSQL"],
    date: "February 2026",
    bullets: [
      "Full-stack platform with role-based dashboards for patients, therapists, and admins",
      "Therapist-matching system generating personalized recommendations from patient assessments",
      "Secure authentication, payment processing, and automated email notifications",
    ],
    github: "https://github.com/gauravthapamagar/Mental-Health-Support-System",
    live: "#",
  },
  {
    title: "Online Job Portal Platform",
    tech: ["React", "Django", "PostgreSQL"],
    date: "November 2025",
    bullets: [
      "Full-stack job portal for job seekers and employers",
      "Job seeker profiles, job browsing, application tracking",
      "Employer dashboard to post vacancies and manage candidate submissions",
      "Role-based access control and secure authentication",
    ],
    github: "https://github.com/gauravthapamagar/JobMania-JobPortal",
    live: "#",
  },
];

function TiltCard({ children, index }: { children: React.ReactNode; index: number }) {
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);

  const rotateX = useSpring(useTransform(y, [0, 1], [6, -6]), {
    stiffness: 300,
    damping: 30,
  });
  const rotateY = useSpring(useTransform(x, [0, 1], [-6, 6]), {
    stiffness: 300,
    damping: 30,
  });

  const onMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      x.set((e.clientX - rect.left) / rect.width);
      y.set((e.clientY - rect.top) / rect.height);
    },
    [x, y]
  );

  const onMouseLeave = useCallback(() => {
    x.set(0.5);
    y.set(0.5);
  }, [x, y]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      style={{ rotateX, rotateY, transformPerspective: 1000 }}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className="h-full will-change-transform"
    >
      {children}
    </motion.div>
  );
}

export default function Projects() {
  return (
    <section id="projects" className="relative py-24 overflow-hidden">
      {/* Aurora beams */}
      <AuroraBeams variant="green" intensity={0.5} />

      {/* Floating orbs */}
      <FloatingOrbs variant="green" />

      {/* Section edge fades */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-background to-transparent z-[1]" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent z-[1]" />

      <div className="relative z-10 mx-auto max-w-7xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-sm font-medium uppercase tracking-wider text-neon-green">
            Portfolio
          </p>
          <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
            Projects
          </h2>
        </motion.div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {projects.map((project, index) => (
            <TiltCard key={project.title} index={index}>
              <div className="group relative flex h-full flex-col rounded-xl border border-white/10 bg-white/[0.02] p-6 transition-all duration-300 hover:border-neon-green/30 hover:shadow-[0_0_30px_-10px_#4ade8033]">
                {/* Subtle glow overlay on hover */}
                <div className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-br from-neon-green/5 via-transparent to-neon-cyan/5 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

                <div className="relative z-10 flex flex-1 flex-col">
                  <div className="flex items-start justify-between">
                    <h3 className="text-lg font-semibold text-white">
                      {project.title}
                    </h3>
                  </div>

                  <div className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500">
                    <Calendar className="h-3 w-3" />
                    {project.date}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {project.tech.map((t) => (
                      <Badge
                        key={t}
                        variant="secondary"
                        className="rounded-md border border-neon-green/20 bg-neon-green/10 px-2 py-0.5 text-xs font-normal text-neon-green"
                      >
                        {t}
                      </Badge>
                    ))}
                  </div>

                  <ul className="mt-4 space-y-2">
                    {project.bullets.map((bullet, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-sm text-neutral-400"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-neon-green/50" />
                        {bullet}
                      </li>
                    ))}
                  </ul>

                  {(project.github !== "#" || project.live !== "#") && (
                    <div className="mt-auto flex gap-3 pt-5">
                      {project.github !== "#" && (
                        <Button
                          nativeButton={false}
                          variant="outline"
                          size="sm"
                          render={
                            <a
                              href={project.github}
                              target="_blank"
                              rel="noopener noreferrer"
                            />
                          }
                          className="border-white/10 text-neutral-400 hover:text-neon-green hover:border-neon-green/30 h-8"
                        >
                          <GithubIcon className="mr-1.5 h-3.5 w-3.5" />
                          Code
                        </Button>
                      )}
                      {project.live !== "#" && (
                        <Button
                          nativeButton={false}
                          variant="outline"
                          size="sm"
                          render={
                            <a
                              href={project.live}
                              target="_blank"
                              rel="noopener noreferrer"
                            />
                          }
                          className="border-white/10 text-neutral-400 hover:text-neon-cyan hover:border-neon-cyan/30 h-8"
                        >
                          <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                          Live
                        </Button>
                      )}
                    </div>
                  )}                </div>
              </div>
            </TiltCard>
          ))}
        </div>
      </div>
    </section>
  );
}
