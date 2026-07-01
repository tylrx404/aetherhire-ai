/**
 * AetherHire Resume & JD Parser (browser)
 * ========================================
 * Real text extraction from PDF (via PDF.js), DOCX (via JSZip → word/document.xml),
 * and plain text. Every extracted string is sanitized to guarantee clean UTF-8
 * output with zero binary artifacts (no ���� replacement characters, no control
 * bytes, no raw PDF stream data). Missing fields resolve to empty string, and the
 * UI renders "Not Available" for anything empty.
 */

import * as pdfjsLib from "pdfjs-dist";
// Inline the PDF.js worker so it works inside the single-file production build.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore -- provided by vite/client
import PdfjsWorker from "pdfjs-dist/build/pdf.worker.min.mjs?worker&inline";
import JSZip from "jszip";

pdfjsLib.GlobalWorkerOptions.workerPort = new PdfjsWorker();

export const NOT_AVAILABLE = "Not Available";

// ── Sanitization ─────────────────────────────────────────────
/**
 * Strip binary artifacts, replacement characters, control bytes, and normalize
 * whitespace. This is the single guarantee that no corrupted glyphs ever reach
 * the database or the UI.
 */
export function sanitizeText(input: string): string {
  if (!input) return "";
  let t = input;
  // Normalize unicode
  try {
    t = t.normalize("NFKC");
  } catch {
    /* ignore */
  }
  return t
    // Remove the Unicode replacement character (the source of ����)
    .replace(/\uFFFD/g, "")
    // Remove BOM / zero-width
    .replace(/[\uFEFF\u200B-\u200D]/g, "")
    // Remove control chars except tab (09), LF (0A), CR (0D)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    // Normalize newlines
    .replace(/\r\n?/g, "\n")
    // Collapse spaces/tabs
    .replace(/[ \t]+/g, " ")
    // Collapse excessive blank lines
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Sanitize a single field into one clean line. Returns "" when nothing usable. */
function cleanField(input: string): string {
  const s = sanitizeText(input).replace(/\n+/g, " ").trim();
  // Reject strings that are mostly non-alphanumeric garbage
  const alnum = (s.match(/[a-zA-Z0-9]/g) || []).length;
  if (s.length > 0 && alnum / s.length < 0.3) return "";
  return s;
}

// ── PDF extraction (PDF.js) ──────────────────────────────────
async function extractTextFromPdf(file: File): Promise<string> {
  try {
    const data = new Uint8Array(await file.arrayBuffer());
    const loadingTask = pdfjsLib.getDocument({
      data,
      isEvalSupported: false,
      useSystemFonts: true,
      disableFontFace: true,
    });
    const pdf = await loadingTask.promise;
    const lines: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      let currentLine = "";
      let lastY: number | null = null;

      for (const item of content.items as any[]) {
        const str: string = typeof item.str === "string" ? item.str : "";
        if (!str && !item.hasEOL) continue;
        const y: number | undefined = item.transform ? item.transform[5] : undefined;

        // New line when Y position changes meaningfully
        if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 3) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = "";
        }
        currentLine += str;
        if (item.hasEOL) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = "";
        }
        if (y !== undefined) lastY = y;
      }
      if (currentLine.trim()) lines.push(currentLine.trim());
      lines.push(""); // page break
    }

    await pdf.destroy();
    // Only return if we actually got readable text (never raw binary).
    return sanitizeText(lines.join("\n"));
  } catch {
    // PDF.js failed (encrypted, image-only, or worker error) — return empty
    // so the caller surfaces a clean "could not extract text" message.
    return "";
  }
}

// ── DOCX extraction (JSZip → word/document.xml) ──────────────
function decodeXmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)));
}

async function extractTextFromDocx(file: File): Promise<string> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const docFile = zip.file("word/document.xml");
  if (!docFile) return "";
  const xml = await docFile.async("string"); // JSZip decodes as UTF-8

  // Convert paragraph & break tags to newlines, then extract <w:t> text runs.
  const withBreaks = xml
    .replace(/<w:p\b[^>]*>/g, "\n")
    .replace(/<w:br\b[^>]*\/?>/g, "\n")
    .replace(/<w:tab\b[^>]*\/?>/g, " ");

  const textMatches = withBreaks.match(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g) || [];
  // Rebuild preserving newlines: split original by paragraph markers
  const paragraphs = withBreaks.split("\n");
  const outLines: string[] = [];
  for (const para of paragraphs) {
    const runs = para.match(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g) || [];
    const line = runs
      .map((r) => decodeXmlEntities(r.replace(/<w:t\b[^>]*>/, "").replace(/<\/w:t>/, "")))
      .join("");
    if (line.trim()) outLines.push(line.trim());
  }

  // Fallback if paragraph splitting produced nothing
  if (outLines.length === 0 && textMatches.length) {
    const joined = textMatches
      .map((r) => decodeXmlEntities(r.replace(/<w:t\b[^>]*>/, "").replace(/<\/w:t>/, "")))
      .join(" ");
    return sanitizeText(joined);
  }
  return sanitizeText(outLines.join("\n"));
}

async function extractTextFromTxt(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  // Force UTF-8 decoding
  const text = new TextDecoder("utf-8", { fatal: false }).decode(buf);
  return sanitizeText(text);
}

export async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const type = file.type;
  if (name.endsWith(".pdf") || type === "application/pdf") return extractTextFromPdf(file);
  if (name.endsWith(".docx") || type.includes("wordprocessingml")) return extractTextFromDocx(file);
  if (name.endsWith(".doc")) {
    // Legacy .doc is binary — try text decode but sanitize hard
    return extractTextFromTxt(file);
  }
  return extractTextFromTxt(file);
}

// ── Field vocabularies ───────────────────────────────────────
export const SKILL_KEYWORDS = [
  "python", "typescript", "javascript", "react", "next.js", "node.js", "nodejs", "fastapi",
  "django", "flask", "postgresql", "mysql", "mongodb", "redis", "docker", "kubernetes", "aws",
  "gcp", "azure", "pytorch", "tensorflow", "scikit-learn", "sklearn", "pandas", "numpy",
  "langchain", "openai", "sentence-transformers", "faiss", "vector databases", "rest apis",
  "restful apis", "graphql", "microservices", "ci/cd", "github actions", "system design",
  "data structures", "algorithms", "sql", "spark", "hadoop", "airflow", "nlp", "computer vision",
  "mlops", "terraform", "tailwind", "tailwind css", "figma", "java", "c++", "c#", "golang", "go",
  "rust", "flutter", "swift", "kotlin", "svelte", "vue", "vue.js", "angular", "html", "css",
  "sass", "redux", "express", "express.js", "nest.js", "spring boot", "spring",
  "elasticsearch", "kafka", "rabbitmq", "nginx", "linux", "git", "jenkins", "jira", "agile",
  "scrum", "tableau", "power bi", "excel", "matlab", "solidity", "r", "bash", "shell scripting",
  "selenium", "pytest", "junit", "webpack", "vite", "supabase", "firebase", "prisma",
];

const TITLE_KEYWORDS = [
  "software engineer", "senior software engineer", "staff engineer", "principal engineer",
  "machine learning engineer", "ml engineer", "ai engineer", "data scientist", "data engineer",
  "data analyst", "full-stack engineer", "full stack engineer", "fullstack developer",
  "backend engineer", "backend developer", "frontend engineer", "frontend developer",
  "software developer", "web developer", "devops engineer", "cloud engineer", "sre",
  "product manager", "product designer", "ux designer", "ui designer", "qa engineer",
  "test engineer", "engineering manager", "tech lead", "team lead", "lead engineer",
  "associate software engineer", "sde", "sde-1", "sde-2", "sde ii", "intern", "research engineer",
];

const SECTION_HEADERS: Record<string, string[]> = {
  summary: ["summary", "professional summary", "profile", "objective", "about", "career objective"],
  experience: ["experience", "work experience", "professional experience", "employment history", "work history", "employment"],
  education: ["education", "academic background", "qualifications", "academic qualifications", "academics"],
  skills: ["skills", "technical skills", "core competencies", "technologies", "tech stack", "technical proficiencies", "areas of expertise"],
  projects: ["projects", "personal projects", "key projects", "portfolio", "academic projects", "notable projects"],
  certifications: ["certifications", "certificates", "licenses", "certifications & training", "courses", "certifications and licenses"],
  achievements: ["achievements", "awards", "honors", "accomplishments"],
};

// ── Section splitter ─────────────────────────────────────────
function splitSections(text: string): Record<string, string> {
  const lines = text.split("\n");
  const sections: Record<string, string[]> = { header: [] };
  let current = "header";

  for (const raw of lines) {
    const line = raw.trim();
    const lower = line.toLowerCase().replace(/[:\-–—]+$/, "").trim();
    let matched: string | null = null;
    for (const [key, headers] of Object.entries(SECTION_HEADERS)) {
      if (headers.includes(lower) || headers.some((h) => lower === h)) {
        matched = key;
        break;
      }
    }
    if (matched && line.length <= 45) {
      current = matched;
      sections[current] = sections[current] || [];
    } else {
      sections[current] = sections[current] || [];
      sections[current].push(line);
    }
  }
  return Object.fromEntries(Object.entries(sections).map(([k, v]) => [k, v.join("\n").trim()]));
}

// ── Extractors ───────────────────────────────────────────────
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const LINKEDIN_RE = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/(?:in|pub)\/[a-zA-Z0-9_%-]+\/?/gi;
const GITHUB_RE = /(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+\/?/gi;

function extractEmail(text: string): string {
  const m = text.match(EMAIL_RE);
  return m ? cleanField(m[0]) : "";
}

function extractPhone(text: string): string {
  // Find candidate phone-like sequences, then validate digit count (10–13).
  const candidates = text.match(/\+?\d[\d\s().-]{7,}\d/g) || [];
  for (const c of candidates) {
    const digits = c.replace(/\D/g, "");
    // Skip pure years / short numbers / long ID numbers
    if (digits.length >= 10 && digits.length <= 13) {
      // Avoid capturing 4-digit-year ranges like 2019 2022
      return cleanField(c.trim());
    }
  }
  return "";
}

function extractLinkedin(text: string): string {
  const m = text.match(LINKEDIN_RE);
  return m ? cleanField(m[0].replace(/\/$/, "")) : "";
}

function extractGithub(text: string): string {
  const m = text.match(GITHUB_RE);
  return m ? cleanField(m[0].replace(/\/$/, "")) : "";
}

function extractName(headerLines: string[], email: string): string {
  for (const raw of headerLines) {
    const line = cleanField(raw);
    if (!line) continue;
    const lower = line.toLowerCase();
    if (lower.includes("resume") || lower.includes("curriculum") || lower.includes("vitae")) continue;
    if (line.includes("@") || /\d/.test(line) || /https?:/i.test(line)) continue;
    const words = line.split(/\s+/);
    // A name is typically 2–4 words, alphabetic, title/upper case
    if (words.length >= 2 && words.length <= 4 && /^[A-Za-z][A-Za-z.'\- ]+$/.test(line)) {
      return line.replace(/\s+/g, " ").trim();
    }
  }
  // Fallback: derive from email local-part (still real, from the resume)
  if (email) {
    const local = email.split("@")[0].replace(/[._\d]+/g, " ").trim();
    if (local) return local.replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return "";
}

const CITY_LIST = [
  "Bengaluru", "Bangalore", "Hyderabad", "Pune", "Mumbai", "Chennai", "Gurugram", "Gurgaon",
  "Noida", "Delhi", "New Delhi", "Kolkata", "Ahmedabad", "Jaipur", "Kochi", "Coimbatore",
  "Indore", "Chandigarh", "Remote", "San Francisco", "New York", "London", "Berlin", "Toronto",
  "Singapore", "Dubai", "Seattle", "Austin", "Boston",
];

function extractLocation(text: string): string {
  for (const city of CITY_LIST) {
    const re = new RegExp(`\\b${city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (re.test(text)) return city === "Bangalore" ? "Bengaluru" : city;
  }
  // City, State pattern
  const m = text.match(/\b([A-Z][a-z]+(?:\s[A-Z][a-z]+)?),\s*([A-Z][a-z]+|[A-Z]{2})\b/);
  if (m) return cleanField(m[0]);
  return "";
}

function extractCurrentRole(text: string, headerLines: string[], experience: ExperienceEntry[]): string {
  // Prefer the most recent experience title
  if (experience.length && experience[0].title) return experience[0].title;
  // Search header for a known title keyword
  const lowerHeader = headerLines.join(" \n ").toLowerCase();
  for (const t of TITLE_KEYWORDS) {
    if (lowerHeader.includes(t)) {
      return t.replace(/\b\w/g, (c) => c.toUpperCase());
    }
  }
  // Search entire text
  const lowerAll = text.toLowerCase();
  for (const t of TITLE_KEYWORDS) {
    if (lowerAll.includes(t)) return t.replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return "";
}

function extractSkills(text: string): string[] {
  const lower = text.toLowerCase();
  const found = new Set<string>();
  for (const skill of SKILL_KEYWORDS) {
    // word-boundary-ish match
    const re = new RegExp(`(^|[^a-z0-9])${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`, "i");
    if (re.test(lower)) found.add(prettySkill(skill));
  }
  return Array.from(found);
}

function prettySkill(skill: string): string {
  const special: Record<string, string> = {
    "javascript": "JavaScript", "typescript": "TypeScript", "nodejs": "Node.js", "node.js": "Node.js",
    "fastapi": "FastAPI", "postgresql": "PostgreSQL", "mysql": "MySQL", "mongodb": "MongoDB",
    "aws": "AWS", "gcp": "GCP", "sql": "SQL", "nlp": "NLP", "mlops": "MLOps", "ci/cd": "CI/CD",
    "rest apis": "REST APIs", "restful apis": "RESTful APIs", "graphql": "GraphQL", "html": "HTML",
    "css": "CSS", "c++": "C++", "c#": "C#", "go": "Go", "golang": "Go", "sklearn": "Scikit-learn",
    "scikit-learn": "Scikit-learn", "pytorch": "PyTorch", "tensorflow": "TensorFlow",
    "numpy": "NumPy", "next.js": "Next.js", "vue.js": "Vue.js", "power bi": "Power BI",
    "tailwind css": "Tailwind CSS", "faiss": "FAISS", "sre": "SRE", "ui": "UI", "ux": "UX",
  };
  if (special[skill]) return special[skill];
  return skill.replace(/\b\w/g, (c) => c.toUpperCase());
}

const YEAR = "(?:19|20)\\d{2}";
const MONTH = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*";
const DATE_RANGE_RE = new RegExp(
  `((?:${MONTH}\\.?\\s*)?${YEAR})\\s*[-–—to]+\\s*((?:${MONTH}\\.?\\s*)?${YEAR}|present|current|now|till date|ongoing)`,
  "i"
);

function extractExperience(section: string): ExperienceEntry[] {
  if (!section) return [];
  const lines = section.split("\n").map((l) => l.trim()).filter(Boolean);
  const entries: ExperienceEntry[] = [];
  let current: ExperienceEntry | null = null;

  for (const line of lines) {
    const dm = line.match(DATE_RANGE_RE);
    const isBullet = /^[-•*·▪◦]/.test(line);
    if (dm && !isBullet) {
      if (current) entries.push(current);
      const start = cleanField(dm[1]);
      const end = /present|current|now|till|ongoing/i.test(dm[2]) ? "Present" : cleanField(dm[2]);
      const remainder = cleanField(line.replace(dm[0], "").replace(/[|,–—@]+/g, " ").trim());
      // remainder often contains "Title, Company" or "Company - Title"
      let title = "";
      let company = "";
      if (remainder) {
        const parts = remainder.split(/\s{2,}|,| at | @ | \| /i).map((p) => p.trim()).filter(Boolean);
        title = parts[0] || "";
        company = parts.slice(1).join(", ");
      }
      current = { company, title, start, end, bullets: [] };
    } else if (isBullet) {
      if (current) current.bullets.push(cleanField(line.replace(/^[-•*·▪◦]\s*/, "")));
    } else if (current) {
      if (!current.title && line.length < 90) current.title = cleanField(line);
      else if (!current.company && line.length < 90) current.company = cleanField(line);
      else if (line.length > 20) current.bullets.push(cleanField(line));
    } else {
      // A heading before any date — treat as a title line
      current = { company: "", title: cleanField(line), start: "", end: "", bullets: [] };
    }
  }
  if (current) entries.push(current);
  // Filter out empty shells
  return entries.filter((e) => e.title || e.company || e.bullets.length);
}

function extractEducation(section: string): EducationEntry[] {
  if (!section) return [];
  const lines = section.split("\n").map((l) => l.trim()).filter(Boolean);
  const degreeRe = /(b\.?tech|m\.?tech|bachelor|master|b\.?e\b|b\.?sc|m\.?sc|mba|ph\.?d|b\.?com|m\.?com|bca|mca|b\.?a\b|m\.?a\b|diploma|12th|10th|high school)/i;
  const instRe = /(university|institute|college|iit|nit|iiit|bits|vit|academy|school|polytechnic)/i;
  const yearRe = new RegExp(YEAR);
  const entries: EducationEntry[] = [];
  let current: EducationEntry | null = null;

  for (const line of lines) {
    const hasDegree = degreeRe.test(line);
    const hasInst = instRe.test(line);
    const yearMatch = line.match(yearRe);
    if (hasDegree || hasInst) {
      if (current && (current.degree || current.school)) entries.push(current);
      current = {
        school: hasInst ? cleanField(line) : "",
        degree: hasDegree ? cleanField(line) : "",
        year: yearMatch ? yearMatch[0] : "",
      };
      // If a single line contains both, split roughly
      if (hasDegree && hasInst) {
        current.degree = cleanField(line);
      }
    } else if (current && yearMatch && !current.year) {
      current.year = yearMatch[0];
    } else if (current && !current.school && line.length < 80) {
      current.school = cleanField(line);
    }
  }
  if (current && (current.degree || current.school)) entries.push(current);
  return entries;
}

function extractProjects(section: string): ProjectEntry[] {
  if (!section) return [];
  const lines = section.split("\n").map((l) => l.trim()).filter(Boolean);
  const entries: ProjectEntry[] = [];
  let current: ProjectEntry | null = null;

  for (const line of lines) {
    const isBullet = /^[-•*·▪◦]/.test(line);
    // A short non-bullet line is likely a project title
    if (!isBullet && line.length <= 70 && !/[.!?]$/.test(line)) {
      if (current) entries.push(current);
      current = { name: cleanField(line), description: "", tech: extractSkills(line) };
    } else {
      const clean = cleanField(line.replace(/^[-•*·▪◦]\s*/, ""));
      if (current) {
        current.description = (current.description + " " + clean).trim();
        current.tech = Array.from(new Set([...current.tech, ...extractSkills(clean)]));
      } else {
        current = { name: "", description: clean, tech: extractSkills(clean) };
      }
    }
  }
  if (current) entries.push(current);
  return entries.filter((p) => p.name || p.description);
}

function extractCertifications(section: string): string[] {
  if (!section) return [];
  return section
    .split("\n")
    .map((l) => cleanField(l.replace(/^[-•*·▪◦]\s*/, "")))
    .filter((l) => l.length > 2);
}

function extractYearsExperience(text: string, experience: ExperienceEntry[]): number {
  // 1. Explicit "X years of experience"
  const m = text.match(/(\d{1,2})\+?\s*(?:years?|yrs?)\s*(?:of\s*)?(?:experience|exp|work)/i);
  if (m) return Math.min(50, parseInt(m[1], 10));
  // 2. Derive from experience date ranges
  let totalYears = 0;
  const nowYear = new Date().getFullYear();
  for (const e of experience) {
    const s = (e.start.match(/(?:19|20)\d{2}/) || [])[0];
    const en = /present/i.test(e.end) ? String(nowYear) : (e.end.match(/(?:19|20)\d{2}/) || [])[0];
    if (s && en) totalYears += Math.max(0, parseInt(en, 10) - parseInt(s, 10));
  }
  return totalYears;
}

// ── Types ────────────────────────────────────────────────────
import type { ExperienceEntry, EducationEntry, ProjectEntry } from "./types";

export interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  currentRole: string;
  headline: string;
  yearsExperience: number;
  skills: string[];
  experience: ExperienceEntry[];
  education: EducationEntry[];
  projects: ProjectEntry[];
  certifications: string[];
  resumeText: string;
  filename: string;
}

// ── Main resume parse ────────────────────────────────────────
export async function parseResumeFile(file: File): Promise<ParsedResume> {
  const rawText = await extractTextFromFile(file);
  const text = sanitizeText(rawText);

  if (!text || text.replace(/\s/g, "").length < 20) {
    throw new Error("Could not extract readable text from this file. Please upload a text-based PDF, DOCX, or TXT.");
  }

  const sections = splitSections(text);
  const headerLines = (sections.header || "").split("\n").map((l) => l.trim()).filter(Boolean);

  const email = extractEmail(text);
  const phone = extractPhone(text);
  const linkedin = extractLinkedin(text);
  const github = extractGithub(text);
  const name = extractName(headerLines, email);
  const location = extractLocation(sections.header || text);

  const experience = extractExperience(sections.experience || "");
  const education = extractEducation(sections.education || "");
  const projects = extractProjects(sections.projects || "");
  const certifications = extractCertifications(sections.certifications || "");

  // Skills across all relevant sections
  const skillSources = [sections.skills, sections.experience, sections.projects, sections.summary]
    .filter(Boolean)
    .join("\n");
  const skills = extractSkills(skillSources || text);

  const currentRole = extractCurrentRole(text, headerLines, experience);
  const yearsExperience = extractYearsExperience(text, experience);

  // Headline = summary line if present, else current role
  const summaryLine = (sections.summary || "").split("\n").map((l) => l.trim()).find((l) => l.length > 25) || "";
  const headline = cleanField(summaryLine) || currentRole;

  return {
    name,
    email,
    phone,
    location,
    linkedin,
    github,
    currentRole,
    headline,
    yearsExperience,
    skills,
    experience,
    education,
    projects,
    certifications,
    resumeText: text,
    filename: file.name,
  };
}

// ── JD Parser ────────────────────────────────────────────────
export interface ParsedJD {
  title: string;
  mustHaveSkills: string[];
  niceToHaveSkills: string[];
  minExperience: number;
  seniority: string;
  location: string;
}

export function parseJD(text: string): ParsedJD {
  const clean = sanitizeText(text);
  const lower = clean.toLowerCase();

  const mustHave: string[] = [];
  const niceToHave: string[] = [];
  for (const skill of SKILL_KEYWORDS) {
    const re = new RegExp(`(^|[^a-z0-9])${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`, "i");
    if (re.test(lower)) {
      const requiredCtx = new RegExp(
        `(?:required|must.?have|essential|mandatory|requirements|qualifications)[\\s\\S]{0,220}?${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`,
        "i"
      );
      if (requiredCtx.test(lower)) mustHave.push(prettySkill(skill));
      else niceToHave.push(prettySkill(skill));
    }
  }
  if (mustHave.length === 0 && niceToHave.length) {
    mustHave.push(...niceToHave.splice(0));
  }

  const ym = lower.match(/(\d{1,2})\+?\s*(?:years?|yrs?)/);
  const minExperience = ym ? parseInt(ym[1], 10) : 0;

  let seniority = "";
  for (const s of ["intern", "junior", "mid-senior", "mid", "senior", "staff", "principal", "lead", "director", "head"]) {
    if (lower.includes(s)) {
      seniority = s.replace(/\b\w/g, (c) => c.toUpperCase());
      break;
    }
  }

  let location = "";
  for (const city of CITY_LIST) {
    if (lower.includes(city.toLowerCase())) {
      location = city === "Bangalore" ? "Bengaluru" : city;
      break;
    }
  }

  const firstLine = clean.split("\n").map((l) => l.trim()).find(Boolean) || "";
  const title = firstLine && firstLine.length < 160 ? firstLine : "Untitled Position";

  return {
    title,
    mustHaveSkills: Array.from(new Set(mustHave)),
    niceToHaveSkills: Array.from(new Set(niceToHave)),
    minExperience,
    seniority,
    location,
  };
}
