import { Brain, Radar, GitBranch, ShieldCheck, FileSearch, MessagesSquare, Gauge, Layers } from "lucide-react";
import { SectionHeading, GlowCard } from "../visual";

const FEATURES = [
  {
    icon: Brain,
    title: "Semantic Understanding",
    description: "Goes beyond keyword matching — embeds resumes and JDs into vector space to capture true meaning, context, and intent.",
  },
  {
    icon: Radar,
    title: "Hybrid Ranking Engine",
    description: "Combines semantic similarity, skill coverage, experience fit, and project relevance into one explainable weighted score.",
  },
  {
    icon: GitBranch,
    title: "Career Progression Analysis",
    description: "Detects growth trajectory across roles — distinguishing candidates who've plateaued from those on a clear upward path.",
  },
  {
    icon: FileSearch,
    title: "Deep Resume Parsing",
    description: "Extracts skills, projects, education, and experience with structured NLP parsing — no manual tagging required.",
  },
  {
    icon: MessagesSquare,
    title: "AI-Generated Explanations",
    description: "Every rank ships with a plain-English rationale: strengths, weaknesses, missing skills, and hiring recommendations.",
  },
  {
    icon: Gauge,
    title: "Interview Readiness Score",
    description: "Predicts how prepared a candidate is for a technical loop, so you focus interview time where it matters most.",
  },
  {
    icon: Layers,
    title: "Skill Gap Analysis",
    description: "Instantly surfaces missing must-have skills per candidate, plus tailored upskilling and interview probing recommendations.",
  },
  {
    icon: ShieldCheck,
    title: "Bias-Aware Scoring",
    description: "Structured, criteria-based scoring reduces unconscious bias compared to manual resume screening.",
  },
];

export function Features() {
  return (
    <section id="features" className="relative px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Platform Capabilities"
          title={<>Everything a modern talent team needs, <span className="text-gradient">powered by real AI</span></>}
          description="A complete recruitment intelligence layer — from raw resume to ranked, explained shortlist."
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <GlowCard key={f.title} delay={i * 0.05} className="p-6">
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-sky-500/20 text-violet-300 ring-1 ring-white/10">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-white">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/45">{f.description}</p>
            </GlowCard>
          ))}
        </div>
      </div>
    </section>
  );
}
