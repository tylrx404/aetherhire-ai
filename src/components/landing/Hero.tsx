import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, PlayCircle, Sparkles, TrendingUp, Users, Zap, BadgeCheck } from "lucide-react";
import { Button } from "../ui";
import { AnimatedCounter, FloatingBadge } from "../visual";

const LOGOS = ["Nimbus", "Cognito AI", "Quantum Byte", "Sprint Commerce", "Northstar", "Zynith Labs"];

export function Hero() {
  const navigate = useNavigate();
  return (
    <section className="relative overflow-hidden px-6 pb-24 pt-20 sm:pt-28">
      <div className="mx-auto max-w-5xl text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mx-auto mb-8 inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-4 py-1.5 text-sm font-medium text-violet-200"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Built for the India Runs Data & AI Challenge
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-balance text-5xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl md:text-7xl"
        >
          Hiring, understood by
          <br />
          <span className="text-gradient">semantic intelligence.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="mx-auto mt-6 max-w-2xl text-lg text-white/55 sm:text-xl"
        >
          AetherHire AI reads resumes and job descriptions the way a senior recruiter would — understanding skills, projects, and career trajectory to rank candidates and explain <em className="not-italic text-white/80">why</em>.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
        >
          <Button size="lg" onClick={() => navigate("/signup")} className="group w-full sm:w-auto">
            Start ranking candidates <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Button>
          <Button size="lg" variant="secondary" onClick={() => navigate("/login")} className="w-full sm:w-auto">
            <PlayCircle className="h-4 w-4" /> View live demo
          </Button>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.8 }} className="mt-8 flex items-center justify-center gap-2 text-xs text-white/35">
          <BadgeCheck className="h-4 w-4 text-emerald-400" /> No credit card required &nbsp;·&nbsp; Free forever plan &nbsp;·&nbsp; SOC2-ready architecture
        </motion.div>
      </div>

      {/* Hero visual: mock dashboard preview with floating badges */}
      <motion.div
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.4 }}
        className="relative mx-auto mt-20 max-w-5xl"
      >
        <div className="glass-strong relative overflow-hidden rounded-3xl border border-white/10 p-2 shadow-2xl shadow-violet-950/40">
          <div className="flex items-center gap-1.5 px-4 py-3">
            <span className="h-3 w-3 rounded-full bg-red-400/70" />
            <span className="h-3 w-3 rounded-full bg-amber-400/70" />
            <span className="h-3 w-3 rounded-full bg-emerald-400/70" />
            <span className="ml-3 text-xs text-white/30">aetherhire.ai/dashboard/ranking</span>
          </div>
          <div className="grid grid-cols-1 gap-4 rounded-2xl bg-black/30 p-6 md:grid-cols-3">
            <div className="glass rounded-xl p-4 md:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-white">Top Ranked Candidates</span>
                <span className="text-xs text-emerald-300">AI Ranked · Live</span>
              </div>
              {[
                { name: "Ishita Rao", role: "Senior Full-Stack Engineer", score: 94 },
                { name: "Kabir Mehta", role: "ML Engineer — NLP", score: 89 },
                { name: "Ananya Iyer", role: "Full-Stack Engineer", score: 85 },
              ].map((c, i) => (
                <div key={i} className="mb-2 flex items-center justify-between rounded-lg bg-white/5 px-3 py-2.5 last:mb-0">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-sky-500 text-xs font-bold text-white">
                      {c.name.split(" ").map((n) => n[0]).join("")}
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium text-white">{c.name}</p>
                      <p className="text-xs text-white/40">{c.role}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-sky-400" style={{ width: `${c.score}%` }} />
                    </div>
                    <span className="text-sm font-semibold text-emerald-300">{c.score}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="glass rounded-xl p-4">
              <span className="text-sm font-semibold text-white">Hiring Confidence</span>
              <div className="mt-4 flex items-center justify-center">
                <div className="relative flex h-28 w-28 items-center justify-center rounded-full border-4 border-violet-500/30">
                  <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-violet-500 border-r-sky-400 animate-spin [animation-duration:3s]" />
                  <span className="text-2xl font-bold text-white">94%</span>
                </div>
              </div>
              <p className="mt-4 text-center text-xs text-white/40">Strong Fit — fast-track to interview</p>
            </div>
          </div>
        </div>

        <FloatingBadge className="left-[-2rem] top-10 hidden sm:block" delay={0.2}>
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-300" />
            <span className="text-xs font-medium text-white">Embeddings generated in 340ms</span>
          </div>
        </FloatingBadge>
        <FloatingBadge className="right-[-2rem] bottom-16 hidden sm:block" delay={0.6}>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-300" />
            <span className="text-xs font-medium text-white">+63% faster time-to-hire</span>
          </div>
        </FloatingBadge>
      </motion.div>

      {/* Stats */}
      <div className="mx-auto mt-28 grid max-w-5xl grid-cols-2 gap-8 border-y border-white/10 py-10 sm:grid-cols-4">
        {[
          { icon: Users, value: 2400000, suffix: "+", label: "Resumes analyzed" },
          { icon: Zap, value: 340, suffix: "ms", label: "Avg. embedding latency" },
          { icon: TrendingUp, value: 63, suffix: "%", label: "Faster time-to-hire" },
          { icon: Sparkles, value: 97, suffix: "%", label: "Recruiter trust score" },
        ].map((s, i) => (
          <div key={i} className="text-center">
            <s.icon className="mx-auto mb-2 h-5 w-5 text-violet-400" />
            <p className="text-3xl font-bold text-white sm:text-4xl">
              <AnimatedCounter value={s.value} suffix={s.suffix} />
            </p>
            <p className="mt-1 text-xs text-white/40 sm:text-sm">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Logo cloud */}
      <div className="mx-auto mt-16 max-w-5xl overflow-hidden">
        <p className="mb-6 text-center text-xs uppercase tracking-widest text-white/30">Trusted by forward-thinking talent teams</p>
        <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
          <div className="marquee-track">
            {[...LOGOS, ...LOGOS].map((logo, i) => (
              <span key={i} className="mx-8 whitespace-nowrap text-xl font-semibold text-white/25">
                {logo}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
