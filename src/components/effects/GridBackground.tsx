"use client";

import { useRef, useEffect, useCallback } from "react";

interface GridBackgroundProps {
  /** Grid cell size in pixels */
  cellSize?: number;
  /** Base color for grid lines — use neon green or cyan */
  color?: string;
  /** How far the mouse glow spreads */
  glowRadius?: number;
}

export default function GridBackground({
  cellSize = 60,
  color = "74, 222, 128",
  glowRadius = 200,
}: GridBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -1000, y: -1000 });
  const animRef = useRef<number>(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    const dpr = window.devicePixelRatio || 1;

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    ctx.clearRect(0, 0, w, h);

    const mx = mouseRef.current.x;
    const my = mouseRef.current.y;
    const r2 = glowRadius * glowRadius;

    // Draw vertical lines
    for (let x = 0; x <= w; x += cellSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);

      // Calculate proximity to mouse for this line
      const dx = Math.abs(x - mx);
      if (dx < glowRadius) {
        const dy = Math.abs(h / 2 - my);
        const dist = Math.sqrt(dx * dx + Math.min(dy, glowRadius) * 0.1);
        const intensity = Math.max(0, 1 - dist / glowRadius);
        ctx.strokeStyle = `rgba(${color}, ${0.03 + intensity * 0.18})`;
        ctx.lineWidth = 0.5 + intensity * 0.8;
      } else {
        ctx.strokeStyle = `rgba(${color}, 0.03)`;
        ctx.lineWidth = 0.5;
      }
      ctx.stroke();
    }

    // Draw horizontal lines
    for (let y = 0; y <= h; y += cellSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);

      const dy = Math.abs(y - my);
      if (dy < glowRadius) {
        const dxm = Math.abs(w / 2 - mx);
        const dist = Math.sqrt(dy * dy + Math.min(dxm, glowRadius) * 0.1);
        const intensity = Math.max(0, 1 - dist / glowRadius);
        ctx.strokeStyle = `rgba(${color}, ${0.03 + intensity * 0.18})`;
        ctx.lineWidth = 0.5 + intensity * 0.8;
      } else {
        ctx.strokeStyle = `rgba(${color}, 0.03)`;
        ctx.lineWidth = 0.5;
      }
      ctx.stroke();
    }

    // Draw intersection dots near mouse
    for (let x = 0; x <= w; x += cellSize) {
      for (let y = 0; y <= h; y += cellSize) {
        const dx = x - mx;
        const dy = y - my;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < r2) {
          const intensity = 1 - Math.sqrt(dist2) / glowRadius;
          ctx.beginPath();
          ctx.arc(x, y, 1 + intensity * 2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${color}, ${intensity * 0.6})`;
          ctx.fill();
        }
      }
    }

    animRef.current = requestAnimationFrame(draw);
  }, [cellSize, color, glowRadius]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const parent = canvas.parentElement;
    if (!parent) return;

    const handleMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };

    const handleLeave = () => {
      mouseRef.current = { x: -1000, y: -1000 };
    };

    parent.addEventListener("mousemove", handleMove);
    parent.addEventListener("mouseleave", handleLeave);

    animRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animRef.current);
      parent.removeEventListener("mousemove", handleMove);
      parent.removeEventListener("mouseleave", handleLeave);
    };
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full pointer-events-none"
    />
  );
}
