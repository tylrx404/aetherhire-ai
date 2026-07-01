import { motion } from "framer-motion";
import { FileText, Cpu, ScanSearch, Network, Calculator, Sparkles as SparklesIcon, ListOrdered, BarChart3 } from "lucide-react";
import { SectionHeading } from "../visual";

const STEPS = [
  { icon: FileText, title: "Upload JD", description: "Recruiter uploads a job description — structured or free text." },
  { icon: ScanSearch, title: "Extract Requirements", description: "NLP extracts must-have skills, seniority, and domain requirements." },
  { icon: Cpu, title: "Generate JD Embeddings", description: "Sentence-Transformers encode the JD into a dense vector space." },
  { icon: FileText, title: "Parse Resumes", description: "Skills, projects, experience & education extracted from every resume." },
  { icon: Network, title: "Candidate Embeddings", description: "Each resume is embedded and indexed into a FAISS vector store." },
  { icon: ScanSearch, title: "Semantic Matching", description: "Cosine similarity search ranks candidates by true contextual fit." },
  { icon: Calculator, title: "Weighted Scoring", description: "Hybrid model blends semantic, skill, experience & project scores." },
  { icon: SparklesIcon, title: "LLM Explanation", description: "Gemini/OpenAI generates a human-readable rationale per candidate." },
  { icon: ListOrdered, title: "Ranking", description: "Candidates are ranked with confidence tiers and readiness scores." },
  { icon: BarChart3, title: "Analytics & Export", description: "Recruiters export ranked shortlists to CSV, Excel, or PDF." },
];

export function Pipeline() {
  return (
    <section id="how-it-works" className="relative px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="How It Works"
          title={<>From raw resumes to ranked shortlist <span className="text-gradient">in under a minute</span></>}
          description="A production-grade AI pipeline, visualized end-to-end."
        />
        <div className="relative">
          <div className="absolute left-1/2 top-0 hidden h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-violet-500/30 to-transparent lg:block" />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {STEPS.map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, x: i % 2 === 0 ? -30 : 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: (i % 2) * 0.1 }}
                className="glass card-hover flex items-start gap-4 rounded-2xl p-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-sky-500 text-sm font-bold text-white shadow-lg shadow-violet-900/30">
                  {i + 1}
                </div>
                <div>
                  <div className="mb-1 flex items-center gap-2">
                    <step.icon className="h-4 w-4 text-violet-300" />
                    <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                  </div>
                  <p className="text-sm text-white/45">{step.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
