"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";

interface Orb {
  color: string;
  size: string;
  position: string;
  delay: number;
  duration: number;
  blur: string;
}

interface FloatingOrbsProps {
  variant?: "green" | "cyan" | "mixed";
}

const orbConfigs: Record<string, Orb[]> = {
  green: [
    { color: "bg-neon-green/[0.04]", size: "h-72 w-72", position: "top-1/4 -left-20", delay: 0, duration: 8, blur: "blur-[100px]" },
    { color: "bg-neon-green/[0.03]", size: "h-96 w-96", position: "bottom-1/4 -right-24", delay: 2, duration: 10, blur: "blur-[120px]" },
  ],
  cyan: [
    { color: "bg-neon-cyan/[0.04]", size: "h-72 w-72", position: "top-1/3 -right-16", delay: 1, duration: 9, blur: "blur-[100px]" },
    { color: "bg-neon-cyan/[0.03]", size: "h-80 w-80", position: "bottom-1/3 -left-20", delay: 3, duration: 11, blur: "blur-[120px]" },
  ],
  mixed: [
    { color: "bg-neon-green/[0.04]", size: "h-72 w-72", position: "top-1/4 -left-20", delay: 0, duration: 8, blur: "blur-[100px]" },
    { color: "bg-neon-cyan/[0.03]", size: "h-96 w-96", position: "bottom-1/4 -right-24", delay: 2, duration: 10, blur: "blur-[120px]" },
    { color: "bg-neon-green/[0.025]", size: "h-64 w-64", position: "top-2/3 left-1/3", delay: 4, duration: 12, blur: "blur-[130px]" },
  ],
};

export default function FloatingOrbs({ variant = "green" }: FloatingOrbsProps) {
  const orbs = orbConfigs[variant];
  const ref = useRef<HTMLDivElement>(null);
  // Animating a 100px-blurred layer forces a re-raster every frame, so idle
  // while the section is off screen. The margin resumes it just before entry.
  const inView = useInView(ref, { margin: "200px 0px" });

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden pointer-events-none">
      {orbs.map((orb, i) => (
        <motion.div
          key={i}
          animate={
            inView
              ? { y: [0, -30, 0], x: [0, 15, 0], scale: [1, 1.1, 1], opacity: [0.6, 1, 0.6] }
              : undefined
          }
          transition={{
            duration: orb.duration,
            repeat: Infinity,
            ease: "easeInOut",
            delay: orb.delay,
          }}
          className={`absolute rounded-full ${orb.color} ${orb.size} ${orb.position} ${orb.blur}`}
        />
      ))}
    </div>
  );
}
