"use client";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

export type AvatarStackProps = {
  people?: { name: string; role?: string; image: string }[];
  /** Avatar size in px. */
  size?: number;
  /** How much they overlap, 0-0.8. */
  overlap?: number;
  /** Extra people behind the +N chip. 0 hides it. */
  more?: number;
  className?: string;
};

const PEOPLE = [["Mira Osei", "Motion"], ["Theo Blanc", "Type"], ["Ines Duarte", "Research"], ["Kaito Mori", "Sound"], ["Lena Falk", "Code"]].map(([name, role], i) => ({ name, role, image: `/demo/${["01", "03", "14", "10", "05"][i]}.webp` }));
const spring = { type: "spring", stiffness: 380, damping: 24 } as const;

/** A pile of faces that makes room for the one you point at. */
export function AvatarStack({ people = PEOPLE, size = 76, overlap = 0.35, more = 12, className = "" }: AvatarStackProps) {
  const [hot, setHot] = useState<number | null>(null);
  const room = size * overlap * 0.75;
  return (
    <ul className={`flex list-none items-center ${className}`} onPointerLeave={() => setHot(null)}>
      {people.map((p, i) => (
        <motion.li
          key={p.name} className="relative shrink-0" style={{ marginLeft: i ? -size * overlap : 0, zIndex: hot === i ? 20 : people.length - i }}
          animate={{ x: hot === null || hot === i ? 0 : i < hot ? -room : room, y: hot === i ? -size * 0.14 : 0, scale: hot === i ? 1.18 : 1 }} transition={spring}
        >
          <button type="button" onPointerEnter={() => setHot(i)} onFocus={() => setHot(i)} onBlur={() => setHot(null)} aria-label={p.role ? `${p.name}, ${p.role}` : p.name} className="block rounded-full">
            <img src={p.image} alt="" className="rounded-full object-cover object-top ring-4 ring-[var(--twirl-surface,#ebebeb)]" style={{ width: size, height: size }} />
          </button>
          <AnimatePresence>
            {hot === i && (
              <motion.span aria-hidden className="pointer-events-none absolute bottom-full left-1/2 mb-3 whitespace-nowrap rounded-full bg-[var(--twirl-fg,#1a1a1a)] px-4 py-2 text-sm font-semibold text-[var(--twirl-bg,#f6f6f6)]" initial={{ opacity: 0, y: 12, x: "-50%", scale: 0.6, rotate: -8 }} animate={{ opacity: 1, y: 0, x: "-50%", scale: 1, rotate: 0 }} exit={{ opacity: 0, y: 8, x: "-50%", scale: 0.7 }} transition={spring}>
                {p.name}{p.role && <span className="ml-2 opacity-60">{p.role}</span>}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.li>
      ))}
      {more > 0 && <motion.li className="grid shrink-0 place-items-center rounded-full bg-[var(--twirl-accent,#ff5a1f)] font-bold text-[var(--twirl-ink,#1a1a1a)] ring-4 ring-[var(--twirl-surface,#ebebeb)]" style={{ width: size, height: size, marginLeft: -size * overlap, paddingLeft: size * overlap * 0.7, fontSize: size * 0.26 }} animate={{ x: hot === null ? 0 : room }} transition={spring}>+{more}</motion.li>}
    </ul>
  );
}
