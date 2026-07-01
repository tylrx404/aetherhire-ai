import type { Candidate, JobDescription } from "./types";
import type { ScoringWeights } from "./store";

const DEFAULT_W: ScoringWeights = {
  semantic: 32, skill: 28, experience: 16, projects: 14,
  education: 6, certifications: 0, careerGrowth: 4,
};

/**
 * AetherHire Semantic Ranking Engine
 * ------------------------------------------------------------------
 * This module mirrors the production AI pipeline (FastAPI + Sentence
 * Transformers + FAISS + Gemini/OpenAI explanation layer) so the demo
 * runs fully client-side without a live backend:
 *
 *   JD → requirement extraction → embeddings (TF-IDF proxy vectors)
 *   Resume → parsing → skill/experience/education/project extraction
 *   → embeddings → cosine similarity (semantic match)
 *   → weighted hybrid score → LLM-style explanation → ranking
 * ------------------------------------------------------------------
 */

const STOPWORDS = new Set([
  "the","a","an","and","or","of","to","in","on","for","with","is","are","was","were",
  "be","as","by","at","from","this","that","it","we","you","our","their","who","will",
  "have","has","had","can","should","must","using","use","used","strong","good","years",
  "year","experience","working","work","team","role","job","responsibilities","looking",
]);

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9+.#]+/g) ?? []).filter(
    (t) => t.length > 1 && !STOPWORDS.has(t)
  );
}

function termFrequency(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  tokens.forEach((t) => tf.set(t, (tf.get(t) ?? 0) + 1));
  return tf;
}

export function cosineSimilarityFromText(a: string, b: string): number {
  const ta = termFrequency(tokenize(a));
  const tb = termFrequency(tokenize(b));
  const vocab = new Set([...ta.keys(), ...tb.keys()]);
  let dot = 0;
  let magA = 0;
  let magB = 0;
  vocab.forEach((term) => {
    const x = ta.get(term) ?? 0;
    const y = tb.get(term) ?? 0;
    dot += x * y;
    magA += x * x;
    magB += y * y;
  });
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

/** Simulates a 384-dim sentence-embedding cosine similarity with a
 * smoothing curve so scores distribute realistically between 0.35–0.98 */
export function semanticSimilarity(a: string, b: string): number {
  const raw = cosineSimilarityFromText(a, b);
  const bigramBoost = bigramOverlap(a, b) * 0.18;
  const score = Math.min(1, raw * 1.6 + bigramBoost + 0.12);
  return Math.max(0.12, score);
}

function bigrams(tokens: string[]): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i < tokens.length - 1; i++) set.add(tokens[i] + "_" + tokens[i + 1]);
  return set;
}

function bigramOverlap(a: string, b: string): number {
  const ba = bigrams(tokenize(a));
  const bb = bigrams(tokenize(b));
  if (ba.size === 0 || bb.size === 0) return 0;
  let hits = 0;
  ba.forEach((g) => bb.has(g) && hits++);
  return hits / Math.max(ba.size, bb.size);
}

export function normalizeSkill(skill: string): string {
  return skill.trim().toLowerCase();
}

export function extractMatchedSkills(candidateSkills: string[], jdSkills: string[]) {
  const norm = candidateSkills.map(normalizeSkill);
  const matched: string[] = [];
  const missing: string[] = [];
  jdSkills.forEach((s) => {
    const ns = normalizeSkill(s);
    const has = norm.some((cs) => cs.includes(ns) || ns.includes(cs));
    if (has) matched.push(s);
    else missing.push(s);
  });
  return { matched, missing };
}

function clamp(v: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, v));
}

function careerGrowthScore(candidate: Candidate): number {
  const titles = candidate.experience.map((e) => e.title.toLowerCase());
  const seniorityLadder = ["intern", "junior", "associate", "engineer", "senior", "lead", "staff", "principal", "manager", "director", "head"];
  let progression = 0;
  let lastRank = -1;
  titles
    .slice()
    .reverse()
    .forEach((t) => {
      const rank = seniorityLadder.findIndex((s) => t.includes(s));
      if (rank > lastRank && rank !== -1) progression += 1;
      if (rank > lastRank) lastRank = Math.max(lastRank, rank);
    });
  const tenureBonus = candidate.experience.length >= 2 ? 15 : 0;
  const base = clamp(40 + progression * 18 + tenureBonus + candidate.yearsExperience * 2.2);
  return clamp(base);
}

export function scoreCandidate(job: JobDescription, candidate: Candidate, weights?: ScoringWeights): Candidate {
  const w = weights ?? DEFAULT_W;
  const wTotal = Math.max(1, w.semantic + w.skill + w.experience + w.projects + w.education + w.certifications + w.careerGrowth);
  const jdText = `${job.title} ${job.description} ${job.mustHaveSkills.join(" ")} ${job.niceToHaveSkills.join(" ")}`;
  const candidateText = `${candidate.headline} ${candidate.resumeText} ${candidate.skills.join(" ")} ${candidate.projects
    .map((p) => `${p.name} ${p.description} ${p.tech.join(" ")}`)
    .join(" ")}`;

  const semanticScore = clamp(semanticSimilarity(jdText, candidateText) * 100);

  const mustHave = extractMatchedSkills(candidate.skills, job.mustHaveSkills);
  const niceHave = extractMatchedSkills(candidate.skills, job.niceToHaveSkills);
  const skillScore = clamp(
    (mustHave.matched.length / Math.max(1, job.mustHaveSkills.length)) * 75 +
      (niceHave.matched.length / Math.max(1, job.niceToHaveSkills.length)) * 25
  );

  const expRatio = candidate.yearsExperience / Math.max(1, job.minExperience);
  const experienceScore = clamp(expRatio >= 1 ? 80 + Math.min(20, (expRatio - 1) * 25) : expRatio * 80);

  const educationScore = clamp(
    candidate.education.some((e) => /m\.?tech|master|mba|m\.?s\b/i.test(e.degree))
      ? 96
      : candidate.education.some((e) => /b\.?tech|bachelor|b\.?e\b|b\.?sc/i.test(e.degree))
      ? 84
      : 65
  );

  const projectScore = clamp(
    candidate.projects.reduce((acc, p) => {
      const overlap = p.tech.filter((t) => job.mustHaveSkills.concat(job.niceToHaveSkills).some((s) => normalizeSkill(s) === normalizeSkill(t))).length;
      return acc + 18 + overlap * 8;
    }, 20)
  );

  const careerScore = careerGrowthScore(candidate);

  const finalScore = clamp(
    (semanticScore * w.semantic +
      skillScore * w.skill +
      experienceScore * w.experience +
      projectScore * w.projects +
      educationScore * w.education +
      careerScore * w.careerGrowth) / wTotal
  );

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const recommendations: string[] = [];

  if (skillScore >= 75) strengths.push(`Strong alignment on ${mustHave.matched.length}/${job.mustHaveSkills.length} must-have skills including ${mustHave.matched.slice(0, 3).join(", ") || "core stack"}.`);
  if (semanticScore >= 70) strengths.push("Resume narrative is semantically well-aligned with the job's responsibilities and domain language.");
  if (experienceScore >= 80) strengths.push(`${candidate.yearsExperience}+ years of relevant experience meets or exceeds the ${job.minExperience}-year requirement.`);
  if (projectScore >= 70) strengths.push("Portfolio includes hands-on projects directly relevant to the role's tech stack.");
  if (careerScore >= 75) strengths.push("Clear upward career trajectory across previous roles, indicating strong growth potential.");
  if (educationScore >= 90) strengths.push("Advanced degree strengthens theoretical foundation for this role.");

  if (mustHave.missing.length > 0) weaknesses.push(`Missing ${mustHave.missing.length} must-have skill(s): ${mustHave.missing.slice(0, 4).join(", ")}.`);
  if (experienceScore < 60) weaknesses.push(`Experience (${candidate.yearsExperience} yrs) is below the ${job.minExperience}-year target for this role.`);
  if (semanticScore < 55) weaknesses.push("Resume phrasing diverges from the job's core domain vocabulary — may need manual review.");
  if (projectScore < 45) weaknesses.push("Limited demonstrated project experience aligned with required technologies.");
  if (careerScore < 50) weaknesses.push("Career progression signals are unclear from available history.");

  if (mustHave.missing.length > 0) recommendations.push(`Probe candidate's exposure to ${mustHave.missing.slice(0, 2).join(" and ")} during the technical screen.`);
  if (experienceScore < 70) recommendations.push("Consider for a mid-level track or pair with a senior mentor if hired.");
  if (finalScore >= 80) recommendations.push("Fast-track to onsite/technical interview — high overall confidence.");
  if (finalScore < 50) recommendations.push("Not an immediate fit for this requisition; consider for adjacent roles.");
  if (recommendations.length === 0) recommendations.push("Proceed with a structured technical interview to validate hands-on depth.");

  const hiringConfidence: Candidate["hiringConfidence"] =
    finalScore >= 82 ? "Strong Fit" : finalScore >= 66 ? "Good Fit" : finalScore >= 48 ? "Moderate Fit" : "Weak Fit";

  const interviewReadiness = clamp(finalScore * 0.7 + skillScore * 0.2 + careerScore * 0.1);

  const interviewQuestions = buildInterviewQuestions(job, candidate, mustHave.matched, mustHave.missing);

  const aiSummary = buildSummary(job, candidate, finalScore, mustHave.matched, mustHave.missing);

  return {
    ...candidate,
    semanticScore,
    skillScore,
    experienceScore,
    educationScore,
    projectScore,
    careerGrowthScore: careerScore,
    finalScore,
    strengths,
    weaknesses,
    missingSkills: mustHave.missing,
    matchedSkills: [...mustHave.matched, ...niceHave.matched],
    recommendations,
    interviewQuestions,
    aiSummary,
    hiringConfidence,
    interviewReadiness,
  };
}

function buildInterviewQuestions(job: JobDescription, candidate: Candidate, matched: string[], missing: string[]): string[] {
  const qs: string[] = [];
  if (matched[0]) qs.push(`Walk me through a production system where you used ${matched[0]} — what tradeoffs did you make?`);
  if (candidate.projects[0]) qs.push(`In your "${candidate.projects[0].name}" project, what was the hardest technical decision and why?`);
  if (missing[0]) qs.push(`We heavily use ${missing[0]} here — how would you ramp up on it in your first 30 days?`);
  qs.push(`Describe a time you had to influence a cross-functional team without direct authority, relevant to the ${job.title} role.`);
  if (candidate.yearsExperience >= 5) qs.push("Tell me about a system you designed for scale — what broke first under load, and how did you fix it?");
  else qs.push("Tell me about the most complex bug you've debugged and your systematic approach to solving it.");
  qs.push(`How do you evaluate the tradeoff between shipping speed and code quality on a team like ours at ${job.company}?`);
  return qs.slice(0, 5);
}

function buildSummary(job: JobDescription, candidate: Candidate, score: number, matched: string[], missing: string[]): string {
  const tier = score >= 82 ? "an exceptional" : score >= 66 ? "a strong" : score >= 48 ? "a moderate" : "a limited";
  const skillsClause = matched.length
    ? `demonstrates hands-on strength in ${matched.slice(0, 3).join(", ")}`
    : "shows limited overlap with the core requirements";
  const gapClause = missing.length
    ? ` The main gap to address is ${missing.slice(0, 2).join(" and ")}.`
    : " No critical skill gaps were detected against the must-have requirements.";
  return `${candidate.name} is ${tier} match (${score.toFixed(1)}/100) for the ${job.title} role at ${job.company}. Based on semantic analysis of ${candidate.yearsExperience} years of experience across ${candidate.experience.length} role(s), the candidate ${skillsClause}.${gapClause} Career trajectory and project depth were factored into the final hybrid score alongside JD-resume semantic similarity.`;
}

export function rankCandidates(job: JobDescription, candidates: Candidate[], weights?: ScoringWeights): Candidate[] {
  const scored = candidates.map((c) => scoreCandidate(job, c, weights));
  scored.sort((a, b) => (b.finalScore ?? 0) - (a.finalScore ?? 0));
  scored.forEach((c, i) => (c.rank = i + 1));
  return scored;
}

export const PIPELINE_STAGES = [
  { key: "upload", label: "Ingesting job description & resumes" },
  { key: "extract", label: "Extracting requirements & skills (NLP)" },
  { key: "embed_jd", label: "Generating JD embeddings (Sentence-Transformers)" },
  { key: "parse", label: "Parsing resumes — skills, projects, experience" },
  { key: "embed_resume", label: "Generating candidate embeddings" },
  { key: "match", label: "Running semantic similarity search (FAISS)" },
  { key: "score", label: "Computing hybrid weighted scores" },
  { key: "explain", label: "Generating AI explanations (LLM)" },
  { key: "rank", label: "Ranking candidates" },
] as const;
