import { useMemo } from "react";
import { BarChart3, PieChart as PieIcon, Radar as RadarIcon, Grid3x3, TrendingUp } from "lucide-react";
import { DashboardShell } from "../../components/layout/DashboardShell";
import { Card, Select, Badge } from "../../components/ui";
import { ScoreRadarChart, ScoreBarChart, ConfidencePieChart, SkillHeatmap, ScoreTrendLine } from "../../components/charts/Charts";
import { useJobs } from "../../lib/jobContext";
import type { Candidate } from "../../lib/types";

export default function AnalyticsPage() {
  const { jobs, selectedJobId, setSelectedJobId, selectedJob, rankedCandidates } = useJobs();

  const confidenceData = useMemo(() => {
    const counts: Record<string, number> = {};
    rankedCandidates.forEach((c) => {
      const k = c.hiringConfidence ?? "Unknown";
      counts[k] = (counts[k] ?? 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [rankedCandidates]);

  const topCandidatesData = useMemo(
    () => rankedCandidates.slice(0, 8).map((c) => ({ name: c.name.split(" ")[0], score: Math.round(c.finalScore ?? 0) })),
    [rankedCandidates]
  );

  const avgRadar = useMemo(() => {
    const dims: { subject: string; key: keyof Candidate }[] = [
      { subject: "Semantic Fit", key: "semanticScore" },
      { subject: "Skills", key: "skillScore" },
      { subject: "Experience", key: "experienceScore" },
      { subject: "Projects", key: "projectScore" },
      { subject: "Education", key: "educationScore" },
      { subject: "Career Growth", key: "careerGrowthScore" },
    ];
    return dims.map((d) => ({
      subject: d.subject,
      score: rankedCandidates.length
        ? rankedCandidates.reduce((a, c) => a + ((c[d.key] as number) ?? 0), 0) / rankedCandidates.length
        : 0,
    }));
  }, [rankedCandidates]);

  const scoreDistribution = useMemo(
    () =>
      rankedCandidates
        .slice()
        .sort((a, b) => (b.finalScore ?? 0) - (a.finalScore ?? 0))
        .map((c) => ({ name: c.name.split(" ")[0], score: Math.round(c.finalScore ?? 0) })),
    [rankedCandidates]
  );

  const skillUniverse = useMemo(() => {
    const set = new Set<string>();
    (selectedJob ? [...selectedJob.mustHaveSkills, ...selectedJob.niceToHaveSkills] : []).forEach((s) => set.add(s));
    return Array.from(set).slice(0, 10);
  }, [selectedJob]);

  const heatmapCandidates = useMemo(
    () => rankedCandidates.slice(0, 10).map((c) => ({ name: c.name, skills: c.skills })),
    [rankedCandidates]
  );

  return (
    <DashboardShell title="Analytics" subtitle="Deep insights into your candidate pipeline.">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xs">
          <Select value={selectedJobId} onChange={setSelectedJobId} options={jobs.map((j) => ({ value: j.id, label: j.title }))} />
        </div>
        <Badge variant="info">{rankedCandidates.length} candidates analyzed</Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <PieIcon className="h-4 w-4 text-violet-300" />
            <h3 className="text-sm font-semibold text-white">Hiring Confidence Distribution</h3>
          </div>
          <ConfidencePieChart data={confidenceData} />
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-violet-300" />
            <h3 className="text-sm font-semibold text-white">Top 8 Candidates by Score</h3>
          </div>
          <ScoreBarChart data={topCandidatesData} />
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <RadarIcon className="h-4 w-4 text-violet-300" />
            <h3 className="text-sm font-semibold text-white">Average Scoring Dimensions</h3>
          </div>
          <ScoreRadarChart data={avgRadar} />
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-violet-300" />
            <h3 className="text-sm font-semibold text-white">Score Distribution (All Candidates)</h3>
          </div>
          <ScoreTrendLine data={scoreDistribution.slice(0, 12)} />
        </Card>

        <Card className="p-6 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Grid3x3 className="h-4 w-4 text-violet-300" />
            <h3 className="text-sm font-semibold text-white">Skill Coverage Heatmap (Top 10 Candidates)</h3>
          </div>
          <SkillHeatmap skills={skillUniverse} candidates={heatmapCandidates} />
          <div className="mt-4 flex items-center gap-4 text-xs text-white/40">
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-gradient-to-br from-violet-500 to-sky-500" /> Skill present
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-white/5" /> Skill gap
            </div>
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
