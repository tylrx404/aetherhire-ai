import { createContext, useContext, useState, useMemo, useCallback, useEffect, type ReactNode } from "react";
import type { Candidate, JobDescription, ActivityLog } from "./types";
import type { ScoringWeights, AdminUser } from "./store";
import {
  DEFAULT_WEIGHTS, addJobToData, addLogToData, updateWeightsInData, loadData,
  ADMIN_USERS, type AppData,
} from "./store";
import { rankCandidates, scoreCandidate } from "./ai";

interface JobContextValue {
  jobs: JobDescription[];
  selectedJobId: string;
  setSelectedJobId: (id: string) => void;
  selectedJob: JobDescription | undefined;
  rankedCandidates: Candidate[];
  allCandidatesByJob: Record<string, Candidate[]>;
  getCandidate: (jobId: string, candidateId: string) => Candidate | undefined;
  addJobWithCandidates: (
    job: Omit<JobDescription, "id" | "createdAt" | "candidateCount" | "status">,
    candidates: Candidate[]
  ) => JobDescription;
  logs: ActivityLog[];
  adminUsers: AdminUser[];
  weights: ScoringWeights;
  setWeights: (w: ScoringWeights) => void;
}

const JobContext = createContext<JobContextValue | undefined>(undefined);

function persist(data: AppData) {
  try {
    localStorage.setItem("aetherhire_persistent_v1", JSON.stringify(data));
  } catch (e) {
    console.warn("Persist failed:", e);
  }
}

export function JobProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadData());
  const [selectedJobId, setSelectedJobId] = useState<string>(() => {
    const d = loadData();
    return d.jobs[0]?.id ?? "";
  });
  const [weights, setWeightsState] = useState<ScoringWeights>(() => loadData().weights ?? DEFAULT_WEIGHTS);

  // Keep localStorage in sync
  useEffect(() => {
    persist(data);
  }, [data]);

  const selectedJob = useMemo(
    () => data.jobs.find((j) => j.id === selectedJobId),
    [data.jobs, selectedJobId]
  );

  const rankedCandidates = useMemo(() => {
    if (!selectedJob) return [];
    const candidates = data.candidates[selectedJobId] ?? [];
    return rankCandidates(selectedJob, candidates, weights);
  }, [selectedJob, data.candidates, selectedJobId, weights]);

  const getCandidate = useCallback(
    (jobId: string, candidateId: string) => {
      const job = data.jobs.find((j) => j.id === jobId);
      if (!job) return undefined;
      const candidates = data.candidates[jobId] ?? [];
      const ranked = rankCandidates(job, candidates, weights);
      return ranked.find((c) => c.id === candidateId);
    },
    [data, weights]
  );

  const addJobWithCandidates = useCallback(
    (
      jobDraft: Omit<JobDescription, "id" | "createdAt" | "candidateCount" | "status">,
      rawCandidates: Candidate[]
    ) => {
      const id = `job-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newJob: JobDescription = {
        ...jobDraft,
        id,
        createdAt: new Date().toISOString(),
        candidateCount: rawCandidates.length,
        status: "ranked",
      };
      const scored = rawCandidates.map((c, i) => {
        const candidate: Candidate = { ...c, id: `${id}-cand-${i + 1}`, jobId: id };
        return scoreCandidate(newJob, candidate, weights);
      });
      scored.sort((a, b) => (b.finalScore ?? 0) - (a.finalScore ?? 0));
      scored.forEach((c, i) => (c.rank = i + 1));

      setData((prev) => {
        const withJob = addJobToData(prev, newJob, scored);
        return addLogToData(withJob, {
          id: `log-${Date.now()}`,
          actor: "You",
          action: "uploaded & ranked",
          target: `${newJob.title} (${scored.length} resumes)`,
          timestamp: new Date().toISOString(),
          type: "upload",
        });
      });
      setSelectedJobId(id);
      return newJob;
    },
    [weights]
  );

  const setWeights = useCallback((w: ScoringWeights) => {
    setWeightsState(w);
    setData((prev) => updateWeightsInData(prev, w));
  }, []);

  const value: JobContextValue = {
    jobs: data.jobs,
    selectedJobId,
    setSelectedJobId,
    selectedJob,
    rankedCandidates,
    allCandidatesByJob: data.candidates,
    getCandidate,
    addJobWithCandidates,
    logs: data.logs,
    adminUsers: ADMIN_USERS,
    weights,
    setWeights,
  };

  return <JobContext.Provider value={value}>{children}</JobContext.Provider>;
}

export function useJobs() {
  const ctx = useContext(JobContext);
  if (!ctx) throw new Error("useJobs must be used within JobProvider");
  return ctx;
}
