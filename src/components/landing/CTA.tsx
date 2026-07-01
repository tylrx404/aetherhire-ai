import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "../ui";

export function CTA() {
  const navigate = useNavigate();
  return (
    <section className="relative px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
        className="glass-strong glow-border relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] px-8 py-16 text-center sm:px-16"
      >
        <div className="aurora-blob animate-blob-1 absolute -top-24 left-1/4 h-72 w-72 bg-violet-600/30" />
        <div className="aurora-blob animate-blob-2 absolute -bottom-24 right-1/4 h-72 w-72 bg-sky-500/30" />
        <div className="relative z-10">
          <span className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold text-violet-200">
            <Sparkles className="h-3.5 w-3.5" /> Join 400+ talent teams already hiring smarter
          </span>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Ready to hire with <span className="text-gradient">semantic intelligence?</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-white/50">
            Spin up your first AI-ranked shortlist in under five minutes. No credit card, no sales call required.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" onClick={() => navigate("/signup")} className="group">
              Get started for free <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate("/login")}>
              Explore the dashboard
            </Button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
