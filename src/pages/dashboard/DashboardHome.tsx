import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Users, Briefcase, TrendingUp, Clock, ArrowUpRight, UploadCloud, ListOrdered, Sparkles } from "lucide-react";
import { DashboardShell } from "../../components/layout/DashboardShell";
import { Card, Badge, Button, Avatar, Select } from "../../components/ui";
import { ApplicationTrendChart } from "../../components/charts/Charts";
import { useJobs } from "../../lib/jobContext";
import { useAuth } from "../../lib/auth";
import type { Candidate } from "../../lib/types";

const ACTIVITY_COLORS: Record<string, string> = {
  upload: "info",
  rank: "default",
  export: "warning",
  auth: "success",
  system: "default",
  ai: "info",
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function buildTrend(allCandidates: Candidate[]) {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(now.getDate() + mondayOffset);

  const counts = Array.from({ length: 7 }, () => ({ applications: 0, ranked: 0 }));
  for (const c of allCandidates) {
    const applied = new Date(c.appliedAt);
    const daysSinceMonday = Math.floor((applied.getTime() - monday.getTime()) / (1000 * 60 * 60 * 24));
    if (daysSinceMonday >= 0 && daysSinceMonday < 7) {
      counts[daysSinceMonday].applications += 1;
      if (c.finalScore != null) counts[daysSinceMonday].ranked += 1;
    }
  }
  return counts.map((c, i) => ({ day: DAYS[i], ...c }));
}

export default function DashboardHome() {
  const { jobs, selectedJobId, setSelectedJobId, selectedJob, rankedCandidates, allCandidatesByJob, logs } = useJobs();
  const { user } = useAuth();
  const navigate = useNavigate();

  const allCandidates = useMemo(
    () => Object.values(allCandidatesByJob).flat(),
    [allCandidatesByJob]
  );

  const totalCandidatesAllJobs = allCandidates.length;
  const activeJobs = jobs.filter((j) => j.status !== "draft").length;
  const globalAvgScore = useMemo(() => {
    const scored = allCandidates.filter((c) => c.finalScore != null);
    if (!scored.length) return "0";
    return (scored.reduce((a, c) => a + (c.finalScore ?? 0), 0) / scored.length).toFixed(1);
  }, [allCandidates]);
  const globalStrongFit = allCandidates.filter((c) => c.hiringConfidence === "Strong Fit").length;

  const strongFit = rankedCandidates.filter((c) => c.hiringConfidence === "Strong Fit").length;
  const avgScore = rankedCandidates.length
    ? (rankedCandidates.reduce((a, c) => a + (c.finalScore ?? 0), 0) / rankedCandidates.length).toFixed(1)
    : globalAvgScore;

  const trendData = useMemo(() => buildTrend(allCandidates), [allCandidates]);

  const stats = [
    { icon: Users, label: "Total candidates", value: totalCandidatesAllJobs, delta: `${rankedCandidates.length} in selected job`, color: "from-violet-500/20 to-violet-500/5" },
    { icon: Briefcase, label: "Active requisitions", value: activeJobs, delta: `${jobs.length} total`, color: "from-sky-500/20 to-sky-500/5" },
    { icon: TrendingUp, label: "Avg. match score", value: `${avgScore}%`, delta: `Platform avg: ${globalAvgScore}%`, color: "from-emerald-500/20 to-emerald-500/5" },
    { icon: Clock, label: "Strong-fit candidates", value: selectedJobId ? strongFit : globalStrongFit, delta: "Fast-track ready", color: "from-amber-500/20 to-amber-500/5" },
  ];

  return (
    <DashboardShell title={`Welcome back, ${user?.name?.split(" ")[0]}`} subtitle="Here's what's happening across your requisitions today.">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xs">
          <Select
            value={selectedJobId}
            onChange={setSelectedJobId}
            options={jobs.map((j) => ({ value: j.id, label: j.title }))}
          />
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => navigate("/dashboard/upload")}>
            <UploadCloud className="h-4 w-4" /> Upload new batch
          </Button>
          <Button onClick={() => navigate("/dashboard/ranking")}>
            <ListOrdered className="h-4 w-4" /> View rankings
          </Button>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="p-5">
              <div className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${s.color} text-white ring-1 ring-white/10`}>
                <s.icon className="h-5 w-5" />
              </div>
              <p className="text-2xl font-bold text-white">{s.value}</p>
              <p className="mt-1 text-xs text-white/40">{s.label}</p>
              <p className="mt-2 flex items-center gap-1 text-xs text-emerald-300">
                <ArrowUpRight className="h-3 w-3" /> {s.delta}
              </p>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Application & Ranking Trend</h3>
              <p className="text-xs text-white/40">Last 7 days across all requisitions</p>
            </div>
            <Badge variant="success">Live</Badge>
          </div>
          <ApplicationTrendChart data={trendData} />
        </Card>

        <Card className="flex flex-col p-5">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-300" />
            <h3 className="text-sm font-semibold text-white">Recent Activity</h3>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto pr-1" style={{ maxHeight: 340 }}>
            {logs.map((log) => (
              <div key={log.id} className="flex items-start gap-3">
                <Avatar seed={log.actor} name={log.actor} className="h-7 w-7 shrink-0 text-[10px]" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-white/70">
                    <span className="font-medium text-white">{log.actor}</span> {log.action}{" "}
                    <span className="text-white/50">{log.target}</span>
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant={ACTIVITY_COLORS[log.type] as any} className="text-[10px]">{log.type}</Badge>
                    <span className="text-[10px] text-white/25">{new Date(log.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {selectedJob && (
        <Card className="mt-6 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white">{selectedJob.title}</h3>
              <p className="text-xs text-white/40">{selectedJob.company} · {selectedJob.location}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate("/dashboard/ranking")}>
              View full ranking <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {rankedCandidates.slice(0, 3).map((c) => (
              <div
                key={c.id}
                onClick={() => navigate(`/dashboard/candidates/${selectedJob.id}/${c.id}`)}
                className="card-hover cursor-pointer rounded-xl border border-white/10 bg-white/5 p-4"
              >
                <div className="flex items-center gap-3">
                  <Avatar seed={c.avatarSeed} name={c.name} className="h-9 w-9 text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">
                      #{c.rank} {c.name || "Not Available"}
                    </p>
                    <p className="truncate text-xs text-white/40">{c.currentRole || c.headline || "Not Available"}</p>
                  </div>
                  <span className="text-sm font-bold text-emerald-300">{c.finalScore?.toFixed(0)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </DashboardShell>
  );
}
