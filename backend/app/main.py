"""
AetherHire AI — FastAPI Application
======================================
Production-ready recruitment intelligence platform.
"""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.database import init_db
from app.routers import auth, jobs, candidates, analytics, admin

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup / shutdown lifecycle."""
    # Startup
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    await init_db()
    print(f"✅  AetherHire AI v{settings.APP_VERSION} started on {settings.HOST}:{settings.PORT}")
    yield
    # Shutdown
    print("🛑  AetherHire AI shutting down...")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="""
## AetherHire AI — The Future of Intelligent Hiring

AI recruitment platform with semantic ranking, hybrid scoring,
and explainable candidate matching.

### Features
- **Semantic Similarity** — Sentence-transformer embeddings + FAISS
- **Hybrid Scoring** — Weighted multi-signal ranking engine
- **Resume Parsing** — PDF/DOCX structured extraction
- **JD Parsing** — Automatic requirement extraction
- **Analytics** — Live dashboards, heatmaps, and trends
- **Export** — CSV, Excel, PDF reports

### Stack
FastAPI · PostgreSQL · Redis · Sentence-Transformers · FAISS · Scikit-learn
    """,
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ── CORS ───────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Global Error Handler ───────────────────────────────────────

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal server error: {str(exc)}"},
    )


# ── Rate Limiting Middleware ───────────────────────────────────

_rate_store: dict[str, list[float]] = {}

@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    """Simple in-memory rate limiter. Use Redis in production."""
    import time
    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    window = 60.0

    if client_ip not in _rate_store:
        _rate_store[client_ip] = []

    # Clean old entries
    _rate_store[client_ip] = [t for t in _rate_store[client_ip] if now - t < window]

    if len(_rate_store[client_ip]) >= settings.RATE_LIMIT_PER_MINUTE:
        return JSONResponse(
            status_code=429,
            content={"detail": "Rate limit exceeded. Please wait before making more requests."},
        )

    _rate_store[client_ip].append(now)
    response = await call_next(request)
    return response


# ── Request Logging Middleware ──────────────────────────────────

@app.middleware("http")
async def logging_middleware(request: Request, call_next):
    """Log all API requests."""
    import time
    start = time.time()
    response = await call_next(request)
    elapsed = round((time.time() - start) * 1000, 1)
    if request.url.path.startswith("/api"):
        print(f"[{request.method}] {request.url.path} → {response.status_code} ({elapsed}ms)")
    return response


# ── Register Routers ───────────────────────────────────────────

app.include_router(auth.router)
app.include_router(jobs.router)
app.include_router(candidates.router)
app.include_router(analytics.router)
app.include_router(admin.router)


# ── Health Check ────────────────────────────────────────────────

@app.get("/api/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
    }


# ── Serve static frontend (production) ─────────────────────────

# Mount the built frontend if dist exists
dist_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "dist")
if os.path.exists(dist_path):
    app.mount("/", StaticFiles(directory=dist_path, html=True), name="frontend")
