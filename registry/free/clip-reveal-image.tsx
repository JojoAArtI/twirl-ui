"use client";
import { motion } from "motion/react";
import type { RefObject } from "react";

export type ClipRevealImageProps = {
  src?: string;
  alt?: string;
  direction?: "up" | "down" | "left" | "right" | "center";
  /** Counter-zoom the image while it reveals. */
  zoom?: boolean;
  duration?: number;
  container?: RefObject<HTMLElement | null>;
  className?: string;
};

const from = { up: "inset(100% 0 0 0)", down: "inset(0 0 100% 0)", left: "inset(0 0 0 100%)", right: "inset(0 100% 0 0)", center: "inset(50% 50% 50% 50%)" };

export function ClipRevealImage({ src = "/demo/14.webp", alt = "", direction = "up", zoom = true, duration = 1.3, container, className = "" }: ClipRevealImageProps) {
  return (
    <motion.div
      className={`relative aspect-[4/5] w-full max-w-sm overflow-hidden ${className}`}
      initial={{ clipPath: from[direction] }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
      viewport={{ once: false, amount: 0.4, root: container }}
      transition={{ duration, ease: [0.76, 0, 0.24, 1] }}
    >
      <motion.img src={src} alt={alt} className="h-full w-full object-cover" initial={{ scale: zoom ? 1.4 : 1 }} whileInView={{ scale: 1 }} viewport={{ once: false, amount: 0.4, root: container }} transition={{ duration: duration + 0.3, ease: [0.22, 1, 0.36, 1] }} />
    </motion.div>
  );
}
