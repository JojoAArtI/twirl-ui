"use client";
import { useRef, type ButtonHTMLAttributes } from "react";

export type FillButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Fill color that floods in from the cursor. */
  fill?: string;
  variant?: "outline" | "solid";
  size?: "sm" | "md" | "lg";
};

const sizes = { sm: "h-10 px-5 text-sm", md: "h-12 px-7 text-sm", lg: "h-16 px-10 text-base" };

export function FillButton({ fill = "var(--twirl-accent,#ff5a1f)", variant = "outline", size = "md", className = "", children = "Start a project", ...props }: FillButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  // Fill grows from where the pointer entered.
  const at = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    ref.current!.style.setProperty("--fx", `${e.clientX - r.left}px`);
    ref.current!.style.setProperty("--fy", `${e.clientY - r.top}px`);
  };
  return (
    <button
      ref={ref}
      onPointerEnter={at}
      onPointerLeave={at}
      className={`group relative isolate inline-flex items-center gap-2 overflow-hidden rounded-full font-medium transition-colors duration-500 ${variant === "outline" ? "border border-[var(--twirl-fg,#111)] text-[var(--twirl-fg,#111)]" : "bg-[var(--twirl-fg,#111)] text-[var(--twirl-bg,#f6f6f6)]"} hover:text-[var(--twirl-ink,#111)] ${sizes[size]} ${className}`}
      {...props}
    >
      <span aria-hidden className="absolute -z-10 h-0 w-0 rounded-full transition-all duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:h-[500%] group-hover:w-[250%]" style={{ left: "var(--fx, 50%)", top: "var(--fy, 50%)", background: fill, transform: "translate(-50%, -50%)" }} />
      {children}
      <span aria-hidden className="transition-transform duration-500 group-hover:translate-x-1 group-hover:-rotate-45">→</span>
    </button>
  );
}
