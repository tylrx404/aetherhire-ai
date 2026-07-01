/**
 * AetherHire API Client
 * ======================
 * Talks to the FastAPI backend when available. Falls back to the
 * localStorage-backed persistent store (see store.ts) for standalone /
 * sandbox operation. All calls use the same TypeScript types so the
 * UI never needs to know which data source is in use.
 */

import type { Candidate, JobDescription, ActivityLog } from "./types";
import type { ScoringWeights, AdminUser } from "./store";
import {
  loadData, saveData, addJobToData, addLogToData, updateWeightsInData, DEFAULT_WEIGHTS, ADMIN_USERS,
  type AppData,
} from "./store";
import { rankCandidates, scoreCandidate } from "./ai";
import type { ParsedResume } from "./parsers";

const API_BASE = "/api";

// ── Backend availability detection ────────────────────────────
let backendAvailable: boolean | null = null;
async function backendIsAvailable(): Promise<boolean> {
  if (backendAvailable !== null) return backendAvailable;
  try {
    const resp = await fetch(`${API_BASE}/health`, { method: "GET" });
    backendAvailable = resp.ok;
  } catch {
    backendAvailable = false;
  }
  return backendAvailable;
}

function getToken(): string | null {
  return localStorage.getItem("aetherhire.jwt");
}

async function authHeaders(): Promise<HeadersInit> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ── Jobs ──────────────────────────────────────────────────────

export async function listJobs(): Promise<JobDescription[]> {
  if (await backendIsAvailable()) {
    const resp = await fetch(`${API_BASE}/jobs`, { headers: await authHeaders() });
    if (!resp.ok) throw new Error("Failed to fetch jobs");
    return resp.json();
  }
  const data = loadData();
  return data.jobs.map((j) => ({ ...j, candidateCount: (data.candidates[j.id] ?? []).length }));
}

export async function createJobFromParsed(
  job: Omit<JobDescription, "id" | "createdAt" | "candidateCount" | "status">,
  resumes: ParsedResume[]
): Promise<JobDescription> {
  // Upload to backend if available
  if (await backendIsAvailable()) {
    try {
      // 1. Create job
      const createResp = await fetch(`${API_BASE}/jobs`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify(job),
      });
      if (!createResp.ok) throw new Error("Failed to create job");
      const createdJob = await createResp.json();

      // 2. Upload each resume as a File (backend parses)
      const form = new FormData();
      for (const r of resumes) {
        // Rebuild a File from the text content
        const blob = new Blob([r.resumeText], { type: "text/plain" });
        form.append("files", blob, r.filename || "resume.txt");
      }
      await fetch(`${API_BASE}/jobs/${createdJob.id}/upload-resumes`, {
        method: "POST",
        headers: await authHeaders(),
        body: form,
      });
      return createdJob;
    } catch (e) {
      console.warn("Backend create failed, falling back to local store:", e);
    }
  }

  // Fallback: persist locally + score locally
  const data = loadData();
  const jobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const newJob: JobDescription = {
    ...job,
    id: jobId,
    createdAt: new Date().toISOString(),
    candidateCount: resumes.length,
    status: "ranked",
  };

  // Convert parsed resumes into candidates and score
  const candidates: Candidate[] = resumes.map((r, i) => {
    const id = `${jobId}-cand-${i + 1}`;
    const base: Candidate = {
      id,
      jobId,
      name: r.name,
      email: r.email,
      phone: r.phone,
      location: r.location,
      linkedin: r.linkedin,
      github: r.github,
      currentRole: r.currentRole,
      avatarSeed: (r.name || r.email || r.filename).toLowerCase().replace(/\s+/g, "-"),
      headline: r.headline,
      yearsExperience: r.yearsExperience,
      skills: r.skills,
      projects: r.projects,
      experience: r.experience,
      education: r.education,
      certifications: r.certifications,
      resumeText: r.resumeText,
      appliedAt: new Date().toISOString(),
    };
    return scoreCandidate(newJob, base, data.weights || DEFAULT_WEIGHTS);
  });

  // Re-sort and rank
  candidates.sort((a, b) => (b.finalScore ?? 0) - (a.finalScore ?? 0));
  candidates.forEach((c, i) => (c.rank = i + 1));

  const updated = addJobToData(data, newJob, candidates);
  addLogToData(updated, {
    id: `log-${Date.now()}`,
    actor: "You",
    action: "uploaded & ranked",
    target: `${newJob.title} (${resumes.length} resumes)`,
    timestamp: new Date().toISOString(),
    type: "upload",
  });

  return { ...newJob, candidateCount: resumes.length };
}

export async function listCandidates(jobId: string): Promise<Candidate[]> {
  if (await backendIsAvailable()) {
    const resp = await fetch(`${API_BASE}/candidates/job/${jobId}`, { headers: await authHeaders() });
    if (resp.ok) return resp.json();
  }
  const data = loadData();
  const job = data.jobs.find((j) => j.id === jobId);
  if (!job) return [];
  return rankCandidates(job, data.candidates[jobId] ?? [], data.weights || DEFAULT_WEIGHTS);
}

export async function getCandidate(jobId: string, candidateId: string): Promise<Candidate | undefined> {
  if (await backendIsAvailable()) {
    const resp = await fetch(`${API_BASE}/candidates/${candidateId}`, { headers: await authHeaders() });
    if (resp.ok) return resp.json();
  }
  const data = loadData();
  const job = data.jobs.find((j) => j.id === jobId);
  if (!job) return undefined;
  const ranked = rankCandidates(job, data.candidates[jobId] ?? [], data.weights || DEFAULT_WEIGHTS);
  return ranked.find((c) => c.id === candidateId);
}

// ── Weights ───────────────────────────────────────────────────

export async function getWeights(): Promise<ScoringWeights> {
  if (await backendIsAvailable()) {
    try {
      const resp = await fetch(`${API_BASE}/auth/settings`, { headers: await authHeaders() });
      if (resp.ok) {
        const data = await resp.json();
        return {
          semantic: data.weights.semantic,
          skill: data.weights.skill,
          experience: data.weights.experience,
          projects: data.weights.projects,
          education: data.weights.education,
          certifications: data.weights.certifications,
          careerGrowth: data.weights.career_growth,
        };
      }
    } catch { /* fall through */ }
  }
  return loadData().weights;
}

export async function saveWeights(w: ScoringWeights): Promise<ScoringWeights> {
  if (await backendIsAvailable()) {
    try {
      await fetch(`${API_BASE}/auth/settings/weights`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({
          semantic: w.semantic,
          skill: w.skill,
          experience: w.experience,
          projects: w.projects,
          education: w.education,
          certifications: w.certifications,
          career_growth: w.careerGrowth,
        }),
      });
    } catch { /* fall through */ }
  }
  const data = loadData();
  updateWeightsInData(data, w);
  return w;
}

// ── Logs ──────────────────────────────────────────────────────

export async function listLogs(): Promise<ActivityLog[]> {
  if (await backendIsAvailable()) {
    try {
      const resp = await fetch(`${API_BASE}/analytics/logs`, { headers: await authHeaders() });
      if (resp.ok) return resp.json();
    } catch { /* fall through */ }
  }
  return loadData().logs;
}

// ── Stats ─────────────────────────────────────────────────────

export async function getDashboardStats() {
  if (await backendIsAvailable()) {
    try {
      const resp = await fetch(`${API_BASE}/analytics/dashboard`, { headers: await authHeaders() });
      if (resp.ok) return resp.json();
    } catch { /* fall through */ }
  }
  const data = loadData();
  const allCandidates = Object.values(data.candidates).flat();
  const avgScore =
    allCandidates.reduce((a, c) => {
      const s = c.finalScore ?? 0;
      return a + s;
    }, 0) / Math.max(1, allCandidates.filter((c) => c.finalScore).length);
  const strongFit = allCandidates.filter((c) => c.hiringConfidence === "Strong Fit").length;
  const confidenceDist: Record<string, number> = {};
  allCandidates.forEach((c) => {
    if (c.hiringConfidence) confidenceDist[c.hiringConfidence] = (confidenceDist[c.hiringConfidence] ?? 0) + 1;
  });
  return {
    total_candidates: allCandidates.length,
    active_jobs: data.jobs.filter((j) => j.status !== "draft").length,
    avg_score: Math.round(avgScore * 10) / 10,
    strong_fit_count: strongFit,
    confidence_distribution: confidenceDist,
    score_distribution: allCandidates
      .slice()
      .sort((a, b) => (b.finalScore ?? 0) - (a.finalScore ?? 0))
      .slice(0, 12)
      .map((c) => ({ name: c.name.split(" ")[0], score: Math.round(c.finalScore ?? 0) })),
    weekly_trend: [],
  };
}

// ── Admin users ───────────────────────────────────────────────

export async function listAdminUsers(): Promise<AdminUser[]> {
  if (await backendIsAvailable()) {
    try {
      const resp = await fetch(`${API_BASE}/admin/users`, { headers: await authHeaders() });
      if (resp.ok) return resp.json();
    } catch { /* fall through */ }
  }
  return ADMIN_USERS;
}

// ── Direct store access (for pages that need synchronous data) ─

export function getStore(): AppData {
  return loadData();
}

export function saveStore(data: AppData): void {
  saveData(data);
}

export function resetBackendFlag(): void {
  backendAvailable = null;
}
