import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Download, FileSpreadsheet, FileText, ArrowUpDown, ChevronRight, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "../../components/layout/DashboardShell";
import { Card, Badge, Button, Input, Select, Avatar, ScoreRing } from "../../components/ui";
import { useJobs } from "../../lib/jobContext";
import { exportCsv, exportExcel, exportPdf } from "../../lib/export";
import type { Candidate } from "../../lib/types";

type SortKey = "rank" | "name" | "experience" | "score";

const CONFIDENCE_VARIANT: Record<string, any> = {
  "Strong Fit": "success",
  "Good Fit": "info",
  "Moderate Fit": "warning",
  "Weak Fit": "danger",
};

export default function RankingPage() {
  const { jobs, selectedJobId, setSelectedJobId, selectedJob, rankedCandidates } = useJobs();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [confidenceFilter, setConfidenceFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    let list = rankedCandidates.filter((c) => {
      const matchesQuery =
        query.trim() === "" ||
        c.name.toLowerCase().includes(query.toLowerCase()) ||
        c.skills.some((s) => s.toLowerCase().includes(query.toLowerCase()));
      const matchesConfidence = confidenceFilter === "all" || c.hiringConfidence === confidenceFilter;
      return matchesQuery && matchesConfidence;
    });

    const sorters: Record<SortKey, (c: Candidate) => number | string> = {
      rank: (c) => c.rank ?? 0,
      name: (c) => c.name,
      experience: (c) => c.yearsExperience,
      score: (c) => c.finalScore ?? 0,
    };
    list = [...list].sort((a, b) => {
      const av = sorters[sortKey](a);
      const bv = sorters[sortKey](b);
      const cmp = typeof av === "string" ? av.localeCompare(bv as string) : (av as number) - (bv as number);
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [rankedCandidates, query, confidenceFilter, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((a) => !a);
    else {
      setSortKey(key);
      setSortAsc(key === "name");
    }
  };

  const handleExport = (type: "csv" | "excel" | "pdf") => {
    if (!selectedJob) return;
    if (type === "csv") exportCsv(selectedJob, filtered);
    if (type === "excel") exportExcel(selectedJob, filtered);
    if (type === "pdf") exportPdf(selectedJob, filtered);
    toast.success(`Exported ${filtered.length} candidates as ${type.toUpperCase()}`);
  };

  return (
    <DashboardShell title="Candidate Ranking" subtitle="AI-ranked, explainable, and export-ready.">
      <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="max-w-xs flex-1">
          <Select value={selectedJobId} onChange={setSelectedJobId} options={jobs.map((j) => ({ value: j.id, label: j.title }))} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
            <Input className="w-56 pl-9" placeholder="Search name or skill..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <Select
            value={confidenceFilter}
            onChange={setConfidenceFilter}
            className="w-44"
            options={[
              { value: "all", label: "All confidence tiers" },
              { value: "Strong Fit", label: "Strong Fit" },
              { value: "Good Fit", label: "Good Fit" },
              { value: "Moderate Fit", label: "Moderate Fit" },
              { value: "Weak Fit", label: "Weak Fit" },
            ]}
          />
          <Button variant="outline" size="sm" onClick={() => handleExport("csv")}>
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("excel")}>
            <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("pdf")}>
            <FileText className="h-3.5 w-3.5" /> PDF
          </Button>
        </div>
      </div>

      {selectedJob && (
        <Card className="mb-5 flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h3 className="text-sm font-semibold text-white">{selectedJob.title}</h3>
            <p className="text-xs text-white/40">
              {selectedJob.company} · {selectedJob.location} · Min {selectedJob.minExperience} yrs experience
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {selectedJob.mustHaveSkills.map((s) => (
              <Badge key={s} variant="info">{s}</Badge>
            ))}
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-white/35">
                <th className="cursor-pointer px-5 py-3" onClick={() => toggleSort("rank")}>
                  <div className="flex items-center gap-1">Rank <ArrowUpDown className="h-3 w-3" /></div>
                </th>
                <th className="cursor-pointer px-5 py-3" onClick={() => toggleSort("name")}>
                  <div className="flex items-center gap-1">Candidate <ArrowUpDown className="h-3 w-3" /></div>
                </th>
                <th className="px-5 py-3">Matched Skills</th>
                <th className="cursor-pointer px-5 py-3" onClick={() => toggleSort("experience")}>
                  <div className="flex items-center gap-1">Experience <ArrowUpDown className="h-3 w-3" /></div>
                </th>
                <th className="px-5 py-3">Confidence</th>
                <th className="cursor-pointer px-5 py-3" onClick={() => toggleSort("score")}>
                  <div className="flex items-center gap-1">Score <ArrowUpDown className="h-3 w-3" /></div>
                </th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => navigate(`/dashboard/candidates/${selectedJobId}/${c.id}`)}
                  className="cursor-pointer border-b border-white/5 transition-colors hover:bg-white/[0.04]"
                >
                  <td className="px-5 py-3.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/5 text-xs font-bold text-white/70">
                      {c.rank}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar seed={c.avatarSeed} name={c.name} className="h-8 w-8 text-xs" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">{c.name || "Not Available"}</p>
                        <p className="truncate text-xs text-white/40">{c.location || "Not Available"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex max-w-[220px] flex-wrap gap-1">
                      {(c.matchedSkills ?? []).slice(0, 3).map((s) => (
                        <Badge key={s} className="text-[10px]">{s}</Badge>
                      ))}
                      {(c.matchedSkills?.length ?? 0) > 3 && <Badge className="text-[10px]">+{(c.matchedSkills!.length - 3)}</Badge>}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-white/70">{c.yearsExperience} yrs</td>
                  <td className="px-5 py-3.5">
                    <Badge variant={CONFIDENCE_VARIANT[c.hiringConfidence ?? ""]}>{c.hiringConfidence}</Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <ScoreRing value={c.finalScore ?? 0} size={36} strokeWidth={4} />
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-white/20">
                    <ChevronRight className="h-4 w-4" />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center text-sm text-white/30">
                    <SlidersHorizontal className="mx-auto mb-3 h-6 w-6" />
                    No candidates match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </DashboardShell>
  );
}
