import { motion } from "framer-motion";
import { Quote, Star } from "lucide-react";
import { SectionHeading } from "../visual";
import { Avatar } from "../ui";
import { TESTIMONIALS } from "../../lib/content";

export function Testimonials() {
  return (
    <section id="testimonials" className="relative px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Loved by talent teams"
          title={<>Recruiters don't just use AetherHire — <span className="text-gradient">they trust it</span></>}
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TESTIMONIALS.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="glass card-hover flex flex-col rounded-2xl p-6"
            >
              <Quote className="mb-3 h-6 w-6 text-violet-400/60" />
              <p className="flex-1 text-sm leading-relaxed text-white/70">"{t.quote}"</p>
              <div className="mt-5 flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, s) => (
                  <Star key={s} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-4">
                <Avatar seed={t.avatarSeed} name={t.name} className="h-9 w-9 text-xs" />
                <div>
                  <p className="text-sm font-medium text-white">{t.name}</p>
                  <p className="text-xs text-white/40">{t.title}, {t.company}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
