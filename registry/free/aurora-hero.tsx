"use client";
import { motion } from "motion/react";
import type { ReactNode } from "react";

export type AuroraHeroProps = {
  title?: ReactNode;
  subtitle?: ReactNode;
  /** Three blob colors. Defaults to the Twirl accent tokens. */
  colors?: [string, string, string];
  /** Seconds per drift loop. Lower is faster. */
  speed?: number;
  blur?: number;
  grain?: boolean;
  align?: "center" | "left";
  children?: ReactNode;
  className?: string;
};

export function AuroraHero({
  title = "Interfaces that move.",
  subtitle = "Motion-first components for people who care how things feel.",
  colors = ["var(--twirl-accent,#ff5a1f)", "var(--twirl-accent-2,#2440ff)", "var(--twirl-accent-3,#1f7a52)"],
  speed = 14,
  blur = 90,
  grain = true,
  align = "center",
  children,
  className = "",
}: AuroraHeroProps) {
  const paths = [
    { x: ["-10%", "25%", "-5%", "-10%"], y: ["-10%", "15%", "30%", "-10%"] },
    { x: ["40%", "10%", "55%", "40%"], y: ["20%", "-15%", "5%", "20%"] },
    { x: ["15%", "45%", "5%", "15%"], y: ["45%", "35%", "10%", "45%"] },
  ];
  return (
    <section className={`relative isolate flex min-h-[520px] w-full items-center overflow-hidden bg-[var(--twirl-bg,#f6f6f6)] px-6 py-24 ${className}`}>
      <div className="absolute inset-0 -z-10" style={{ filter: `blur(${blur}px)` }}>
        {paths.map((p, i) => (
          <motion.div
            key={i}
            className="absolute h-[55%] w-[55%] rounded-full opacity-60 mix-blend-screen"
            style={{ background: colors[i] }}
            animate={{ x: p.x, y: p.y, scale: [1, 1.15, 0.9, 1] }}
            transition={{ duration: speed + i * 3, repeat: Infinity, ease: "easeInOut" }}
          />
        ))}
      </div>
      {grain && (
        <div
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.15] mix-blend-overlay"
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.8'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }}
        />
      )}
      <div className={`mx-auto flex w-full max-w-4xl flex-col gap-6 ${align === "center" ? "items-center text-center" : "items-start text-left"}`}>
        <motion.h1
          initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="text-5xl font-bold tracking-tight text-[var(--twirl-fg,#111)] md:text-7xl"
        >
          {title}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-xl text-lg text-[var(--twirl-fg,#111)]/70"
        >
          {subtitle}
        </motion.p>
        {children}
      </div>
    </section>
  );
}
