"use client";

import { useRef, useEffect } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  opacity: number;
  baseOpacity: number;
}

interface ParticleFieldProps {
  count?: number;
  /** Mouse interaction — particles get pushed away and connections brighten */
  interactive?: boolean;
  /** Color as r,g,b */
  color?: string;
  /** Secondary color for connections near mouse */
  secondaryColor?: string;
}

export default function ParticleField({
  count = 60,
  interactive = true,
  color = "74, 222, 128",
  secondaryColor = "34, 211, 238",
}: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -1000, y: -1000 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let particles: Particle[] = [];
    let width = 0;
    let height = 0;
    const parent = canvas.parentElement;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const init = () => {
      const isMobile = window.innerWidth < 768;
      const actualCount = isMobile ? Math.floor(count * 0.35) : count;
      particles = Array.from({ length: actualCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        radius: Math.random() * 1.5 + 0.4,
        opacity: Math.random() * 0.3 + 0.08,
        baseOpacity: Math.random() * 0.3 + 0.08,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const mouseRadius = 150;
      const mouseRadius2 = mouseRadius * mouseRadius;

      particles.forEach((p) => {
        // Mouse interaction — push particles away and brighten
        if (interactive && mx > -500) {
          const dx = p.x - mx;
          const dy = p.y - my;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < mouseRadius2 && dist2 > 0) {
            const dist = Math.sqrt(dist2);
            const force = (mouseRadius - dist) / mouseRadius;
            const angle = Math.atan2(dy, dx);
            p.vx += Math.cos(angle) * force * 0.8;
            p.vy += Math.sin(angle) * force * 0.8;
            p.opacity = Math.min(0.7, p.baseOpacity + force * 0.4);
          } else {
            p.opacity += (p.baseOpacity - p.opacity) * 0.05;
          }
        }

        // Damping
        p.vx *= 0.98;
        p.vy *= 0.98;

        p.x += p.vx;
        p.y += p.vy;

        // Wrap around
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color}, ${p.opacity})`;
        ctx.fill();
      });

      // Connection lines
      const maxDist = 160;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < maxDist) {
            const lineOpacity = 0.06 * (1 - dist / maxDist);
            let lineColor = color;

            // Lines near mouse use secondary color and get brighter
            if (interactive && mx > -500) {
              const midX = (particles[i].x + particles[j].x) / 2;
              const midY = (particles[i].y + particles[j].y) / 2;
              const mouseDist = Math.sqrt(
                (midX - mx) ** 2 + (midY - my) ** 2
              );
              if (mouseDist < mouseRadius) {
                const blend = 1 - mouseDist / mouseRadius;
                lineColor = secondaryColor;
                ctx.strokeStyle = `rgba(${lineColor}, ${lineOpacity + blend * 0.12})`;
              } else {
                ctx.strokeStyle = `rgba(${lineColor}, ${lineOpacity})`;
              }
            } else {
              ctx.strokeStyle = `rgba(${lineColor}, ${lineOpacity})`;
            }

            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(draw);
    };

    const handleMouse = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };

    const handleLeave = () => {
      mouseRef.current = { x: -1000, y: -1000 };
    };

    resize();
    init();
    draw();

    const handleResize = () => {
      resize();
      init();
    };

    window.addEventListener("resize", handleResize);
    if (interactive && parent) {
      parent.addEventListener("mousemove", handleMouse);
      parent.addEventListener("mouseleave", handleLeave);
    }

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      if (interactive && parent) {
        parent.removeEventListener("mousemove", handleMouse);
        parent.removeEventListener("mouseleave", handleLeave);
      }
    };
  }, [count, interactive, color, secondaryColor]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full pointer-events-none"
      style={{ willChange: "transform" }}
    />
  );
}
