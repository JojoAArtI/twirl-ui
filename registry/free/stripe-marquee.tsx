"use client";

export type StripeMarqueeProps = {
  text?: string;
  rows?: number;
  /** Seconds per loop. */
  duration?: number;
  /** Tilt in degrees. */
  tilt?: number;
  className?: string;
};

export function StripeMarquee({ text = "Kinetic", rows = 3, duration = 18, tilt = -4, className = "" }: StripeMarqueeProps) {
  return (
    <section className={`relative flex h-[480px] w-full flex-col justify-center overflow-hidden bg-[var(--k-bg,#f1eee6)] ${className}`} aria-label={text}>
      <div style={{ rotate: `${tilt}deg` }} className="-mx-20 flex flex-col">
        {Array.from({ length: rows }, (_, r) => {
          const inv = r % 2 === 1;
          return (
            <div key={r} aria-hidden className={`flex overflow-hidden py-2 ${inv ? "bg-[var(--k-fg,#111)] text-[var(--k-bg,#f1eee6)]" : "text-[var(--k-fg,#111)]"}`}>
              <div className="flex shrink-0 gap-8 pr-8 will-change-transform" style={{ animation: `k-marquee ${duration + r * 4}s linear infinite ${inv ? "reverse" : "normal"}` }}>
                {Array.from({ length: 10 }, (_, i) => (
                  <span key={i} className="whitespace-nowrap text-6xl font-black tracking-tighter md:text-8xl">
                    {text} <span className="text-[var(--k-accent,#ff5a1f)]">✺</span>
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
