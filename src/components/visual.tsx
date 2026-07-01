import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "../utils/cn";

// ---------------------------------------------------------------------------
// Aurora / animated mesh gradient background used across the app
// ---------------------------------------------------------------------------
export function AuroraBackground({ variant = "default" }: { variant?: "default" | "subtle" }) {
  const opacity = variant === "subtle" ? "opacity-40" : "opacity-70";
  return (
    <div className={cn("aurora-bg", opacity)} aria-hidden>
      <div className="aurora-blob animate-blob-1 h-[38rem] w-[38rem] bg-violet-600/40 -left-40 -top-40" />
      <div className="aurora-blob animate-blob-2 h-[34rem] w-[34rem] bg-sky-500/30 right-[-10rem] top-10" />
      <div className="aurora-blob animate-blob-3 h-[30rem] w-[30rem] bg-fuchsia-500/25 left-1/3 bottom-[-14rem]" />
      <div className="absolute inset-0 bg-grid opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      <div className="absolute inset-0 bg-noise" />
    </div>
  );
}

export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative min-h-screen w-full overflow-x-hidden bg-[#05050a]", className)}>
      <AuroraBackground />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Glow card wrapper with hover motion
// ---------------------------------------------------------------------------
export function GlowCard({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: [0.2, 0.8, 0.2, 1] }}
      className={cn("glass card-hover glow-border rounded-2xl", className)}
    >
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Animated counter for statistics
// ---------------------------------------------------------------------------
export function AnimatedCounter({ value, suffix = "", duration = 1.6, decimals = 0 }: { value: number; suffix?: string; duration?: number; decimals?: number }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const start = performance.now();
          const tick = (now: number) => {
            const progress = Math.min(1, (now - start) / (duration * 1000));
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplay(value * eased);
            if (progress < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [value, duration]);

  return (
    <span ref={ref}>
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Section heading used across landing page
// ---------------------------------------------------------------------------
export function SectionHeading({
  eyebrow,
  title,
  description,
  center = true,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  center?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className={cn("mb-14 max-w-3xl", center && "mx-auto text-center")}
    >
      <span className="mb-4 inline-flex items-center rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-violet-300">
        {eyebrow}
      </span>
      <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl md:text-5xl">{title}</h2>
      {description && <p className="mt-4 text-lg text-white/50">{description}</p>}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Floating orbit icon ring (decorative — used in hero)
// ---------------------------------------------------------------------------
export function FloatingBadge({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={cn("glass-strong absolute rounded-2xl px-4 py-3 shadow-2xl animate-float", className)}
      style={{ animationDelay: `${delay}s` }}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.8, delay }}
    >
      {children}
    </motion.div>
  );
}
