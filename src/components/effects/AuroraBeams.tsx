"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";

interface AuroraBeamsProps {
  /** Which color scheme */
  variant?: "green" | "cyan" | "mixed";
  /** Intensity of the beams 0-1 */
  intensity?: number;
}

export default function AuroraBeams({
  variant = "green",
  intensity = 0.5,
}: AuroraBeamsProps) {
  const opacity = 0.03 * intensity;
  const ref = useRef<HTMLDivElement>(null);
  // These are 60-90px blurred layers; animating them off screen costs a
  // re-raster per frame for something nobody can see.
  const inView = useInView(ref, { margin: "200px 0px" });

  const colors = {
    green: {
      beam1: `rgba(74, 222, 128, ${opacity})`,
      beam2: `rgba(74, 222, 128, ${opacity * 0.7})`,
      beam3: `rgba(34, 197, 94, ${opacity * 0.5})`,
    },
    cyan: {
      beam1: `rgba(34, 211, 238, ${opacity})`,
      beam2: `rgba(34, 211, 238, ${opacity * 0.7})`,
      beam3: `rgba(6, 182, 212, ${opacity * 0.5})`,
    },
    mixed: {
      beam1: `rgba(74, 222, 128, ${opacity})`,
      beam2: `rgba(34, 211, 238, ${opacity * 0.7})`,
      beam3: `rgba(74, 222, 128, ${opacity * 0.5})`,
    },
  }[variant];

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Beam 1: wide sweep */}
      <motion.div
        animate={
          inView ? { rotate: [0, 8, -5, 0], x: ["-10%", "5%", "-8%", "-10%"] } : undefined
        }
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-1/2 left-1/4 h-[200%] w-[300px]"
        style={{
          background: `linear-gradient(180deg, transparent 0%, ${colors.beam1} 30%, ${colors.beam1} 70%, transparent 100%)`,
          filter: "blur(80px)",
        }}
      />

      {/* Beam 2: narrower, offset */}
      <motion.div
        animate={
          inView ? { rotate: [5, -3, 8, 5], x: ["10%", "-5%", "15%", "10%"] } : undefined
        }
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut", delay: 3 }}
        className="absolute -top-1/2 right-1/3 h-[200%] w-[200px]"
        style={{
          background: `linear-gradient(180deg, transparent 0%, ${colors.beam2} 35%, ${colors.beam2} 65%, transparent 100%)`,
          filter: "blur(60px)",
        }}
      />

      {/* Beam 3: subtle accent */}
      <motion.div
        animate={
          inView ? { rotate: [-3, 5, -8, -3], x: ["-5%", "10%", "0%", "-5%"] } : undefined
        }
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut", delay: 6 }}
        className="absolute -top-1/4 left-2/3 h-[150%] w-[250px]"
        style={{
          background: `linear-gradient(180deg, transparent 0%, ${colors.beam3} 40%, ${colors.beam3} 60%, transparent 100%)`,
          filter: "blur(90px)",
        }}
      />
    </div>
  );
}
