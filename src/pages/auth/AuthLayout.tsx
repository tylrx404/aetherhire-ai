import { type ReactNode } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ShieldCheck, Sparkles, Zap } from "lucide-react";
import { Logo } from "../../components/layout/Navbar";
import { PageShell } from "../../components/visual";

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <PageShell>
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
        <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
          <Logo className="mb-10" />
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-md">
            <h1 className="text-3xl font-bold text-white">{title}</h1>
            <p className="mt-2 text-sm text-white/45">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </motion.div>
        </div>
        <div className="relative hidden items-center justify-center overflow-hidden border-l border-white/10 bg-black/20 lg:flex">
          <div className="relative z-10 max-w-md p-12">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7 }} className="glass-strong rounded-3xl p-8">
              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-sky-500">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white">"AetherHire found our best hire in the bottom half of the resume pile."</h3>
              <p className="mt-4 text-sm text-white/50">— Head of Talent, Series B fintech startup</p>
              <div className="mt-8 space-y-3 border-t border-white/10 pt-6">
                <div className="flex items-center gap-3 text-sm text-white/60">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" /> Enterprise-grade security & JWT auth
                </div>
                <div className="flex items-center gap-3 text-sm text-white/60">
                  <Zap className="h-4 w-4 text-amber-400" /> Real-time semantic ranking engine
                </div>
              </div>
            </motion.div>
            <p className="mt-6 text-center text-xs text-white/30">
              New here? Read our <Link to="/" className="underline hover:text-white/60">product overview</Link>.
            </p>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
