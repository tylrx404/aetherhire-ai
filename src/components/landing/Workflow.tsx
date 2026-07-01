import { motion } from "framer-motion";
import { Briefcase, UploadCloud, SlidersHorizontal, UserCheck } from "lucide-react";
import { SectionHeading } from "../visual";
import { Progress } from "../ui";

const STEPS = [
  {
    icon: Briefcase,
    title: "Post the requisition",
    description: "Define the role, must-have skills, and experience bar in seconds using our structured JD builder.",
    stat: "2 min setup",
  },
  {
    icon: UploadCloud,
    title: "Bulk upload resumes",
    description: "Drag-and-drop hundreds of resumes at once — PDF, DOCX, or plain text, all auto-parsed instantly.",
    stat: "500 resumes/batch",
  },
  {
    icon: SlidersHorizontal,
    title: "Review AI-ranked shortlist",
    description: "Explore scores, strengths, weaknesses, and missing skills with full transparency into the model's reasoning.",
    stat: "Full explainability",
  },
  {
    icon: UserCheck,
    title: "Interview with confidence",
    description: "Use AI-generated interview questions tailored to each candidate's specific gaps and strengths.",
    stat: "63% faster hiring",
  },
];

export function Workflow() {
  return (
    <section id="workflow" className="relative px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Recruiter Workflow"
          title={<>Designed around how recruiters <span className="text-gradient">actually work</span></>}
          description="No new tools to learn. AetherHire slots directly into your existing hiring loop."
        />
        <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2">
          <div className="space-y-6">
            {STEPS.map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="glass card-hover flex gap-4 rounded-2xl p-5"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-sky-500/20 text-violet-300 ring-1 ring-white/10">
                  <step.icon className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-white">{step.title}</h3>
                    <span className="rounded-full bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-medium text-violet-300">{step.stat}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-white/45">{step.description}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="glass-strong rounded-3xl p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-white">Requisition Pipeline Health</h4>
              <span className="text-xs text-emerald-300">Live</span>
            </div>
            <div className="space-y-5">
              {[
                { label: "Resumes screened", value: 94, count: "1,204 / 1,280" },
                { label: "Skill-matched candidates", value: 68, count: "870 / 1,280" },
                { label: "Interview-ready", value: 41, count: "524 / 1,280" },
                { label: "Offers extended", value: 12, count: "154 / 1,280" },
              ].map((row) => (
                <div key={row.label}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-white/60">{row.label}</span>
                    <span className="text-white/40">{row.count}</span>
                  </div>
                  <Progress value={row.value} />
                </div>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
              {[
                { label: "Avg. score", value: "82.4" },
                { label: "Time saved", value: "18.5h" },
                { label: "Confidence", value: "94%" },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-white/5 p-3 text-center">
                  <p className="text-lg font-bold text-white">{s.value}</p>
                  <p className="text-[11px] text-white/40">{s.label}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
