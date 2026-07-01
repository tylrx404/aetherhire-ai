import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { SectionHeading } from "../visual";
import { Button } from "../ui";
import { PRICING_PLANS } from "../../lib/content";
import { cn } from "../../utils/cn";

export function Pricing() {
  const navigate = useNavigate();
  return (
    <section id="pricing" className="relative px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Simple, transparent pricing"
          title={<>Plans that scale with <span className="text-gradient">your hiring velocity</span></>}
          description="Every plan includes our full semantic ranking engine — no feature gating on the core AI."
        />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {PRICING_PLANS.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className={cn(
                "relative flex flex-col rounded-3xl p-8",
                plan.highlighted ? "glass-strong glow-border scale-[1.02] shadow-2xl shadow-violet-950/40" : "glass"
              )}
            >
              {plan.highlighted && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-600 to-sky-500 px-4 py-1 text-xs font-semibold text-white shadow-lg">
                  Most Popular
                </span>
              )}
              <h3 className="text-lg font-semibold text-white">{plan.name}</h3>
              <p className="mt-1 text-sm text-white/45">{plan.description}</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="text-4xl font-bold text-white">{plan.price}</span>
                <span className="text-sm text-white/40">{plan.period}</span>
              </div>
              <Button className="mt-6 w-full" variant={plan.highlighted ? "primary" : "secondary"} onClick={() => navigate("/signup")}>
                {plan.cta}
              </Button>
              <ul className="mt-8 space-y-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm text-white/60">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    {f}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
