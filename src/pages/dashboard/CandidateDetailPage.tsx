import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  GraduationCap,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  AlertTriangle,
  MessageCircleQuestion,
  Download,
  Rocket,
  Calendar,
  Link2,
  Award,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "../../components/layout/DashboardShell";
import { Card, Badge, Button, Avatar, ScoreRing, Progress, Separator } from "../../components/ui";
import { ScoreRadarChart } from "../../components/charts/Charts";
import { useJobs } from "../../lib/jobContext";
import { exportPdf } from "../../lib/export";

const CONFIDENCE_VARIANT: Record<string, any> = {
  "Strong Fit": "success",
  "Good Fit": "info",
  "Moderate Fit": "warning",
  "Weak Fit": "danger",
};

const NA = "Not Available";
/** Return the value if it is a non-empty clean string, otherwise "Not Available". */
function na(v?: string | null): string {
  if (!v) return NA;
  const t = v.trim();
  return t.length ? t : NA;
}

export default function CandidateDetailPage() {
  const { jobId = "", candidateId = "" } = useParams();
  const { jobs, getCandidate } = useJobs();
  const navigate = useNavigate();

  const job = jobs.find((j) => j.id === jobId);
  const candidate = getCandidate(jobId, candidateId);

  if (!job || !candidate) {
    return (
      <DashboardShell title="Candidate not found">
        <Card className="p-10 text-center text-white/50">This candidate could not be located.</Card>
      </DashboardShell>
    );
  }

  const radarData = [
    { subject: "Semantic Fit", score: candidate.semanticScore ?? 0 },
    { subject: "Skills", score: candidate.skillScore ?? 0 },
    { subject: "Experience", score: candidate.experienceScore ?? 0 },
    { subject: "Projects", score: candidate.projectScore ?? 0 },
    { subject: "Education", score: candidate.educationScore ?? 0 },
    { subject: "Career Growth", score: candidate.careerGrowthScore ?? 0 },
  ];

  return (
    <DashboardShell title="Candidate Profile" subtitle={`${job.title} · Rank #${candidate.rank}`}>
      <button onClick={() => navigate(-1)} className="mb-5 flex items-center gap-2 text-sm text-white/50 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back to ranking
      </button>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: profile summary */}
        <div className="space-y-6 lg:col-span-1">
          <Card className="p-6 text-center">
            <Avatar seed={candidate.avatarSeed || candidate.name || "candidate"} name={candidate.name || "?"} className="mx-auto h-16 w-16 text-lg" />
            <h2 className="mt-4 text-lg font-bold text-white">{na(candidate.name)}</h2>
            <p className="text-sm text-white/45">{na(candidate.currentRole || candidate.headline)}</p>
            <div className="mt-3 flex items-center justify-center gap-1 text-xs text-white/40">
              <MapPin className="h-3.5 w-3.5" /> {na(candidate.location)}
            </div>
            <div className="mt-4 flex justify-center">
              <Badge variant={CONFIDENCE_VARIANT[candidate.hiringConfidence ?? ""]} className="text-sm">
                {candidate.hiringConfidence}
              </Badge>
            </div>
            <Separator className="my-5" />
            <div className="flex items-center justify-center gap-6">
              <div className="text-center">
                <ScoreRing value={candidate.finalScore ?? 0} size={72} strokeWidth={6} />
                <p className="mt-1.5 text-xs text-white/40">Overall Score</p>
              </div>
              <div className="text-center">
                <ScoreRing value={candidate.interviewReadiness ?? 0} size={72} strokeWidth={6} />
                <p className="mt-1.5 text-xs text-white/40">Interview Readiness</p>
              </div>
            </div>
            <div className="mt-6 space-y-2 text-left text-sm">
              <div className="flex items-center gap-2 text-white/60">
                <Mail className="h-3.5 w-3.5 shrink-0 text-white/30" /> <span className="truncate">{na(candidate.email)}</span>
              </div>
              <div className="flex items-center gap-2 text-white/60">
                <Phone className="h-3.5 w-3.5 shrink-0 text-white/30" /> <span className="truncate">{na(candidate.phone)}</span>
              </div>
              <div className="flex items-center gap-2 text-white/60">
                <Link2 className="h-3.5 w-3.5 shrink-0 text-white/30" />
                {candidate.linkedin ? (
                  <a href={candidate.linkedin.startsWith("http") ? candidate.linkedin : `https://${candidate.linkedin}`} target="_blank" rel="noreferrer" className="truncate hover:text-violet-300">
                    {candidate.linkedin.replace(/^https?:\/\/(www\.)?/, "")}
                  </a>
                ) : (
                  <span className="truncate">{NA}</span>
                )}
              </div>
              <div className="flex items-center gap-2 text-white/60">
                <Link2 className="h-3.5 w-3.5 shrink-0 text-white/30" />
                {candidate.github ? (
                  <a href={candidate.github.startsWith("http") ? candidate.github : `https://${candidate.github}`} target="_blank" rel="noreferrer" className="truncate hover:text-violet-300">
                    {candidate.github.replace(/^https?:\/\/(www\.)?/, "")}
                  </a>
                ) : (
                  <span className="truncate">{NA}</span>
                )}
              </div>
              <div className="flex items-center gap-2 text-white/60">
                <Briefcase className="h-3.5 w-3.5 shrink-0 text-white/30" /> {candidate.yearsExperience > 0 ? `${candidate.yearsExperience} years experience` : NA}
              </div>
              <div className="flex items-center gap-2 text-white/60">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-white/30" /> Applied {new Date(candidate.appliedAt).toLocaleDateString()}
              </div>
            </div>
            <Button className="mt-6 w-full" variant="secondary" onClick={() => { exportPdf(job, [candidate]); toast.success("Candidate report exported as PDF"); }}>
              <Download className="h-4 w-4" /> Export report
            </Button>
          </Card>

          <Card className="p-6">
            <h3 className="mb-4 text-sm font-semibold text-white">Skills</h3>
            {candidate.skills.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {candidate.skills.map((s) => {
                  const matched = candidate.matchedSkills?.some((m) => m.toLowerCase() === s.toLowerCase());
                  return (
                    <Badge key={s} variant={matched ? "success" : "default"}>
                      {s}
                    </Badge>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-white/40">{NA}</p>
            )}
          </Card>

          <Card className="p-6">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
              <GraduationCap className="h-4 w-4 text-violet-300" /> Education
            </h3>
            {candidate.education.length > 0 ? (
              <div className="space-y-3">
                {candidate.education.map((e, i) => (
                  <div key={i} className="text-sm">
                    <p className="font-medium text-white">{na(e.degree || e.school)}</p>
                    <p className="text-xs text-white/40">
                      {[e.degree ? e.school : "", e.year].filter(Boolean).join(" · ") || NA}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-white/40">{NA}</p>
            )}
          </Card>

          <Card className="p-6">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
              <Award className="h-4 w-4 text-violet-300" /> Certifications
            </h3>
            {candidate.certifications && candidate.certifications.length > 0 ? (
              <ul className="space-y-2">
                {candidate.certifications.map((c, i) => (
                  <li key={i} className="flex gap-2 text-sm text-white/60">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                    {c}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-white/40">{NA}</p>
            )}
          </Card>
        </div>

        {/* Right: AI insights */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-300" />
              <h3 className="text-sm font-semibold text-white">AI Summary</h3>
            </div>
            <p className="text-sm leading-relaxed text-white/65">{na(candidate.aiSummary)}</p>
          </Card>

          <Card className="p-6">
            <h3 className="mb-4 text-sm font-semibold text-white">Score Breakdown</h3>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <ScoreRadarChart data={radarData} />
              <div className="space-y-4">
                {radarData.map((r) => (
                  <div key={r.subject}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-white/60">{r.subject}</span>
                      <span className="font-medium text-white/80">{r.score.toFixed(0)}</span>
                    </div>
                    <Progress value={r.score} />
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="p-6">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                <ThumbsUp className="h-4 w-4 text-emerald-400" /> Strengths
              </h3>
              <ul className="space-y-2.5">
                {(candidate.strengths ?? []).map((s, i) => (
                  <li key={i} className="flex gap-2 text-sm text-white/60">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                    {s}
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-6">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                <ThumbsDown className="h-4 w-4 text-red-400" /> Weaknesses
              </h3>
              <ul className="space-y-2.5">
                {(candidate.weaknesses ?? []).length > 0 ? (
                  candidate.weaknesses!.map((s, i) => (
                    <li key={i} className="flex gap-2 text-sm text-white/60">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
                      {s}
                    </li>
                  ))
                ) : (
                  <li className="text-sm text-white/40">No significant weaknesses detected.</li>
                )}
              </ul>
            </Card>
          </div>

          <Card className="p-6">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
              <AlertTriangle className="h-4 w-4 text-amber-400" /> Missing Skills & Recommendations
            </h3>
            <div className="mb-4 flex flex-wrap gap-1.5">
              {(candidate.missingSkills ?? []).length > 0 ? (
                candidate.missingSkills!.map((s) => (
                  <Badge key={s} variant="danger">{s}</Badge>
                ))
              ) : (
                <span className="text-sm text-white/40">No critical skill gaps found.</span>
              )}
            </div>
            <Separator className="my-4" />
            <ul className="space-y-2.5">
              {(candidate.recommendations ?? []).map((r, i) => (
                <li key={i} className="flex gap-2 text-sm text-white/60">
                  <Rocket className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" />
                  {r}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-6">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
              <MessageCircleQuestion className="h-4 w-4 text-sky-300" /> AI-Generated Interview Questions
            </h3>
            <ol className="space-y-3">
              {(candidate.interviewQuestions ?? []).map((q, i) => (
                <li key={i} className="flex gap-3 rounded-xl bg-white/5 p-3.5 text-sm text-white/70">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-300">
                    {i + 1}
                  </span>
                  {q}
                </li>
              ))}
            </ol>
          </Card>

          <Card className="p-6">
            <h3 className="mb-4 text-sm font-semibold text-white">Career Timeline</h3>
            {candidate.experience.length > 0 ? (
              <div className="space-y-6 border-l-2 border-white/10 pl-6">
                {candidate.experience.map((e, i) => (
                  <div key={i} className="relative">
                    <span className="absolute -left-[29px] top-1 h-3 w-3 rounded-full border-2 border-[#05050a] bg-violet-400" />
                    <p className="text-sm font-semibold text-white">
                      {na(e.title || e.company)}
                      {e.title && e.company ? <span className="font-normal text-white/40"> · {e.company}</span> : null}
                    </p>
                    {(e.start || e.end) && (
                      <p className="text-xs text-white/35">{[e.start, e.end].filter(Boolean).join(" — ")}</p>
                    )}
                    <ul className="mt-2 space-y-1">
                      {e.bullets.slice(0, 3).map((b, bi) => (
                        <li key={bi} className="text-xs text-white/50">• {b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-white/40">{NA}</p>
            )}
          </Card>

          <Card className="p-6">
            <h3 className="mb-4 text-sm font-semibold text-white">Projects</h3>
            {candidate.projects.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {candidate.projects.map((p, i) => (
                  <div key={i} className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-sm font-semibold text-white">{na(p.name || p.description.slice(0, 40))}</p>
                    {p.description && <p className="mt-1 text-xs text-white/45">{p.description}</p>}
                    {p.tech.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {p.tech.map((t) => (
                          <Badge key={t} className="text-[10px]">{t}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-white/40">{NA}</p>
            )}
          </Card>

          <Card className="p-6">
            <h3 className="mb-3 text-sm font-semibold text-white">Resume Preview (Parsed Text)</h3>
            <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl bg-black/30 p-4 font-mono text-xs leading-relaxed text-white/50">
              {candidate.resumeText ? candidate.resumeText : NA}
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-8 text-center">
        <Link to="/dashboard/ranking" className="text-sm text-violet-300 hover:text-violet-200">
          ← Back to full ranking table
        </Link>
      </div>
    </DashboardShell>
  );
}
