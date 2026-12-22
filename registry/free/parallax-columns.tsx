"use client";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, type RefObject } from "react";

export type ParallaxColumnsProps = {
  images?: string[];
  columns?: number;
  /** Max travel in px for the fastest column. */
  intensity?: number;
  container?: RefObject<HTMLElement | null>;
  className?: string;
};

const IMGS = Array.from({ length: 16 }, (_, i) => `/demo/${String(i + 1).padStart(2, "0")}.webp`);

function Col({ imgs, p, dist }: { imgs: string[]; p: MotionValue<number>; dist: number }) {
  const y = useTransform(p, [0, 1], [0, dist]);
  return (
    <motion.div style={{ y }} className="flex flex-col gap-3">
      {imgs.map((s, i) => <img key={i} src={s} alt="" className="aspect-[3/4] w-full rounded-[3px] object-cover" />)}
    </motion.div>
  );
}

export function ParallaxColumns({ images = IMGS, columns = 4, intensity = 320, container, className = "" }: ParallaxColumnsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, container, offset: ["start end", "end start"] });
  const per = Math.ceil(images.length / columns);
  return (
    <div ref={ref} className={`grid h-[900px] gap-3 overflow-hidden px-3 ${className}`} style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
      {Array.from({ length: columns }, (_, c) => (
        <div key={c} className={c % 2 ? "-mt-[40%]" : ""}>
          <Col imgs={images.slice(c * per, c * per + per)} p={scrollYProgress} dist={(c % 2 ? 1 : -1) * intensity * (0.5 + (c % 3) * 0.3)} />
        </div>
      ))}
    </div>
  );
}
