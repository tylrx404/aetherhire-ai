"""
AetherHire AI — Jobs Router
==============================
Create, list, rank job requisitions.
Handles resume upload, parsing, embedding, and the full AI pipeline.
"""

import os
import uuid as _uuid
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models import (
    User, Job, Candidate, CandidateSkill, CandidateExperience,
    CandidateEducation, CandidateProject, CandidateEmbedding,
    JobEmbedding, ActivityLog, UserSettings,
)
from app.schemas import JobCreate, JobOut, CandidateOut
from app.dependencies import get_current_user
from app.services.parsers import parse_resume, parse_job_description
from app.services.ai_engine import (
    generate_embedding, score_candidate, rank_candidates,
)
from app.config import get_settings

router = APIRouter(prefix="/api/jobs", tags=["Jobs"])
settings = get_settings()


@router.get("", response_model=list[JobOut])
async def list_jobs(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all jobs for the current user."""
    result = await db.execute(
        select(Job)
        .where(Job.owner_id == user.id)
        .options(selectinload(Job.candidates))
        .order_by(Job.created_at.desc())
    )
    jobs = result.scalars().all()
    out = []
    for j in jobs:
        d = JobOut.model_validate(j)
        d.candidate_count = len(j.candidates)
        out.append(d)
    return out


@router.post("", response_model=JobOut)
async def create_job(
    data: JobCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new job requisition."""
    job = Job(
        id=uuid4(),
        owner_id=user.id,
        title=data.title,
        company=data.company,
        location=data.location,
        seniority=data.seniority,
        employment_type=data.employment_type,
        description=data.description,
        must_have_skills=data.must_have_skills,
        nice_to_have_skills=data.nice_to_have_skills,
        min_experience=data.min_experience,
        status="draft",
    )
    db.add(job)

    # Generate and store JD embedding
    jd_text = f"{data.title} {data.description} {' '.join(data.must_have_skills)} {' '.join(data.nice_to_have_skills)}"
    try:
        vec = generate_embedding(jd_text)
        db.add(JobEmbedding(id=uuid4(), job_id=job.id, vector=vec, model_name=settings.EMBEDDING_MODEL))
    except Exception:
        pass  # Embedding service may not be available in all environments

    db.add(ActivityLog(
        id=uuid4(), user_id=user.id, actor=user.name,
        action="created requisition", target=data.title, log_type="upload",
    ))
    await db.flush()
    out = JobOut.model_validate(job)
    out.candidate_count = 0
    return out


@router.get("/{job_id}", response_model=JobOut)
async def get_job(
    job_id: _uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a single job by ID."""
    result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user.id).options(selectinload(Job.candidates))
    )
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    out = JobOut.model_validate(job)
    out.candidate_count = len(job.candidates)
    return out


@router.post("/{job_id}/upload-resumes")
async def upload_resumes(
    job_id: _uuid.UUID,
    files: list[UploadFile] = File(...),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload resumes (PDF/DOCX/TXT) for a job.
    Each file is parsed, embedded, scored, and stored as a new candidate.
    """
    # Verify job ownership
    result = await db.execute(select(Job).where(Job.id == job_id, Job.owner_id == user.id))
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    # Get user weights
    w_result = await db.execute(select(UserSettings).where(UserSettings.user_id == user.id))
    user_settings = w_result.scalar_one_or_none()
    weights = user_settings.to_weights_dict() if user_settings else None

    # Get JD embedding
    je_result = await db.execute(select(JobEmbedding).where(JobEmbedding.job_id == job_id))
    jd_emb_row = je_result.scalar_one_or_none()
    jd_embedding = jd_emb_row.vector if jd_emb_row else None

    # Create upload directory
    upload_dir = os.path.join(settings.UPLOAD_DIR, str(job_id))
    os.makedirs(upload_dir, exist_ok=True)

    candidates_created = []
    jd_text = f"{job.title} {job.description} {' '.join(job.must_have_skills)} {' '.join(job.nice_to_have_skills)}"

    for file in files:
        content = await file.read()

        # Save file to disk
        file_path = os.path.join(upload_dir, file.filename or "resume.bin")
        with open(file_path, "wb") as f:
            f.write(content)

        # Parse resume
        parsed = parse_resume(file.filename or "resume.txt", content)

        # Create candidate
        candidate = Candidate(
            id=uuid4(),
            job_id=job_id,
            name=parsed.get("name", ""),
            email=parsed.get("email", ""),
            phone=parsed.get("phone", ""),
            location=parsed.get("location", ""),
            linkedin=parsed.get("linkedin", ""),
            github=parsed.get("github", ""),
            current_role=parsed.get("current_role", ""),
            avatar_seed=(parsed.get("name") or parsed.get("email") or (file.filename or "candidate")).strip().lower().replace(" ", "-"),
            headline=parsed.get("headline", "")[:500],
            years_experience=parsed.get("years_experience", 0),
            certifications=parsed.get("certifications", []),
            resume_text=parsed.get("resume_text", ""),
            resume_filename=file.filename or "",
        )
        db.add(candidate)
        await db.flush()  # Get candidate.id

        # Add parsed relationships
        for skill in parsed.get("skills", []):
            db.add(CandidateSkill(id=uuid4(), candidate_id=candidate.id, skill=skill))
        for exp in parsed.get("experience", []):
            db.add(CandidateExperience(
                id=uuid4(), candidate_id=candidate.id,
                company=exp.get("company", ""), title=exp.get("title", ""),
                start_date=exp.get("start_date", ""), end_date=exp.get("end_date", ""),
                bullets=exp.get("bullets", []),
            ))
        for edu in parsed.get("education", []):
            db.add(CandidateEducation(
                id=uuid4(), candidate_id=candidate.id,
                school=edu.get("school", ""), degree=edu.get("degree", ""),
                year=edu.get("year", ""),
            ))
        for proj in parsed.get("projects", []):
            db.add(CandidateProject(
                id=uuid4(), candidate_id=candidate.id,
                name=proj.get("name", ""), description=proj.get("description", ""),
                tech=proj.get("tech", []),
            ))

        # Generate and store embedding
        candidate_embedding = None
        try:
            emb_vec = generate_embedding(parsed.get("resume_text", ""))
            db.add(CandidateEmbedding(
                id=uuid4(), candidate_id=candidate.id,
                vector=emb_vec, model_name=settings.EMBEDDING_MODEL,
            ))
            candidate_embedding = emb_vec
        except Exception:
            pass

        # Score candidate
        try:
            scores = score_candidate(
                jd_text=jd_text,
                jd_must_have=job.must_have_skills,
                jd_nice_to_have=job.nice_to_have_skills,
                jd_min_exp=job.min_experience,
                candidate_resume_text=parsed.get("resume_text", ""),
                candidate_skills=parsed.get("skills", []),
                candidate_years=parsed.get("years_experience", 0),
                candidate_experience=parsed.get("experience", []),
                candidate_projects=parsed.get("projects", []),
                candidate_education=parsed.get("education", []),
                jd_embedding=jd_embedding,
                candidate_embedding=candidate_embedding,
                weights=weights,
            )
            for key, val in scores.items():
                if hasattr(candidate, key):
                    setattr(candidate, key, val)
        except Exception:
            pass

        candidates_created.append(candidate)

    # Update job status and flush
    job.status = "ranked"

    # Assign ranks
    all_result = await db.execute(
        select(Candidate).where(Candidate.job_id == job_id).order_by(Candidate.final_score.desc().nullslast())
    )
    all_candidates = all_result.scalars().all()
    for i, c in enumerate(all_candidates):
        c.rank = i + 1

    db.add(ActivityLog(
        id=uuid4(), user_id=user.id, actor=user.name,
        action=f"uploaded {len(files)} resumes",
        target=job.title, log_type="upload",
    ))
    await db.flush()

    return {
        "message": f"Successfully processed {len(files)} resumes",
        "candidates_created": len(candidates_created),
        "job_id": str(job_id),
    }


@router.post("/{job_id}/rank")
async def rerank_job(
    job_id: _uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Re-rank all candidates for a job (e.g., after weight changes)."""
    result = await db.execute(select(Job).where(Job.id == job_id, Job.owner_id == user.id))
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    # Get weights
    w_result = await db.execute(select(UserSettings).where(UserSettings.user_id == user.id))
    user_settings = w_result.scalar_one_or_none()
    weights = user_settings.to_weights_dict() if user_settings else None

    # Get JD embedding
    je_result = await db.execute(select(JobEmbedding).where(JobEmbedding.job_id == job_id))
    jd_emb_row = je_result.scalar_one_or_none()
    jd_embedding = jd_emb_row.vector if jd_emb_row else None

    jd_text = f"{job.title} {job.description} {' '.join(job.must_have_skills)} {' '.join(job.nice_to_have_skills)}"

    # Get all candidates with their relationships
    cand_result = await db.execute(
        select(Candidate)
        .where(Candidate.job_id == job_id)
        .options(
            selectinload(Candidate.skills),
            selectinload(Candidate.experience_entries),
            selectinload(Candidate.education_entries),
            selectinload(Candidate.project_entries),
            selectinload(Candidate.embedding),
        )
    )
    candidates = cand_result.scalars().all()

    for c in candidates:
        skills = [s.skill for s in c.skills]
        exp = [{"title": e.title, "company": e.company, "start_date": e.start_date, "end_date": e.end_date, "bullets": e.bullets} for e in c.experience_entries]
        edu = [{"school": e.school, "degree": e.degree, "year": e.year} for e in c.education_entries]
        projs = [{"name": p.name, "description": p.description, "tech": p.tech} for p in c.project_entries]
        cand_emb = c.embedding.vector if c.embedding else None

        try:
            scores = score_candidate(
                jd_text=jd_text,
                jd_must_have=job.must_have_skills,
                jd_nice_to_have=job.nice_to_have_skills,
                jd_min_exp=job.min_experience,
                candidate_resume_text=c.resume_text or "",
                candidate_skills=skills,
                candidate_years=c.years_experience or 0,
                candidate_experience=exp,
                candidate_projects=projs,
                candidate_education=edu,
                jd_embedding=jd_embedding,
                candidate_embedding=cand_emb,
                weights=weights,
            )
            for key, val in scores.items():
                if hasattr(c, key):
                    setattr(c, key, val)
        except Exception:
            pass

    # Assign ranks
    all_sorted = sorted(candidates, key=lambda x: x.final_score or 0, reverse=True)
    for i, c in enumerate(all_sorted):
        c.rank = i + 1

    job.status = "ranked"
    await db.flush()

    return {"message": f"Re-ranked {len(candidates)} candidates", "job_id": str(job_id)}
