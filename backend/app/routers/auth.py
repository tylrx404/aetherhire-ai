"""
AetherHire AI — Auth Router
=============================
JWT login, signup, Google OAuth, OTP flow, profile management.
"""

from uuid import uuid4
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import User, UserSettings, ActivityLog
from app.schemas import (
    UserCreate, UserLogin, GoogleLoginRequest, TokenResponse, UserOut,
    OtpRequest, OtpVerify, WeightsUpdate, SettingsOut,
)
from app.dependencies import (
    hash_password, verify_password, create_access_token,
    get_current_user,
)
from app.config import get_settings

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
settings = get_settings()

# ── In-memory OTP store (replace with Redis in production) ─────
_otp_store: dict[str, str] = {}


@router.post("/signup", response_model=TokenResponse)
async def signup(data: UserCreate, db: AsyncSession = Depends(get_db)):
    """Register a new recruiter account."""
    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        id=uuid4(),
        name=data.name,
        email=data.email,
        hashed_password=hash_password(data.password),
        role="recruiter",
        company=data.company,
        title="Recruiter",
        avatar_seed=data.name.strip().lower().replace(" ", "-"),
    )
    db.add(user)
    await db.flush()

    # Create default settings
    settings_obj = UserSettings(id=uuid4(), user_id=user.id)
    db.add(settings_obj)
    db.add(ActivityLog(
        id=uuid4(), user_id=user.id, actor=user.name,
        action="signed up", target=data.email, log_type="auth",
    ))
    await db.flush()

    token = create_access_token(str(user.id), user.email, user.role)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenResponse)
async def login(data: UserLogin, db: AsyncSession = Depends(get_db)):
    """Authenticate with email + password, returns JWT."""
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()
    if not user or not user.hashed_password:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account suspended")

    db.add(ActivityLog(
        id=uuid4(), user_id=user.id, actor=user.name,
        action="logged in", target=data.email, log_type="auth",
    ))
    token = create_access_token(str(user.id), user.email, user.role)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/google", response_model=TokenResponse)
async def google_login(data: GoogleLoginRequest, db: AsyncSession = Depends(get_db)):
    """Authenticate / register via Google OAuth token."""
    # In production: verify the Google token with google-auth library
    # For now: accept any token and create/find user
    # from google.oauth2 import id_token
    # info = id_token.verify_oauth2_token(data.token, requests.Request(), settings.GOOGLE_CLIENT_ID)

    # Demo: create a demo Google user
    email = "ananya.sharma@gmail.com"
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    if not user:
        user = User(
            id=uuid4(), name="Ananya Sharma", email=email,
            role="recruiter", company="Google Cloud India",
            title="Head of Talent Intelligence",
            avatar_seed="ananya-sharma-google", google_id="demo-google-id",
        )
        db.add(user)
        await db.flush()
        db.add(UserSettings(id=uuid4(), user_id=user.id))
        db.add(ActivityLog(
            id=uuid4(), user_id=user.id, actor=user.name,
            action="signed up via Google", target=email, log_type="auth",
        ))

    token = create_access_token(str(user.id), user.email, user.role)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/request-otp")
async def request_otp(data: OtpRequest, db: AsyncSession = Depends(get_db)):
    """Send a 6-digit OTP to the given email. (Demo: returns code in response.)"""
    import random
    code = f"{random.randint(100000, 999999)}"
    _otp_store[data.email] = code
    # In production: send via email/SMS via SendGrid/Twilio
    return {"message": f"OTP sent to {data.email}", "otp_demo": code}


@router.post("/verify-otp")
async def verify_otp(data: OtpVerify):
    """Verify the OTP code."""
    expected = _otp_store.get(data.email)
    if not expected or expected != data.code:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")
    del _otp_store[data.email]
    return {"verified": True, "message": "OTP verified successfully"}


@router.get("/me", response_model=UserOut)
async def get_me(user: User = Depends(get_current_user)):
    """Get the current authenticated user's profile."""
    return UserOut.model_validate(user)


@router.put("/me", response_model=UserOut)
async def update_me(
    name: str | None = None,
    company: str | None = None,
    title: str | None = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update the current user's profile."""
    if name:
        user.name = name
    if company:
        user.company = company
    if title:
        user.title = title
    user.updated_at = datetime.now(timezone.utc)
    return UserOut.model_validate(user)


@router.get("/settings", response_model=SettingsOut)
async def get_settings_endpoint(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Get the current user's ranking weights & notification preferences."""
    result = await db.execute(select(UserSettings).where(UserSettings.user_id == user.id))
    s = result.scalar_one_or_none()
    if not s:
        s = UserSettings(id=uuid4(), user_id=user.id)
        db.add(s)
        await db.flush()
    return SettingsOut(
        weights=WeightsUpdate(**s.to_weights_dict()),
        notifications_email=s.notifications_email,
        notifications_weekly_digest=s.notifications_weekly_digest,
        notifications_ranking_complete=s.notifications_ranking_complete,
        notifications_new_applicant=s.notifications_new_applicant,
    )


@router.put("/settings/weights")
async def update_weights(
    weights: WeightsUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update scoring weights. Triggers re-ranking of all active jobs."""
    result = await db.execute(select(UserSettings).where(UserSettings.user_id == user.id))
    s = result.scalar_one_or_none()
    if not s:
        s = UserSettings(id=uuid4(), user_id=user.id)
        db.add(s)
    s.weight_semantic = weights.semantic
    s.weight_skill = weights.skill
    s.weight_experience = weights.experience
    s.weight_projects = weights.projects
    s.weight_education = weights.education
    s.weight_certifications = weights.certifications
    s.weight_career_growth = weights.career_growth
    s.updated_at = datetime.now(timezone.utc)
    return {"message": "Weights updated — rankings will recalculate on next request", "weights": weights.model_dump()}
