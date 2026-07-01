"""
AetherHire AI — Admin Router
================================
User management, system health, AI usage monitoring.
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import User, Job, Candidate, ActivityLog, UserSettings
from app.schemas import AdminUserOut, SystemHealth
from app.dependencies import get_current_admin

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/users", response_model=list[AdminUserOut])
async def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """List all users with job counts (admin only)."""
    offset = (page - 1) * page_size
    result = await db.execute(
        select(User).where(User.is_active == True).order_by(User.created_at.desc()).offset(offset).limit(page_size)
    )
    users = result.scalars().all()

    out = []
    for u in users:
        job_count_result = await db.execute(
            select(func.count(Job.id)).where(Job.owner_id == u.id)
        )
        out.append(AdminUserOut(
            id=u.id, name=u.name, email=u.email, role=u.role,
            status="Active" if u.is_active else "Suspended",
            jobs=job_count_result.scalar() or 0,
            last_active=str(u.updated_at) if u.updated_at else "—",
        ))
    return out


@router.put("/users/{user_id}/role")
async def update_user_role(
    user_id: str,
    new_role: str = Query(..., description="New role: recruiter, admin, hiring_manager"),
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Change a user's role (admin only)."""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.role = new_role
    return {"message": f"Updated {user.name}'s role to {new_role}"}


@router.put("/users/{user_id}/suspend")
async def suspend_user(
    user_id: str,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Suspend a user account (admin only)."""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = False
    return {"message": f"{user.name} has been suspended"}


@router.get("/health", response_model=SystemHealth)
async def system_health(admin: User = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    """Check system health: DB, Redis, embedding service."""
    db_status = "ok"
    redis_status = "ok"
    embedding_status = "ok"

    # Check DB
    try:
        await db.execute(select(func.now()))
    except Exception:
        db_status = "error"

    # Check Redis
    try:
        from app.config import get_settings
        import redis.asyncio as aioredis
        r = aioredis.from_url(get_settings().REDIS_URL)
        await r.ping()
        await r.close()
    except Exception:
        redis_status = "unavailable"

    # Check embedding service
    try:
        from app.services.ai_engine import _get_model
        _get_model()
    except Exception:
        embedding_status = "unavailable"

    return SystemHealth(
        database=db_status,
        redis=redis_status,
        embedding_service=embedding_status,
        status="healthy" if db_status == "ok" else "degraded",
    )


@router.get("/ai-usage")
async def ai_usage(admin: User = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    """Report AI pipeline usage statistics."""
    # Count candidates processed
    total_cands = await db.execute(select(func.count(Candidate.id)))
    scored_cands = await db.execute(select(func.count(Candidate.id)).where(Candidate.final_score.isnot(None)))
    embedded_cands = await db.execute(select(func.count(Candidate.id)).where(Candidate.embedding != None))

    total_jobs = await db.execute(select(func.count(Job.id)))

    return {
        "total_candidates_processed": total_cands.scalar() or 0,
        "candidates_scored": scored_cands.scalar() or 0,
        "candidates_embedded": embedded_cands.scalar() or 0,
        "total_jobs": total_jobs.scalar() or 0,
        "pipeline_stages": [
            {"name": "Resume Parsing", "count": total_cands.scalar() or 0},
            {"name": "Embedding Generation", "count": embedded_cands.scalar() or 0},
            {"name": "Scoring & Ranking", "count": scored_cands.scalar() or 0},
            {"name": "LLM Explanations", "count": scored_cands.scalar() or 0},
        ],
    }
