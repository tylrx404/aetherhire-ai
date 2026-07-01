import { Sparkles, AtSign, Briefcase, Code2 } from "lucide-react";
import { Logo } from "./Navbar";

const COLUMNS = [
  {
    title: "Product",
    links: ["Features", "AI Pipeline", "Analytics", "Integrations", "Changelog"],
  },
  {
    title: "Company",
    links: ["About", "Careers", "Blog", "Press", "Contact"],
  },
  {
    title: "Resources",
    links: ["Documentation", "API Reference", "Case Studies", "Community", "Support"],
  },
  {
    title: "Legal",
    links: ["Privacy Policy", "Terms of Service", "Security", "GDPR", "SOC 2"],
  },
];

export function Footer() {
  return (
    <footer className="relative border-t border-white/10 bg-black/20">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-6">
          <div className="col-span-2">
            <Logo />
            <p className="mt-4 max-w-xs text-sm text-white/45">
              The AI recruitment intelligence platform that understands candidates the way great recruiters do.
            </p>
            <div className="mt-6 flex gap-3">
              {[AtSign, Briefcase, Code2].map((Icon, i) => (
                <a key={i} href="#" className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-white/50 transition-colors hover:border-violet-400/40 hover:text-white">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold text-white">{col.title}</h4>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l}>
                    <a href="#" className="text-sm text-white/45 transition-colors hover:text-white">
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          <p className="text-xs text-white/35">© {new Date().getFullYear()} AetherHire AI. Built for the India Runs Data & AI Challenge.</p>
          <div className="flex items-center gap-2 text-xs text-white/35">
            <Sparkles className="h-3.5 w-3.5 text-violet-400" />
            Powered by Semantic AI · FAISS · Sentence-Transformers
          </div>
        </div>
      </div>
    </footer>
  );
}
