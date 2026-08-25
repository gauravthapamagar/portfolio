"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

interface GlowCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
}

export default function GlowCard({
  children,
  className,
  glowColor = "rgba(57, 255, 20, 0.15)",
}: GlowCardProps) {
  const glowRef = useRef<HTMLDivElement>(null);

  // Written straight to the element as CSS variables. Using state here would
  // re-render React on every single mousemove event.
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = glowRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    el.style.setProperty("--glow-x", `${e.clientX - rect.left}px`);
    el.style.setProperty("--glow-y", `${e.clientY - rect.top}px`);
  };

  const setOpacity = (value: string) => {
    if (glowRef.current) glowRef.current.style.opacity = value;
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity("1")}
      onMouseLeave={() => setOpacity("0")}
      className={cn("relative overflow-hidden rounded-xl", className)}
    >
      {/* Glow gradient that follows cursor */}
      <div
        ref={glowRef}
        className="pointer-events-none absolute -inset-px rounded-xl transition-opacity duration-300"
        style={
          {
            opacity: 0,
            "--glow-x": "0px",
            "--glow-y": "0px",
            background: `radial-gradient(300px circle at var(--glow-x) var(--glow-y), ${glowColor}, transparent 60%)`,
          } as React.CSSProperties
        }
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
