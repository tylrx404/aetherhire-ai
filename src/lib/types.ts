export interface User {
  id: string;
  name: string;
  email: string;
  role: "recruiter" | "admin";
  company: string;
  title: string;
  avatarSeed: string;
  createdAt: string;
}

export interface SkillMatch {
  skill: string;
  required: boolean;
  candidateHas: boolean;
  weight: number;
}

export interface ExperienceEntry {
  company: string;
  title: string;
  start: string;
  end: string;
  bullets: string[];
}

export interface EducationEntry {
  school: string;
  degree: string;
  year: string;
}

export interface ProjectEntry {
  name: string;
  description: string;
  tech: string[];
}

export interface Candidate {
  id: string;
  jobId: string;
  name: string;
  email: string;
  phone?: string;
  location: string;
  linkedin?: string;
  github?: string;
  currentRole?: string;
  avatarSeed: string;
  headline: string;
  yearsExperience: number;
  skills: string[];
  projects: ProjectEntry[];
  experience: ExperienceEntry[];
  education: EducationEntry[];
  certifications?: string[];
  resumeText: string;
  appliedAt: string;
  // computed by AI pipeline
  semanticScore?: number;
  skillScore?: number;
  experienceScore?: number;
  educationScore?: number;
  projectScore?: number;
  careerGrowthScore?: number;
  finalScore?: number;
  rank?: number;
  strengths?: string[];
  weaknesses?: string[];
  missingSkills?: string[];
  matchedSkills?: string[];
  recommendations?: string[];
  interviewQuestions?: string[];
  aiSummary?: string;
  hiringConfidence?: "Strong Fit" | "Good Fit" | "Moderate Fit" | "Weak Fit";
  interviewReadiness?: number;
}

export interface JobDescription {
  id: string;
  title: string;
  company: string;
  location: string;
  seniority: string;
  employmentType: string;
  description: string;
  mustHaveSkills: string[];
  niceToHaveSkills: string[];
  minExperience: number;
  createdAt: string;
  candidateCount: number;
  status: "processing" | "ranked" | "draft";
}

export interface ActivityLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  type: "upload" | "rank" | "export" | "auth" | "system" | "ai";
}

export interface Testimonial {
  name: string;
  title: string;
  company: string;
  avatarSeed: string;
  quote: string;
}

export interface PricingPlan {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  highlighted?: boolean;
  cta: string;
}
