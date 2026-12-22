"use client";

export type RollLinkProps = {
  children?: string;
  href?: string;
  /** Stagger per letter in ms. */
  stagger?: number;
  /** Second line color. */
  hoverColor?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
};

const sizes = { sm: "text-base", md: "text-2xl", lg: "text-5xl", xl: "text-7xl md:text-8xl" };

export function RollLink({ children = "Let's talk", href = "#", stagger = 18, hoverColor = "var(--twirl-accent,#ff5a1f)", size = "xl", className = "" }: RollLinkProps) {
  const words = children.split(" ");
  let n = 0; // running letter index for the stagger
  return (
    <a href={href} aria-label={children} className={`group relative inline-flex flex-wrap gap-x-[0.25em] font-semibold leading-[1.05] tracking-tighter text-[var(--twirl-fg,#111)] ${sizes[size]} ${className}`}>
      {words.map((w, wi) => (
        <span key={wi} className="inline-flex">
          {Array.from(w).map((c) => {
            const i = n++;
            return (
              <span key={i} aria-hidden className="relative inline-block overflow-hidden">
                <span className="inline-block transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:-translate-y-full" style={{ transitionDelay: `${i * stagger}ms` }}>{c}</span>
                <span className="absolute left-0 top-full inline-block transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:-translate-y-full" style={{ transitionDelay: `${i * stagger}ms`, color: hoverColor }}>{c}</span>
              </span>
            );
          })}
        </span>
      ))}
    </a>
  );
}
