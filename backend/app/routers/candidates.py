"""
AetherHire AI — Candidates Router
====================================
List, search, filter, and view individual candidates.
"""

import uuid as _uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, or_, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models import User, Candidate, CandidateSkill, Job
from app.schemas import CandidateOut
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/candidates", tags=["Candidates"])


@router.get("/job/{job_id}", response_model=list[CandidateOut])
async def list_candidates(
    job_id: _uuid.UUID,
    search: Optional[str] = Query(None, description="Search by name, skill, or headline"),
    confidence: Optional[str] = Query(None, description="Filter by hiring confidence tier"),
    min_experience: Optional[int] = Query(None),
    max_experience: Optional[int] = Query(None),
    skill: Optional[str] = Query(None, description="Filter by skill name"),
    location: Optional[str] = Query(None),
    sort_by: str = Query("rank", description="Sort field: rank, name, experience, score"),
    sort_order: str = Query("asc", description="asc or desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    List candidates for a job with full search, filter, and sorting.
    """
    # Verify job access
    job_result = await db.execute(select(Job).where(Job.id == job_id))
    if not job_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Job not found")

    # Build query
    q = (
        select(Candidate)
        .where(Candidate.job_id == job_id)
        .options(
            selectinload(Candidate.skills),
            selectinload(Candidate.experience_entries),
            selectinload(Candidate.education_entries),
            selectinload(Candidate.project_entries),
        )
    )

    # Search filter
    if search:
        search_pattern = f"%{search}%"
        q = q.where(
            or_(
                Candidate.name.ilike(search_pattern),
                Candidate.headline.ilike(search_pattern),
                Candidate.email.ilike(search_pattern),
            )
        )

    # Confidence filter
    if confidence:
        q = q.where(Candidate.hiring_confidence == confidence)

    # Experience filter
    if min_experience is not None:
        q = q.where(Candidate.years_experience >= min_experience)
    if max_experience is not None:
        q = q.where(Candidate.years_experience <= max_experience)

    # Location filter
    if location:
        q = q.where(Candidate.location.ilike(f"%{location}%"))

    # Sorting
    sort_col = {
        "rank": Candidate.rank,
        "name": Candidate.name,
        "experience": Candidate.years_experience,
        "score": Candidate.final_score,
    }.get(sort_by, Candidate.rank)
    if sort_order == "desc":
        q = q.order_by(sort_col.desc().nullslast())
    else:
        q = q.order_by(sort_col.asc().nullsfirst())

    # Pagination
    offset = (page - 1) * page_size
    q = q.offset(offset).limit(page_size)

    result = await db.execute(q)
    candidates = result.scalars().all()

    # Skill filter (post-query, since skills are in a separate table)
    if skill:
        skill_lower = skill.lower()
        candidates = [
            c for c in candidates
            if any(skill_lower in s.skill.lower() for s in c.skills)
        ]

    # Serialize
    out = []
    for c in candidates:
        d = CandidateOut.model_validate(c)
        d.skills = [s.skill for s in c.skills]
        out.append(d)

    return out


@router.get("/{candidate_id}", response_model=CandidateOut)
async def get_candidate(
    candidate_id: _uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get full candidate detail with all parsed data and AI insights."""
    result = await db.execute(
        select(Candidate)
        .where(Candidate.id == candidate_id)
        .options(
            selectinload(Candidate.skills),
            selectinload(Candidate.experience_entries),
            selectinload(Candidate.education_entries),
            selectinload(Candidate.project_entries),
        )
    )
    candidate = result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    d = CandidateOut.model_validate(candidate)
    d.skills = [s.skill for s in candidate.skills]
    return d
