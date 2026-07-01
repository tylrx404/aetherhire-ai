"""
AetherHire AI — Analytics Router
==================================
Dashboard stats, trends, skill heatmaps, score distributions.
"""

import uuid as _uuid
from collections import Counter

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import User, Job, Candidate, ActivityLog
from app.schemas import DashboardStats, ActivityLogOut
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/dashboard", response_model=DashboardStats)
async def get_dashboard_stats(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Aggregate dashboard statistics for the current user's jobs."""
    # Get user's jobs
    jobs_result = await db.execute(select(Job).where(Job.owner_id == user.id))
    jobs = jobs_result.scalars().all()
    job_ids = [j.id for j in jobs]

    if not job_ids:
        return DashboardStats(
            total_candidates=0, active_jobs=0, avg_score=0.0,
            strong_fit_count=0, confidence_distribution={},
            score_distribution=[], weekly_trend=[],
        )

    # Total candidates
    count_result = await db.execute(
        select(func.count(Candidate.id)).where(Candidate.job_id.in_(job_ids))
    )
    total = count_result.scalar() or 0

    # Average score
    avg_result = await db.execute(
        select(func.avg(Candidate.final_score)).where(Candidate.job_id.in_(job_ids), Candidate.final_score.isnot(None))
    )
    avg_score = round(float(avg_result.scalar() or 0), 1)

    # Strong fit count
    strong_result = await db.execute(
        select(func.count(Candidate.id)).where(
            Candidate.job_id.in_(job_ids),
            Candidate.hiring_confidence == "Strong Fit",
        )
    )
    strong_count = strong_result.scalar() or 0

    # Confidence distribution
    conf_result = await db.execute(
        select(Candidate.hiring_confidence, func.count(Candidate.id))
        .where(Candidate.job_id.in_(job_ids), Candidate.hiring_confidence.isnot(None))
        .group_by(Candidate.hiring_confidence)
    )
    confidence_dist = {row[0]: row[1] for row in conf_result.all()}

    # Score distribution (top 12 by score)
    score_result = await db.execute(
        select(Candidate.name, Candidate.final_score)
        .where(Candidate.job_id.in_(job_ids), Candidate.final_score.isnot(None))
        .order_by(Candidate.final_score.desc())
        .limit(12)
    )
    score_dist = [{"name": r[0].split()[0], "score": round(float(r[1]))} for r in score_result.all()]

    # Weekly trend (simulated from applied_at dates)
    from datetime import datetime, timedelta, timezone
    now = datetime.now(timezone.utc)
    weekly = []
    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    for i in range(7):
        day_start = now - timedelta(days=6 - i)
        day_end = day_start + timedelta(days=1)
        app_result = await db.execute(
            select(func.count(Candidate.id)).where(
                Candidate.job_id.in_(job_ids),
                Candidate.applied_at >= day_start,
                Candidate.applied_at < day_end,
            )
        )
        ranked_result = await db.execute(
            select(func.count(Candidate.id)).where(
                Candidate.job_id.in_(job_ids),
                Candidate.applied_at >= day_start,
                Candidate.applied_at < day_end,
                Candidate.final_score.isnot(None),
            )
        )
        weekly.append({
            "day": days[i],
            "applications": app_result.scalar() or 0,
            "ranked": ranked_result.scalar() or 0,
        })

    return DashboardStats(
        total_candidates=total,
        active_jobs=len([j for j in jobs if j.status != "draft"]),
        avg_score=avg_score,
        strong_fit_count=strong_count,
        confidence_distribution=confidence_dist,
        score_distribution=score_dist,
        weekly_trend=weekly,
    )


@router.get("/skill-heatmap")
async def get_skill_heatmap(
    job_id: _uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate a skill × candidate heatmap for visualization.
    Returns top skills and which candidates have them.
    """
    from app.models import CandidateSkill
    from sqlalchemy.orm import selectinload

    result = await db.execute(
        select(Candidate)
        .where(Candidate.job_id == job_id)
        .options(selectinload(Candidate.skills))
        .order_by(Candidate.rank.asc().nullslast())
        .limit(15)
    )
    candidates = result.scalars().all()

    # Count skill frequency
    skill_counts: Counter = Counter()
    for c in candidates:
        for s in c.skills:
            skill_counts[s.skill] += 1

    # Top 10 skills
    top_skills = [s for s, _ in skill_counts.most_common(10)]

    # Build heatmap data
    heatmap = []
    for c in candidates:
        candidate_skills = {s.skill for s in c.skills}
        heatmap.append({
            "name": c.name,
            "skills": [s if s in candidate_skills else "" for s in top_skills],
            "scores": [1 if s in candidate_skills else 0 for s in top_skills],
        })

    return {"skills": top_skills, "candidates": heatmap}


@router.get("/logs", response_model=list[ActivityLogOut])
async def get_activity_logs(
    limit: int = Query(50, ge=1, le=200),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get recent activity logs for the current user's workspace."""
    result = await db.execute(
        select(ActivityLog)
        .where(ActivityLog.user_id == user.id)
        .order_by(ActivityLog.timestamp.desc())
        .limit(limit)
    )
    logs = result.scalars().all()
    return [ActivityLogOut.model_validate(l) for l in logs]
