"use client";
import { motion } from "motion/react";
import { useState } from "react";

export type AccordionItem = { title: string; image: string };
export type AccordionGalleryProps = {
  items?: AccordionItem[];
  /** Flex weight of the open panel. */
  openWeight?: number;
  vertical?: boolean;
  className?: string;
};

const ITEMS: AccordionItem[] = [
  { title: "Figures", image: "/demo/01.webp" },
  { title: "Persona", image: "/demo/09.webp" },
  { title: "Chromatic", image: "/demo/14.webp" },
  { title: "Spin Cycle", image: "/demo/17.webp" },
  { title: "Mythos", image: "/demo/22.webp" },
];

export function AccordionGallery({ items = ITEMS, openWeight = 5, vertical = false, className = "" }: AccordionGalleryProps) {
  const [open, setOpen] = useState(0);
  return (
    <div className={`flex h-[480px] w-full gap-2 ${vertical ? "flex-col" : ""} ${className}`}>
      {items.map((it, i) => (
        <motion.button
          key={i}
          onPointerEnter={() => setOpen(i)}
          onFocus={() => setOpen(i)}
          animate={{ flexGrow: open === i ? openWeight : 1 }}
          transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          className="relative min-h-0 min-w-0 basis-0 overflow-hidden rounded-[var(--twirl-radius,6px)] text-left"
        >
          <img src={it.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <span className="absolute left-4 top-4 font-mono text-xs text-white/80">{String(i + 1).padStart(2, "0")}</span>
          <motion.span className="absolute bottom-4 left-4 whitespace-nowrap text-3xl font-semibold tracking-tight text-white" animate={{ opacity: open === i ? 1 : 0, y: open === i ? 0 : 20 }} transition={{ duration: 0.4, delay: open === i ? 0.25 : 0 }}>
            {it.title}
          </motion.span>
        </motion.button>
      ))}
    </div>
  );
}
