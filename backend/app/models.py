"""
AetherHire AI — SQLAlchemy Models
==================================
Complete data model for the recruitment intelligence platform.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Column, String, Text, Integer, Float, Boolean, DateTime,
    ForeignKey, JSON, Enum as SAEnum, Index,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


def gen_uuid():
    return uuid.uuid4()


# ── User / Auth ────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(512), nullable=True)  # null for Google OAuth
    role = Column(String(50), default="recruiter")  # recruiter | admin
    company = Column(String(255), default="")
    title = Column(String(255), default="")
    avatar_seed = Column(String(255), default="")
    is_active = Column(Boolean, default=True)
    google_id = Column(String(255), nullable=True, unique=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    # Relationships
    jobs = relationship("Job", back_populates="owner", cascade="all, delete-orphan")
    settings = relationship("UserSettings", back_populates="user", uselist=False, cascade="all, delete-orphan")
    activity_logs = relationship("ActivityLog", back_populates="user", cascade="all, delete-orphan")


class UserSettings(Base):
    __tablename__ = "user_settings"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    weight_semantic = Column(Float, default=32.0)
    weight_skill = Column(Float, default=28.0)
    weight_experience = Column(Float, default=16.0)
    weight_projects = Column(Float, default=14.0)
    weight_education = Column(Float, default=6.0)
    weight_certifications = Column(Float, default=0.0)
    weight_career_growth = Column(Float, default=4.0)
    notifications_email = Column(Boolean, default=True)
    notifications_weekly_digest = Column(Boolean, default=True)
    notifications_ranking_complete = Column(Boolean, default=True)
    notifications_new_applicant = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="settings")

    def to_weights_dict(self) -> dict:
        return {
            "semantic": self.weight_semantic,
            "skill": self.weight_skill,
            "experience": self.weight_experience,
            "projects": self.weight_projects,
            "education": self.weight_education,
            "certifications": self.weight_certifications,
            "careerGrowth": self.weight_career_growth,
        }


# ── Job / Requisition ─────────────────────────────────────────

class Job(Base):
    __tablename__ = "jobs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(500), nullable=False)
    company = Column(String(500), default="")
    location = Column(String(500), default="")
    seniority = Column(String(100), default="")
    employment_type = Column(String(100), default="Full-time")
    description = Column(Text, nullable=False)
    must_have_skills = Column(JSON, default=list)
    nice_to_have_skills = Column(JSON, default=list)
    min_experience = Column(Integer, default=0)
    status = Column(String(50), default="draft")  # draft | processing | ranked
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    owner = relationship("User", back_populates="jobs")
    candidates = relationship("Candidate", back_populates="job", cascade="all, delete-orphan")
    embeddings = relationship("JobEmbedding", back_populates="job", cascade="all, delete-orphan")


class JobEmbedding(Base):
    __tablename__ = "job_embeddings"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    job_id = Column(UUID(as_uuid=True), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    vector = Column(JSON, nullable=False)  # stored as list[float]
    model_name = Column(String(255), default="all-MiniLM-L6-v2")
    created_at = Column(DateTime(timezone=True), default=utcnow)

    job = relationship("Job", back_populates="embeddings")


# ── Candidate ─────────────────────────────────────────────────

class Candidate(Base):
    __tablename__ = "candidates"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    job_id = Column(UUID(as_uuid=True), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    email = Column(String(255), default="")
    phone = Column(String(64), default="")
    location = Column(String(255), default="")
    linkedin = Column(String(500), default="")
    github = Column(String(500), default="")
    current_role = Column(String(255), default="")
    avatar_seed = Column(String(255), default="")
    headline = Column(Text, default="")
    years_experience = Column(Integer, default=0)
    certifications = Column(JSON, default=list)
    resume_text = Column(Text, default="")
    resume_filename = Column(String(500), default="")
    applied_at = Column(DateTime(timezone=True), default=utcnow)

    # Scored fields (populated by ranking pipeline)
    semantic_score = Column(Float, nullable=True)
    skill_score = Column(Float, nullable=True)
    experience_score = Column(Float, nullable=True)
    education_score = Column(Float, nullable=True)
    project_score = Column(Float, nullable=True)
    career_growth_score = Column(Float, nullable=True)
    final_score = Column(Float, nullable=True)
    rank = Column(Integer, nullable=True)
    strengths = Column(JSON, nullable=True)
    weaknesses = Column(JSON, nullable=True)
    missing_skills = Column(JSON, nullable=True)
    matched_skills = Column(JSON, nullable=True)
    recommendations = Column(JSON, nullable=True)
    interview_questions = Column(JSON, nullable=True)
    ai_summary = Column(Text, nullable=True)
    hiring_confidence = Column(String(50), nullable=True)
    interview_readiness = Column(Float, nullable=True)

    # Relationships
    job = relationship("Job", back_populates="candidates")
    skills = relationship("CandidateSkill", back_populates="candidate", cascade="all, delete-orphan")
    experience_entries = relationship("CandidateExperience", back_populates="candidate", cascade="all, delete-orphan")
    education_entries = relationship("CandidateEducation", back_populates="candidate", cascade="all, delete-orphan")
    project_entries = relationship("CandidateProject", back_populates="candidate", cascade="all, delete-orphan")
    embedding = relationship("CandidateEmbedding", back_populates="candidate", uselist=False, cascade="all, delete-orphan")


class CandidateSkill(Base):
    __tablename__ = "candidate_skills"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey("candidates.id", ondelete="CASCADE"), nullable=False, index=True)
    skill = Column(String(255), nullable=False)

    candidate = relationship("Candidate", back_populates="skills")


class CandidateExperience(Base):
    __tablename__ = "candidate_experience"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey("candidates.id", ondelete="CASCADE"), nullable=False, index=True)
    company = Column(String(255), default="")
    title = Column(String(255), default="")
    start_date = Column(String(50), default="")
    end_date = Column(String(50), default="")
    bullets = Column(JSON, default=list)

    candidate = relationship("Candidate", back_populates="experience_entries")


class CandidateEducation(Base):
    __tablename__ = "candidate_education"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey("candidates.id", ondelete="CASCADE"), nullable=False, index=True)
    school = Column(String(255), default="")
    degree = Column(String(255), default="")
    year = Column(String(50), default="")

    candidate = relationship("Candidate", back_populates="education_entries")


class CandidateProject(Base):
    __tablename__ = "candidate_projects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey("candidates.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(500), default="")
    description = Column(Text, default="")
    tech = Column(JSON, default=list)

    candidate = relationship("Candidate", back_populates="project_entries")


class CandidateEmbedding(Base):
    __tablename__ = "candidate_embeddings"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey("candidates.id", ondelete="CASCADE"), unique=True, nullable=False)
    vector = Column(JSON, nullable=False)
    model_name = Column(String(255), default="all-MiniLM-L6-v2")
    created_at = Column(DateTime(timezone=True), default=utcnow)

    candidate = relationship("Candidate", back_populates="embedding")


# ── Analytics & Logging ───────────────────────────────────────

class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    actor = Column(String(255), nullable=False)
    action = Column(String(500), nullable=False)
    target = Column(String(500), default="")
    log_type = Column(String(50), default="system")
    timestamp = Column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="activity_logs")


class RankingHistory(Base):
    __tablename__ = "ranking_history"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    job_id = Column(UUID(as_uuid=True), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey("candidates.id", ondelete="CASCADE"), nullable=False)
    rank = Column(Integer, nullable=False)
    final_score = Column(Float, nullable=False)
    weights_snapshot = Column(JSON, nullable=True)
    scored_at = Column(DateTime(timezone=True), default=utcnow)


class ExportHistory(Base):
    __tablename__ = "export_history"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    job_id = Column(UUID(as_uuid=True), ForeignKey("jobs.id", ondelete="SET NULL"), nullable=True)
    format = Column(String(20), nullable=False)  # csv | excel | pdf
    candidate_count = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), default=utcnow)


# ── Indexes ───────────────────────────────────────────────────

Index("ix_candidates_job_score", Candidate.job_id, Candidate.final_score.desc())
Index("ix_candidates_job_rank", Candidate.job_id, Candidate.rank)
