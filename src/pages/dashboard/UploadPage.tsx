import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UploadCloud, FileText, X, CheckCircle2, Loader2, ArrowRight, Sparkles, FileUp } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "../../components/layout/DashboardShell";
import { Card, Button, Input, Label, Textarea, Badge } from "../../components/ui";
import { useJobs } from "../../lib/jobContext";
import { PIPELINE_STAGES } from "../../lib/ai";
import { parseResumeFile, type ParsedResume } from "../../lib/parsers";
import type { Candidate } from "../../lib/types";

const DEFAULT_MUST = "React, TypeScript, Python, FastAPI, PostgreSQL";
const DEFAULT_NICE = "Docker, AWS, LangChain, Redis";
const DEFAULT_JD = `Senior Backend Engineer — Platform
We're hiring a Senior Backend Engineer to build resilient, high-throughput services powering our core platform. You'll work closely with product and ML teams to ship reliable APIs, own data models, and mentor junior engineers.

Requirements:
- 5+ years of experience building production backend systems
- Strong proficiency in Python, FastAPI or similar frameworks
- Deep experience with PostgreSQL, Redis, and REST APIs
- Experience designing distributed systems and microservices
- Mentorship and code review experience
- Bonus: experience with AI/ML infrastructure, embeddings, or vector databases
`;

type UploadedFile = { file: File; id: string; parsed?: ParsedResume; parsing?: boolean; error?: string };

export default function UploadPage() {
  const navigate = useNavigate();
  const { addJobWithCandidates } = useJobs();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("Senior Backend Engineer — Platform");
  const [company, setCompany] = useState("AetherHire Client: Vertex Fintech");
  const [location, setLocation] = useState("Bengaluru, India (Hybrid)");
  const [minExperience, setMinExperience] = useState(4);
  const [description, setDescription] = useState(DEFAULT_JD);
  const [mustHave, setMustHave] = useState(DEFAULT_MUST);
  const [niceHave, setNiceHave] = useState(DEFAULT_NICE);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [dragOver, setDragOver] = useState(false);

  const [running, setRunning] = useState(false);
  const [stageIndex, setStageIndex] = useState(-1);
  const [done, setDone] = useState(false);

  const addFiles = async (incoming: FileList | File[]) => {
    const fileArr = Array.from(incoming);
    const newEntries: UploadedFile[] = fileArr.map((f) => ({ file: f, id: `${f.name}-${f.size}-${Math.random().toString(36).slice(2, 6)}`, parsing: true }));
    setFiles((prev) => [...prev, ...newEntries]);
    // Parse each file asynchronously
    for (const entry of newEntries) {
      try {
        const parsed = await parseResumeFile(entry.file);
        setFiles((prev) => prev.map((f) => (f.id === entry.id ? { ...f, parsed, parsing: false } : f)));
      } catch (e: any) {
        setFiles((prev) => prev.map((f) => (f.id === entry.id ? { ...f, parsing: false, error: e?.message ?? "Parse error" } : f)));
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) void addFiles(e.target.files);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files) void addFiles(e.dataTransfer.files);
  };

  const removeFile = (id: string) => setFiles((prev) => prev.filter((f) => f.id !== id));

  const runPipeline = async () => {
    if (!title.trim() || !description.trim()) {
      toast.error("Please fill in the job title and description.");
      return;
    }
    const parsed = files.filter((f) => f.parsed && !f.error).map((f) => f.parsed!);
    if (parsed.length === 0) {
      toast.error("Upload at least one resume and wait for parsing to complete.");
      return;
    }

    setRunning(true);
    setDone(false);
    for (let i = 0; i < PIPELINE_STAGES.length; i++) {
      setStageIndex(i);
      await new Promise((r) => setTimeout(r, 280 + Math.random() * 180));
    }

    const mustHaveSkills = mustHave.split(",").map((s) => s.trim()).filter(Boolean);
    const niceToHaveSkills = niceHave.split(",").map((s) => s.trim()).filter(Boolean);

    // Convert ParsedResume[] -> Candidate[] for addJobWithCandidates (scoring happens there)
    const candidates: Candidate[] = parsed.map((r) => ({
      id: "",
      jobId: "",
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
    }));

    const job = addJobWithCandidates(
      {
        title,
        company,
        location,
        seniority: minExperience >= 6 ? "Senior" : minExperience >= 3 ? "Mid-Senior" : "Junior",
        employmentType: "Full-time",
        description,
        mustHaveSkills,
        niceToHaveSkills,
        minExperience,
      },
      candidates
    );

    setDone(true);
    toast.success(`Parsed & ranked ${parsed.length} candidate(s) for "${job.title}"`);
    setTimeout(() => navigate("/dashboard/ranking"), 900);
  };

  const parsedCount = files.filter((f) => f.parsed && !f.error).length;
  const parsingCount = files.filter((f) => f.parsing).length;

  return (
    <DashboardShell title="Upload JD & Resumes" subtitle="Real resume parsing, persistent storage, AI ranking.">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card className="p-6">
            <h3 className="mb-4 text-sm font-semibold text-white">1. Job Description</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Job title</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <Label>Company</Label>
                <Input value={company} onChange={(e) => setCompany(e.target.value)} />
              </div>
              <div>
                <Label>Location</Label>
                <Input value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
              <div>
                <Label>Minimum experience (years)</Label>
                <Input type="number" min={0} max={20} value={minExperience} onChange={(e) => setMinExperience(Number(e.target.value))} />
              </div>
            </div>
            <div className="mt-4">
              <Label>Job description</Label>
              <Textarea rows={7} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Must-have skills (comma separated)</Label>
                <Input value={mustHave} onChange={(e) => setMustHave(e.target.value)} />
              </div>
              <div>
                <Label>Nice-to-have skills (comma separated)</Label>
                <Input value={niceHave} onChange={(e) => setNiceHave(e.target.value)} />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="mb-4 text-sm font-semibold text-white">
              2. Upload Real Resumes
              <span className="ml-2 text-xs font-normal text-white/40">
                {parsedCount} parsed · {parsingCount} parsing · {files.length - parsedCount - parsingCount} pending
              </span>
            </h3>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-colors ${
                dragOver ? "border-violet-400 bg-violet-500/10" : "border-white/15 hover:border-white/25"
              }`}
            >
              <UploadCloud className="mb-3 h-8 w-8 text-violet-300" />
              <p className="text-sm font-medium text-white">Drop resumes here or click to browse</p>
              <p className="mt-1 text-xs text-white/40">Supports PDF, DOCX, TXT — upload your own resume to see real parsing</p>
              <input ref={fileInputRef} type="file" multiple accept=".pdf,.docx,.doc,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" className="hidden" onChange={handleInputChange} />
            </div>

            {files.length > 0 && (
              <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
                {files.map((f) => (
                  <div key={f.id} className="flex items-start justify-between gap-3 rounded-lg bg-white/5 px-3 py-2.5">
                    <div className="flex min-w-0 items-start gap-2">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-white/40" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-white">{f.file.name}</p>
                        {f.parsing && <p className="text-[10px] text-white/40">Parsing…</p>}
                        {f.parsed && (
                          <p className="truncate text-[10px] text-emerald-300">
                            ✓ {f.parsed.name} · {f.parsed.skills.length} skills · {f.parsed.experience.length} roles · {f.parsed.education.length} degrees
                          </p>
                        )}
                        {f.error && <p className="text-[10px] text-red-400">{f.error}</p>}
                      </div>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); removeFile(f.id); }} className="text-white/30 hover:text-red-400">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-3 text-xs text-white/30">{files.length} file(s) added · {parsedCount} successfully parsed</p>
          </Card>

          <Button size="lg" className="group w-full" onClick={runPipeline} loading={running && !done} disabled={parsingCount > 0}>
            {done ? (
              <>
                <CheckCircle2 className="h-4 w-4" /> Pipeline complete — redirecting...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Run AI Ranking Pipeline
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </Button>
        </div>

        <div className="lg:col-span-2">
          <Card className="sticky top-24 p-6">
            <h3 className="mb-1 text-sm font-semibold text-white">AI Pipeline Status</h3>
            <p className="mb-5 text-xs text-white/40">Each uploaded resume is parsed, embedded, scored, and persisted.</p>
            <div className="space-y-3">
              {PIPELINE_STAGES.map((stage, i) => {
                const isActive = running && stageIndex === i;
                const isComplete = running && stageIndex > i;
                return (
                  <div key={stage.key} className="flex items-center gap-3">
                    <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isComplete || done
                        ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-300"
                        : isActive
                        ? "border-violet-400/50 bg-violet-500/20 text-violet-300"
                        : "border-white/10 bg-white/5 text-white/25"
                    }`}>
                      {isComplete || done ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : isActive ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <span className="text-[10px] font-bold">{i + 1}</span>
                      )}
                    </div>
                    <span className={`text-xs ${isActive ? "text-white" : isComplete || done ? "text-white/60" : "text-white/30"}`}>
                      {stage.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {!running && !done && (
              <div className="mt-6 rounded-xl bg-white/5 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs text-white/70">
                  <FileUp className="h-3.5 w-3.5 text-violet-300" /> Try it with your own resume
                </div>
                <p className="text-xs text-white/40">
                  Upload your actual resume as PDF/DOCX/TXT. AetherHire will extract your name, skills, experience, projects, and
                  education directly from the file, then score you against the job description above. Everything is
                  persisted to storage and survives page refresh.
                </p>
              </div>
            )}

            {(running || done) && (
              <div className="mt-6 flex items-center gap-2">
                <Badge variant={done ? "success" : "info"}>{done ? "Ranking complete" : "Processing..."}</Badge>
                <span className="text-xs text-white/30">{parsedCount} candidates</span>
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
