import Papa from "papaparse";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Candidate, JobDescription } from "./types";

const NA = "Not Available";
function v(value?: string | number | null): string {
  if (value === 0) return "0";
  if (value === null || value === undefined) return NA;
  const s = String(value).trim();
  return s.length ? s : NA;
}

function rowsFor(candidates: Candidate[]) {
  return candidates.map((c) => ({
    Rank: v(c.rank),
    Name: v(c.name),
    Email: v(c.email),
    Phone: v(c.phone),
    "Current Role": v(c.currentRole || c.headline),
    Location: v(c.location),
    LinkedIn: v(c.linkedin),
    GitHub: v(c.github),
    "Years Experience": v(c.yearsExperience),
    "Final Score": v(c.finalScore?.toFixed(1)),
    "Semantic Score": v(c.semanticScore?.toFixed(1)),
    "Skill Score": v(c.skillScore?.toFixed(1)),
    "Experience Score": v(c.experienceScore?.toFixed(1)),
    "Hiring Confidence": v(c.hiringConfidence),
    Skills: c.skills.length ? c.skills.join(", ") : NA,
    "Matched Skills": c.matchedSkills?.length ? c.matchedSkills.join(", ") : NA,
    "Missing Skills": c.missingSkills?.length ? c.missingSkills.join(", ") : NA,
    Education: c.education.length ? c.education.map((e) => [e.degree, e.school, e.year].filter(Boolean).join(" ")).join(" | ") : NA,
    Certifications: c.certifications?.length ? c.certifications.join(", ") : NA,
  }));
}

export function exportCsv(job: JobDescription, candidates: Candidate[]) {
  const csv = Papa.unparse(rowsFor(candidates));
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, `${slug(job.title)}-ranking.csv`);
}

export function exportExcel(job: JobDescription, candidates: Candidate[]) {
  const ws = XLSX.utils.json_to_sheet(rowsFor(candidates));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Ranking");
  XLSX.writeFile(wb, `${slug(job.title)}-ranking.xlsx`);
}

export function exportPdf(job: JobDescription, candidates: Candidate[]) {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text("AetherHire AI — Candidate Ranking Report", 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(`${job.title} · ${job.company}`, 14, 25);
  doc.text(`Generated ${new Date().toLocaleString()}`, 14, 30);

  autoTable(doc, {
    startY: 36,
    head: [["Rank", "Name", "Email", "Role", "Exp", "Score", "Confidence", "Matched Skills"]],
    body: candidates.map((c) => [
      v(c.rank),
      v(c.name),
      v(c.email),
      v(c.currentRole || c.headline),
      c.yearsExperience > 0 ? `${c.yearsExperience}y` : NA,
      v(c.finalScore?.toFixed(1)),
      v(c.hiringConfidence),
      c.matchedSkills?.length ? c.matchedSkills.slice(0, 4).join(", ") : NA,
    ]),
    styles: { fontSize: 7, cellPadding: 2 },
    headStyles: { fillColor: [99, 102, 241] },
    alternateRowStyles: { fillColor: [245, 245, 250] },
  });

  doc.save(`${slug(job.title)}-ranking.pdf`);
}

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
