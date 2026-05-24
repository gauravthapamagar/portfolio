"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import SkillIcon from "@/components/skills/SkillIcon";
import FloatingOrbs from "@/components/effects/FloatingOrbs";
import AuroraBeams from "@/components/effects/AuroraBeams";

const GridBackground = dynamic(() => import("@/components/effects/GridBackground"), {
  ssr: false,
});

const skillGroups = [
  {
    label: "Languages",
    skills: ["Java", "JavaScript (ES6+)", "TypeScript", "HTML5", "CSS3"],
  },
  {
    label: "Backend",
    skills: [
      "Spring Boot",
      "Node.js",
      "Express.js",
      "REST API",
      "Microservices Architecture",
      "gRPC",
      "Protocol Buffers",
      "Apache Kafka",
    ],
  },
  {
    label: "Frontend",
    skills: ["React.js", "Next.js", "Tailwind CSS"],
  },
  {
    label: "Databases",
    skills: ["PostgreSQL", "TimescaleDB", "MongoDB"],
  },
  {
    label: "DevOps & Tools",
    skills: ["Docker", "Kubernetes (K8s)", "CI/CD Pipelines", "Git", "Postman"],
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariant = {
  hidden: { opacity: 0, y: 15, scale: 0.9 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.35 } },
};

export default function Skills() {
  return (
    <section id="skills" className="relative py-24 overflow-hidden">
      {/* Interactive grid — cyan variant for visual contrast */}
      <GridBackground cellSize={55} color="34, 211, 238" glowRadius={200} />

      {/* Aurora beams — cyan */}
      <AuroraBeams variant="cyan" intensity={0.5} />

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
            Skills
          </p>
          <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
            Tech Stack
          </h2>
        </motion.div>

        <div className="mt-12 space-y-10">
          {skillGroups.map((group) => (
            <motion.div
              key={group.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.4 }}
            >
              <h3 className="mb-4 text-sm font-medium text-neutral-500 uppercase tracking-wider">
                {group.label}
              </h3>
              <motion.div
                variants={containerVariants}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-50px" }}
                className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3"
              >
                {group.skills.map((skill) => (
                  <motion.div
                    key={skill}
                    variants={itemVariant}
                    whileHover={{ scale: 1.05, y: -3 }}
                    className="group relative flex flex-col items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-all duration-300 hover:border-neon-green/40 hover:shadow-[0_0_20px_-5px_#4ade8033]"
                  >
                    {/* Glow bg on hover */}
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-b from-neon-green/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                    {/* Icon */}
                    <div className="relative z-10 h-8 w-8 text-neutral-400 transition-colors duration-300 group-hover:text-neon-green group-hover:drop-shadow-[0_0_4px_#4ade8030]">
                      <SkillIcon name={skill} />
                    </div>

                    {/* Label */}
                    <span className="relative z-10 text-[11px] text-neutral-400 transition-colors duration-300 group-hover:text-white text-center leading-tight">
                      {skill}
                    </span>
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
