"""
AetherHire AI — Pydantic Schemas
=================================
Request/response validation for every endpoint.
"""

from __future__ import annotations
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


# ── Auth ───────────────────────────────────────────────────────

class UserCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    company: str = ""

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class GoogleLoginRequest(BaseModel):
    token: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class UserOut(BaseModel):
    id: UUID
    name: str
    email: str
    role: str
    company: str
    title: str
    avatar_seed: str
    created_at: datetime

    class Config:
        from_attributes = True

class OtpRequest(BaseModel):
    email: EmailStr

class OtpVerify(BaseModel):
    email: EmailStr
    code: str


# ── Settings ──────────────────────────────────────────────────

class WeightsUpdate(BaseModel):
    semantic: float = Field(0, ge=0, le=100)
    skill: float = Field(0, ge=0, le=100)
    experience: float = Field(0, ge=0, le=100)
    projects: float = Field(0, ge=0, le=100)
    education: float = Field(0, ge=0, le=100)
    certifications: float = Field(0, ge=0, le=100)
    career_growth: float = Field(0, ge=0, le=100)

class SettingsOut(BaseModel):
    weights: WeightsUpdate
    notifications_email: bool
    notifications_weekly_digest: bool
    notifications_ranking_complete: bool
    notifications_new_applicant: bool


# ── Job / Requisition ─────────────────────────────────────────

class JobCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=500)
    company: str = ""
    location: str = ""
    seniority: str = ""
    employment_type: str = "Full-time"
    description: str = Field(..., min_length=10)
    must_have_skills: list[str] = []
    nice_to_have_skills: list[str] = []
    min_experience: int = 0

class JobOut(BaseModel):
    id: UUID
    title: str
    company: str
    location: str
    seniority: str
    employment_type: str
    description: str
    must_have_skills: list[str]
    nice_to_have_skills: list[str]
    min_experience: int
    status: str
    candidate_count: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


# ── Candidate ─────────────────────────────────────────────────

class ExperienceOut(BaseModel):
    company: str
    title: str
    start_date: str
    end_date: str
    bullets: list[str]

    class Config:
        from_attributes = True

class EducationOut(BaseModel):
    school: str
    degree: str
    year: str

    class Config:
        from_attributes = True

class ProjectOut(BaseModel):
    name: str
    description: str
    tech: list[str]

    class Config:
        from_attributes = True

class CandidateOut(BaseModel):
    id: UUID
    job_id: UUID
    name: str
    email: str
    phone: str = ""
    location: str
    linkedin: str = ""
    github: str = ""
    current_role: str = ""
    avatar_seed: str
    headline: str
    years_experience: int
    certifications: list[str] = []
    resume_text: str
    applied_at: datetime
    semantic_score: Optional[float] = None
    skill_score: Optional[float] = None
    experience_score: Optional[float] = None
    education_score: Optional[float] = None
    project_score: Optional[float] = None
    career_growth_score: Optional[float] = None
    final_score: Optional[float] = None
    rank: Optional[int] = None
    strengths: Optional[list[str]] = None
    weaknesses: Optional[list[str]] = None
    missing_skills: Optional[list[str]] = None
    matched_skills: Optional[list[str]] = None
    recommendations: Optional[list[str]] = None
    interview_questions: Optional[list[str]] = None
    ai_summary: Optional[str] = None
    hiring_confidence: Optional[str] = None
    interview_readiness: Optional[float] = None
    skills: list[str] = []
    experience: list[ExperienceOut] = []
    education: list[EducationOut] = []
    projects: list[ProjectOut] = []

    class Config:
        from_attributes = True


# ── Analytics ─────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_candidates: int
    active_jobs: int
    avg_score: float
    strong_fit_count: int
    confidence_distribution: dict[str, int]
    score_distribution: list[dict]
    weekly_trend: list[dict]


class ActivityLogOut(BaseModel):
    id: UUID
    actor: str
    action: str
    target: str
    log_type: str
    timestamp: datetime

    class Config:
        from_attributes = True


# ── Export ─────────────────────────────────────────────────────

class ExportRequest(BaseModel):
    job_id: UUID
    format: str = Field(..., pattern="^(csv|excel|pdf)$")
    candidate_ids: Optional[list[UUID]] = None


# ── Pagination ────────────────────────────────────────────────

class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    pages: int


# ── Admin ─────────────────────────────────────────────────────

class AdminUserOut(BaseModel):
    id: UUID
    name: str
    email: str
    role: str
    status: str = "Active"
    jobs: int = 0
    last_active: str = ""

class SystemHealth(BaseModel):
    database: str
    redis: str
    embedding_service: str
    status: str
