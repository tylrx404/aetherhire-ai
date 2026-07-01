# AetherHire AI

> **The Future of Intelligent Hiring**
>
> AI Recruitment Intelligence Platform that understands resumes and job descriptions the way senior recruiters do — beyond keyword matching.

<p align="center">
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/Next.js%2015-000000?style=for-the-badge&logo=next.js&logoColor=white" />
  <img src="https://img.shields.io/badge/PostgreSQL-336791?style=for-the-badge&logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white" />
  <img src="https://img.shields.io/badge/Sentence%20Transformers-FF6F00?style=for-the-badge&logo=huggingface&logoColor=white" />
  <img src="https://img.shields.io/badge/FAISS-4285F4?style=for-the-badge&logo=meta&logoColor=white" />
  <img src="https://img.shields.io/badge/TailwindCSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" />
</p>

---

## Overview

AetherHire AI is a full-stack AI recruitment platform that reads resumes semantically using sentence-transformer embeddings, performs FAISS-powered vector search, runs a hybrid weighted scoring engine (semantic similarity, skills, experience, projects, education, certifications, career growth), and generates human-readable AI explanations — strengths, weaknesses, missing skills, interview questions, and hiring recommendations.

The project is a polished, production-grade submission for the **India Runs Data & AI Challenge**, designed to look and feel like a YC-backed SaaS (Vercel/Linear/Stripe/OpenAI aesthetic with glassmorphism, animated aurora backgrounds, and Framer Motion micro-interactions).

---

## Architecture

```
┌──────────────────────────────────────────────────────────┐
│  Frontend  (React 19 + Vite + TypeScript + Tailwind v4)  │
│  Framer Motion · Recharts · react-hook-form · Zod        │
└──────────────────────┬───────────────────────────────────┘
                       │  REST / JSON
┌──────────────────────▼───────────────────────────────────┐
│  Backend  (FastAPI + Python 3.12 + SQLAlchemy 2.0 async) │
│  JWT auth · Google OAuth · Resume/JD parsers             │
│  Scoring engine · Export service (CSV/XLSX/PDF)          │
└──────┬─────────────────────┬─────────────────────────────┘
       │                     │
┌──────▼──────┐       ┌──────▼──────┐
│ PostgreSQL  │       │   Redis     │
│ (users, jobs│       │ (cache,     │
│  candidates,│       │  rate limit,│
│  embeddings,│       │  sessions)  │
│  logs)      │       └─────────────┘
└─────────────┘
       │
┌──────▼───────────────────────────────────────────────────┐
│  AI Layer                                                │
│  • Sentence-Transformers (all-MiniLM-L6-v2) embeddings   │
│  • FAISS vector index for similarity search              │
│  • Scikit-learn / NumPy hybrid scoring                   │
│  • OpenAI / Gemini for LLM explanations (optional)       │
└──────────────────────────────────────────────────────────┘
```

## AI Pipeline

```
Upload JD          → Parse JD (skills, seniority, experience)
                   → Generate JD embedding (Sentence-Transformers)
                   → Store embedding in PostgreSQL + FAISS

Upload Resumes     → PDF/DOCX/TXT parsing
                   → Extract name, email, skills, experience,
                     education, projects, certifications
                   → Generate candidate embeddings
                   → FAISS nearest-neighbour search vs JD embedding
                   → Hybrid weighted scoring
                   → LLM explanation generation
                   → Rank + store + analytics
```

**Scoring Weights** (configurable via the Settings page):

| Signal               | Default Weight |
|----------------------|---------------|
| Semantic Similarity  | 32%           |
| Skill Match          | 28%           |
| Experience           | 16%           |
| Project Relevance    | 14%           |
| Education            | 6%            |
| Certifications       | 0%            |
| Career Growth        | 4%            |
| **Total**            | **100%**      |

---

## Repository Structure

```
/
├── backend/                       # FastAPI backend
│   ├── app/
│   │   ├── main.py                # FastAPI app + middleware
│   │   ├── config.py              # Pydantic Settings
│   │   ├── database.py            # SQLAlchemy async engine
│   │   ├── models.py              # SQLAlchemy ORM models
│   │   ├── schemas.py             # Pydantic request/response schemas
│   │   ├── dependencies.py        # Auth, DB dependencies
│   │   ├── routers/
│   │   │   ├── auth.py            # Signup, login, JWT, Google OAuth
│   │   │   ├── jobs.py            # CRUD + resume upload + ranking
│   │   │   ├── candidates.py      # List/search/filter candidates
│   │   │   ├── analytics.py       # Dashboard stats, heatmaps, logs
│   │   │   └── admin.py           # User management, system health
│   │   ├── services/
│   │   │   ├── parsers.py         # Resume + JD NLP parsers
│   │   │   ├── ai_engine.py       # Embeddings, FAISS, scoring
│   │   │   └── export_service.py  # CSV / Excel / PDF
│   │   └── __main__.py            # `python -m app`
│   ├── alembic/                   # Database migrations
│   ├── requirements.txt           # Python dependencies
│   ├── Dockerfile                 # Backend Docker image
│   └── .env.example
│
├── src/                           # React frontend
│   ├── components/
│   │   ├── charts/                # Recharts wrappers
│   │   ├── landing/               # Landing page sections
│   │   ├── layout/                # Navbar, Footer, DashboardShell
│   │   ├── ui.tsx                 # Button, Card, Badge, Input, etc.
│   │   └── visual.tsx             # Aurora background, GlowCard
│   ├── lib/
│   │   ├── types.ts               # TypeScript types
│   │   ├── ai.ts                  # Client-side scoring (fallback)
│   │   ├── api.ts                 # FastAPI client + fallback store
│   │   ├── auth.tsx               # JWT auth context
│   │   ├── jobContext.tsx         # Job/candidate state
│   │   ├── parsers.ts             # In-browser resume & JD parser
│   │   ├── store.ts               # Persistent localStorage store
│   │   ├── content.ts             # Static landing copy
│   │   └── export.ts              # CSV/Excel/PDF export
│   ├── pages/
│   │   ├── LandingPage.tsx
│   │   ├── auth/                  # Login, Signup, OTP, Forgot
│   │   ├── dashboard/             # Home, Upload, Ranking, Candidate, Analytics, Settings, Profile
│   │   ├── admin/AdminPage.tsx
│   │   └── NotFoundPage.tsx
│   └── App.tsx                    # Routing + providers
│
├── docker-compose.yml             # One-command full stack
├── Dockerfile                     # Frontend (Nginx)
└── README.md
```

---

## Features

### Frontend
- **Glassmorphic dark UI** with animated aurora / mesh gradient background
- **Landing page**: Hero with live dashboard preview, stats, features, 10-step pipeline, recruiter workflow, testimonials, pricing, CTA, footer
- **Authentication**: Login, Signup, Forgot Password, OTP verification, Google login
- **Dashboard**: Overview with live charts, activity log, top candidates
- **Upload JD & Resumes**: Drag-and-drop PDF/DOCX/TXT upload with per-file parsing status and animated 9-stage AI pipeline visualization
- **Candidate Ranking**: Sortable, searchable, filterable table with confidence badges and score rings; CSV/Excel/PDF export
- **Candidate Detail**: AI summary, radar chart, strengths/weaknesses, missing skills, interview questions, career timeline, projects, parsed resume text
- **Analytics**: Pie / bar / radar / heatmap / trend charts, all live from data
- **Settings**: Scoring weight sliders that *dynamically* re-rank candidates and persist to DB
- **Admin Panel**: User management, system health, AI usage, audit logs
- **Fully responsive** (mobile to desktop), smooth Framer Motion animations

### Backend
- **FastAPI** with auto-generated Swagger at `/docs` and ReDoc at `/redoc`
- **PostgreSQL + SQLAlchemy 2.0 async** with full relational schema (users, jobs, candidates, skills, experience, education, projects, embeddings, logs, ranking history, exports)
- **Redis** for caching, rate limiting, session support
- **JWT authentication** with bcrypt password hashing + Google OAuth endpoint
- **Resume parser**: PDF/DOCX parsing, extracts name, email, phone, location, LinkedIn, GitHub, skills, experience, education, projects
- **JD parser**: Extracts must-have / nice-to-have skills, min experience, seniority, location
- **Embeddings**: `sentence-transformers/all-MiniLM-L6-v2` (384-dim, normalized)
- **FAISS vector index** for fast semantic search
- **Hybrid weighted scoring** engine with configurable weights
- **Exports**: CSV (streamed), XLSX (openpyxl), PDF (reportlab)
- **Rate limiting**, CORS, global error handling, request logging middleware
- **Alembic** migrations ready
- **Admin endpoints** for user management and system health

---

## Quick Start — Docker (recommended)

```bash
# Clone the repo and run the full stack
git clone <repo-url>
cd aetherhire-ai
docker-compose up --build
```

Then open:

| Service     | URL                                   |
|-------------|---------------------------------------|
| Frontend    | http://localhost:3000                 |
| Backend API | http://localhost:8000                 |
| Swagger UI  | http://localhost:8000/docs            |
| ReDoc       | http://localhost:8000/redoc           |

This spins up PostgreSQL (port 5432), Redis (6379), the FastAPI backend (8000), and the React frontend served by Nginx (3000).

---

## Quick Start — Local Development

### Prerequisites
- Node.js 20+
- Python 3.11+
- PostgreSQL 14+
- Redis 7+ (optional; app runs without it)

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate     # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Pre-download the embedding model (optional; happens on first request)
python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"

# Configure environment
cp .env.example .env
# Edit .env with your Postgres/Redis credentials

# Initialize DB (tables auto-created on startup)
python -m app
# Or with uvicorn directly for auto-reload:
# uvicorn app.main:app --reload --port 8000
```

### 2. Frontend

```bash
cd ..            # project root
npm install
npm run dev      # http://localhost:5173
npm run build    # production build → dist/
```

The Vite dev server proxies `/api` requests to `http://localhost:8000` automatically (set `VITE_API_URL` to override).

---

## API Endpoints (summary)

All endpoints under `/api`:

| Method   | Path                                   | Description                          |
|----------|----------------------------------------|--------------------------------------|
| POST     | `/auth/signup`                         | Register a new recruiter             |
| POST     | `/auth/login`                          | Email/password login → JWT           |
| POST     | `/auth/google`                         | Google OAuth login                   |
| POST     | `/auth/request-otp`                    | Request password reset OTP           |
| POST     | `/auth/verify-otp`                     | Verify OTP                           |
| GET      | `/auth/me`                             | Current user profile                 |
| GET/PUT  | `/auth/settings`, `/auth/settings/weights` | Ranking weights & prefs          |
| GET/POST | `/jobs`, `/jobs/{id}`                  | List / create jobs                   |
| POST     | `/jobs/{id}/upload-resumes`            | Multi-file resume upload + parse     |
| POST     | `/jobs/{id}/rank`                      | Re-run ranking (after weight change) |
| GET      | `/candidates/job/{jobId}`              | List/search/filter/sort candidates   |
| GET      | `/candidates/{id}`                     | Candidate detail with AI insights    |
| GET      | `/analytics/dashboard`                 | Aggregate dashboard stats            |
| GET      | `/analytics/skill-heatmap`             | Skill × candidate heatmap data       |
| GET      | `/analytics/logs`                      | Activity audit trail                 |
| GET      | `/admin/users`, `/admin/health`        | Admin-only endpoints                 |

Full interactive documentation: run the backend and visit http://localhost:8000/docs.

---

## Data Persistence

- **With backend**: All data is written to PostgreSQL. Refreshing the browser never loses data.
- **Standalone frontend** (i.e. when running `npm run dev` without starting the backend): all data is persisted to `localStorage` under the key `aetherhire_persistent_v1`, and the in-browser resume parser runs when you upload files. Your uploaded resumes, parsed candidates, ranking weights, and job requisitions all survive a hard refresh.

---

## Security

- Bcrypt password hashing
- JWT access tokens (7-day default, configurable)
- SQL injection protection via SQLAlchemy ORM
- Input validation via Pydantic v2
- CORS whitelist
- Rate limiting (120 req/min/IP by default, configurable)
- Row-level authorization (users can only access their own jobs)
- Admin-only routes guarded by role check

---

## Deployment Guides

### Vercel (Frontend)
1. Push the repo to GitHub
2. Import the project in Vercel
3. Set root directory to project root, build command `npm run build`, output directory `dist`
4. Set environment variable `VITE_API_URL=https://your-backend.up.railway.app`

### Railway / Render (Backend + DB)
1. Create a new PostgreSQL service
2. Create a new Redis service
3. Deploy the `backend/` directory
4. Set env vars: `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`
5. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

### Docker
```bash
docker-compose -f docker-compose.yml up -d --build
```

---

## Tech Stack Summary

**Frontend**
- React 19 · TypeScript · Vite
- Tailwind CSS v4
- Framer Motion · Recharts · React Hook Form · Zod
- jsPDF · PapaParse · SheetJS (xlsx)
- Sonner (toasts) · lucide-react

**Backend**
- FastAPI · Pydantic v2
- SQLAlchemy 2.0 (async) · asyncpg · Alembic
- python-jose · passlib/bcrypt
- Redis (redis-py async)
- Sentence-Transformers · FAISS-cpu · NumPy · scikit-learn
- pdfplumber · python-docx (resume parsing)
- openpyxl (Excel export) · reportlab (PDF export)

**Infrastructure**
- PostgreSQL 16 · Redis 7
- Docker · Docker Compose
- Nginx (frontend reverse proxy)
- GitHub Actions (ready to wire in)

---

## License

Built for the India Runs Data & AI Challenge. All rights reserved.
