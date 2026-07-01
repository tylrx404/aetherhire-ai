/**
 * AetherHire Persistent Store
 * ============================
 * All application data is persisted to localStorage and survives refresh.
 * NO mock/generated candidate profiles exist anywhere — every candidate is
 * produced by parsing a real uploaded resume (see parsers.ts / api.ts).
 *
 * The seed contains only example *job requisitions* (job descriptions, not
 * candidate profiles) so the UI has selectable requisitions on first load.
 * Each seed job starts with an empty candidate list.
 */

import type { JobDescription, Candidate, ActivityLog } from "./types";

// ─── Scoring Weights ─────────────────────────────────────────────
export interface ScoringWeights {
  semantic: number;
  skill: number;
  experience: number;
  projects: number;
  education: number;
  certifications: number;
  careerGrowth: number;
}

export const DEFAULT_WEIGHTS: ScoringWeights = {
  semantic: 32,
  skill: 28,
  experience: 16,
  projects: 14,
  education: 6,
  certifications: 0,
  careerGrowth: 4,
};

// ─── App Data Shape ──────────────────────────────────────────────
export interface AppData {
  jobs: JobDescription[];
  candidates: Record<string, Candidate[]>;
  logs: ActivityLog[];
  weights: ScoringWeights;
  version: number;
}

// ─── Admin User (accounts, not candidate profiles) ───────────────
export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  jobs: number;
  lastActive: string;
}

// ─── Persistence ─────────────────────────────────────────────────
const DB_KEY = "aetherhire_persistent_v2";
const LEGACY_KEYS = ["aetherhire_persistent_v1"];
const STORE_VERSION = 2;

export function loadData(): AppData {
  // Purge any legacy stores that contained generated/mock candidate data.
  try {
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (parsed && parsed.version === STORE_VERSION && parsed.jobs) return parsed;
    }
  } catch {
    /* corrupted — reseed */
  }
  return seedAllData();
}

export function saveData(data: AppData): void {
  localStorage.setItem(DB_KEY, JSON.stringify(data));
}

// ─── Seed: example job requisitions ONLY (no candidates) ─────────
const SEED_JOBS: JobDescription[] = [
  {
    id: "job-ai-fullstack",
    title: "Senior Full-Stack Engineer — AI Products",
    company: "AetherHire Client: Nimbus Technologies",
    location: "Bengaluru, India (Hybrid)",
    seniority: "Senior (5-8 yrs)",
    employmentType: "Full-time",
    description:
      "We're looking for a Senior Full-Stack Engineer to build the next generation of AI-powered recruiting products. You'll work across the stack — from React/Next.js frontends to FastAPI backends and vector-search-driven ML pipelines. You should be comfortable with Python, TypeScript, cloud infrastructure, and have a strong intuition for shipping production-grade AI features including embeddings, semantic search, and LLM integrations.",
    mustHaveSkills: ["React", "TypeScript", "Python", "FastAPI", "PostgreSQL", "REST APIs", "System Design"],
    niceToHaveSkills: ["Sentence-Transformers", "FAISS", "Docker", "AWS", "LangChain", "Redis"],
    minExperience: 5,
    createdAt: new Date(Date.now() - 6 * 86400000).toISOString(),
    candidateCount: 0,
    status: "draft",
  },
  {
    id: "job-ml-nlp",
    title: "Machine Learning Engineer — NLP",
    company: "AetherHire Client: Cognito AI",
    location: "Hyderabad, India (Remote-friendly)",
    seniority: "Mid-Senior (3-6 yrs)",
    employmentType: "Full-time",
    description:
      "Cognito AI is hiring an ML Engineer to own our NLP and semantic search stack. You'll build embedding pipelines, fine-tune transformer models, and deploy scalable inference services. Strong fundamentals in Python, PyTorch, NLP, and vector databases required.",
    mustHaveSkills: ["Python", "PyTorch", "NLP", "Sentence-Transformers", "FAISS", "Scikit-learn"],
    niceToHaveSkills: ["LangChain", "MLOps", "Docker", "AWS", "Vector Databases"],
    minExperience: 3,
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    candidateCount: 0,
    status: "draft",
  },
  {
    id: "job-product-designer",
    title: "Product Designer — Growth",
    company: "AetherHire Client: Sprint Commerce",
    location: "Remote — India",
    seniority: "Mid (2-5 yrs)",
    employmentType: "Full-time",
    description:
      "Seeking a Product Designer to own growth surfaces end-to-end: onboarding, activation, and monetization flows. Strong portfolio in B2C consumer apps required, with fluency in Figma and design systems.",
    mustHaveSkills: ["Figma", "Design Systems", "User Research", "Prototyping"],
    niceToHaveSkills: ["HTML", "A/B Testing", "Motion Design"],
    minExperience: 2,
    createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    candidateCount: 0,
    status: "draft",
  },
];

// Admin panel accounts (real user accounts, not candidate profiles).
export const ADMIN_USERS: AdminUser[] = [
  { id: "u1", name: "Ananya Sharma", email: "ananya.sharma@nimbus.io", role: "Admin", status: "Active", jobs: 0, lastActive: "2 hours ago" },
  { id: "u2", name: "Rahul Verma", email: "rahul.verma@nimbus.io", role: "Recruiter", status: "Active", jobs: 0, lastActive: "5 hours ago" },
  { id: "u3", name: "Priya Iyer", email: "priya.iyer@nimbus.io", role: "Recruiter", status: "Active", jobs: 0, lastActive: "1 day ago" },
  { id: "u4", name: "Karan Singh", email: "karan.singh@nimbus.io", role: "Hiring Manager", status: "Invited", jobs: 0, lastActive: "—" },
  { id: "u5", name: "Farah Khan", email: "farah.khan@nimbus.io", role: "Recruiter", status: "Suspended", jobs: 0, lastActive: "12 days ago" },
];

function seedAllData(): AppData {
  const candidates: Record<string, Candidate[]> = {};
  SEED_JOBS.forEach((job) => {
    candidates[job.id] = []; // no fabricated candidates — upload real resumes
  });
  const data: AppData = {
    jobs: SEED_JOBS,
    candidates,
    logs: [],
    weights: { ...DEFAULT_WEIGHTS },
    version: STORE_VERSION,
  };
  saveData(data);
  return data;
}

// ─── CRUD Helpers (pure — return new data, caller persists) ─────

export function addJobToData(data: AppData, job: JobDescription, cands: Candidate[]): AppData {
  const next: AppData = {
    ...data,
    jobs: [job, ...data.jobs],
    candidates: { ...data.candidates, [job.id]: cands },
  };
  saveData(next);
  return next;
}

export function addCandidatesToJob(data: AppData, jobId: string, cands: Candidate[]): AppData {
  const existing = data.candidates[jobId] ?? [];
  const merged = [...existing, ...cands];
  const next: AppData = {
    ...data,
    candidates: { ...data.candidates, [jobId]: merged },
    jobs: data.jobs.map((j) => (j.id === jobId ? { ...j, candidateCount: merged.length, status: "ranked" } : j)),
  };
  saveData(next);
  return next;
}

export function updateWeightsInData(data: AppData, weights: ScoringWeights): AppData {
  const next: AppData = { ...data, weights };
  saveData(next);
  return next;
}

export function addLogToData(data: AppData, log: ActivityLog): AppData {
  const next: AppData = { ...data, logs: [log, ...data.logs].slice(0, 100) };
  saveData(next);
  return next;
}

export function resetStore(): AppData {
  localStorage.removeItem(DB_KEY);
  return seedAllData();
}
