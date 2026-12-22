"use client";
import { useAnimate } from "motion/react";
import { useEffect } from "react";

export type GalleryCollapseProps = {
  /** One image repeated is the classic look. Pass several for variety. */
  images?: string[];
  count?: number;
  loop?: boolean;
  className?: string;
};

export function GalleryCollapse({ images = ["/demo/10.webp", "/demo/11.webp", "/demo/12.webp"], count = 10, loop = true, className = "" }: GalleryCollapseProps) {
  const [scope, animate] = useAnimate();
  useEffect(() => {
    let alive = true;
    const w = () => scope.current.clientWidth as number;
    (async () => {
      do {
        const spread = (i: number) => (i - (count - 1) / 2) * (w() / count);
        await animate(".twirl-thumb", { x: (i: number) => spread(i), scale: 0.5, opacity: 0 } as never, { duration: 0 });
        await animate(".twirl-thumb", { opacity: 1 }, { duration: 0.4, delay: (i) => i * 0.05 });
        await new Promise((r) => setTimeout(r, 500));
        await animate(".twirl-thumb", { x: (i: number) => (i - (count - 1) / 2) * 62, scale: 1 } as never, { duration: 1, ease: [0.76, 0, 0.24, 1] });
        await new Promise((r) => setTimeout(r, 400));
        await animate(".twirl-thumb", { x: 0, opacity: (i: number) => (i === Math.floor(count / 2) ? 1 : 0) } as never, { duration: 0.9, ease: [0.76, 0, 0.24, 1] });
        await animate(".twirl-thumb", { scale: 4 }, { duration: 1, ease: [0.76, 0, 0.24, 1] });
        await new Promise((r) => setTimeout(r, 1400));
      } while (loop && alive);
    })().catch(() => {}); // stops quietly if unmounted mid-animation
    return () => { alive = false; };
  }, [count, loop]);
  return (
    <section ref={scope} className={`relative grid h-[560px] w-full place-items-center overflow-hidden bg-[var(--twirl-ink,#111)] ${className}`}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="twirl-thumb absolute h-[100px] w-[62px] overflow-hidden" style={{ zIndex: i === Math.floor(count / 2) ? 2 : 1 }}>
          <img src={images[i % images.length]} alt="" className="h-full w-full object-cover" />
        </div>
      ))}
    </section>
  );
}
