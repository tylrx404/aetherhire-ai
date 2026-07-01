"""
AetherHire AI — AI Engine
==========================
Embedding generation (sentence-transformers), cosine similarity,
hybrid scoring, FAISS indexing, and LLM explanation generation.
"""

import math
import re
from typing import Optional

import numpy as np

# ── Sentence Transformers (lazy-loaded singleton) ──────────────

_model = None


def _get_model():
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        from app.config import get_settings
        _model = SentenceTransformer(get_settings().EMBEDDING_MODEL)
    return _model


def generate_embedding(text: str) -> list[float]:
    """Generate a 384-dim sentence embedding."""
    model = _get_model()
    vector = model.encode(text, normalize_embeddings=True)
    return vector.tolist()


def cosine_similarity(a: list[float], b: list[float]) -> float:
    """Compute cosine similarity between two vectors."""
    a_arr = np.array(a, dtype=np.float32)
    b_arr = np.array(b, dtype=np.float32)
    dot = np.dot(a_arr, b_arr)
    norm = np.linalg.norm(a_arr) * np.linalg.norm(b_arr)
    if norm < 1e-9:
        return 0.0
    return float(dot / norm)


# ── FAISS Index ────────────────────────────────────────────────

def build_faiss_index(vectors: list[list[float]]) -> "faiss.IndexFlatIP":
    """Build a FAISS inner-product index from embedding vectors."""
    import faiss
    dim = len(vectors[0]) if vectors else 384
    index = faiss.IndexFlatIP(dim)
    mat = np.array(vectors, dtype=np.float32)
    faiss.normalize_L2(mat)
    index.add(mat)
    return index


def search_faiss(index, query_vector: list[float], top_k: int = 50) -> list[tuple[int, float]]:
    """Search FAISS index; returns list of (index, similarity_score)."""
    import faiss
    q = np.array([query_vector], dtype=np.float32)
    faiss.normalize_L2(q)
    scores, indices = index.search(q, min(top_k, index.ntotal))
    return [(int(idx), float(score)) for idx, score in zip(indices[0], scores[0]) if idx >= 0]


# ── Scoring Engine ─────────────────────────────────────────────

def normalize_skill(s: str) -> str:
    return s.strip().lower()


def extract_matched_skills(candidate_skills: list[str], jd_skills: list[str]):
    norm = [normalize_skill(s) for s in candidate_skills]
    matched, missing = [], []
    for skill in jd_skills:
        ns = normalize_skill(skill)
        if any(ns in cs or cs in ns for cs in norm):
            matched.append(skill)
        else:
            missing.append(skill)
    return matched, missing


def compute_career_growth_score(experience: list[dict]) -> float:
    seniority = ["intern","junior","associate","engineer","senior","lead","staff","principal","manager","director","head"]
    titles = [e.get("title", "").lower() for e in experience]
    progression = 0
    last_rank = -1
    for t in reversed(titles):
        rank = next((i for i, s in enumerate(seniority) if s in t), -1)
        if rank > last_rank and rank != -1:
            progression += 1
            last_rank = rank
    tenure_bonus = 15 if len(experience) >= 2 else 0
    years = sum(1 for e in experience if e.get("end_date", "").lower() in ("present", ""))
    base = 40 + progression * 18 + tenure_bonus + years * 2.2
    return max(0, min(100, base))


def score_candidate(
    jd_text: str,
    jd_must_have: list[str],
    jd_nice_to_have: list[str],
    jd_min_exp: int,
    candidate_resume_text: str,
    candidate_skills: list[str],
    candidate_years: int,
    candidate_experience: list[dict],
    candidate_projects: list[dict],
    candidate_education: list[dict],
    jd_embedding: Optional[list[float]] = None,
    candidate_embedding: Optional[list[float]] = None,
    weights: Optional[dict] = None,
) -> dict:
    """
    Compute full scoring breakdown for a single candidate.
    Returns dict with all score components, strengths, weaknesses, etc.
    """
    w = weights or {"semantic":32,"skill":28,"experience":16,"projects":14,"education":6,"certifications":0,"careerGrowth":4}
    w_total = max(1, sum(w.values()))

    # ── Semantic Similarity ────────────────────────────────
    if jd_embedding and candidate_embedding:
        semantic_raw = cosine_similarity(jd_embedding, candidate_embedding)
    else:
        # Fallback: TF-IDF cosine
        semantic_raw = _tfidf_cosine(jd_text, candidate_resume_text)
    semantic_score = min(100, max(0, semantic_raw * 100))

    # ── Skill Match ────────────────────────────────────────
    must_matched, must_missing = extract_matched_skills(candidate_skills, jd_must_have)
    nice_matched, _ = extract_matched_skills(candidate_skills, jd_nice_to_have)
    skill_score = min(100,
        (len(must_matched) / max(1, len(jd_must_have))) * 75 +
        (len(nice_matched) / max(1, len(jd_nice_to_have))) * 25
    )

    # ── Experience ─────────────────────────────────────────
    exp_ratio = candidate_years / max(1, jd_min_exp)
    experience_score = min(100, 80 + min(20, (exp_ratio - 1) * 25)) if exp_ratio >= 1 else exp_ratio * 80

    # ── Education ──────────────────────────────────────────
    degrees = " ".join(e.get("degree", "") for e in candidate_education).lower()
    if any(k in degrees for k in ["m.tech", "master", "mba", "m.s "]):
        education_score = 96
    elif any(k in degrees for k in ["b.tech", "bachelor", "b.e", "b.sc"]):
        education_score = 84
    else:
        education_score = 65

    # ── Projects ───────────────────────────────────────────
    all_jd_skills = set(s.lower() for s in jd_must_have + jd_nice_to_have)
    proj_score = 20
    for p in candidate_projects:
        tech = [t.lower() for t in p.get("tech", [])]
        overlap = sum(1 for t in tech if t in all_jd_skills)
        proj_score += 18 + overlap * 8
    project_score = min(100, proj_score)

    # ── Career Growth ──────────────────────────────────────
    career_score = compute_career_growth_score(candidate_experience)

    # ── Final Score ────────────────────────────────────────
    final_score = min(100, max(0, (
        semantic_score * w.get("semantic", 32) +
        skill_score * w.get("skill", 28) +
        experience_score * w.get("experience", 16) +
        project_score * w.get("projects", 14) +
        education_score * w.get("education", 6) +
        career_score * w.get("careerGrowth", 4)
    ) / w_total))

    # ── Strengths / Weaknesses ─────────────────────────────
    strengths, weaknesses, recommendations = [], [], []
    if skill_score >= 75:
        strengths.append(f"Strong alignment on {len(must_matched)}/{len(jd_must_have)} must-have skills including {', '.join(must_matched[:3]) or 'core stack'}.")
    if semantic_score >= 70:
        strengths.append("Resume narrative is semantically well-aligned with the job's responsibilities and domain language.")
    if experience_score >= 80:
        strengths.append(f"{candidate_years}+ years of relevant experience meets or exceeds the {jd_min_exp}-year requirement.")
    if project_score >= 70:
        strengths.append("Portfolio includes hands-on projects directly relevant to the role's tech stack.")
    if career_score >= 75:
        strengths.append("Clear upward career trajectory across previous roles.")

    if must_missing:
        weaknesses.append(f"Missing {len(must_missing)} must-have skill(s): {', '.join(must_missing[:4])}.")
    if experience_score < 60:
        weaknesses.append(f"Experience ({candidate_years} yrs) is below the {jd_min_exp}-year target.")
    if semantic_score < 55:
        weaknesses.append("Resume phrasing diverges from the job's core domain vocabulary.")

    if must_missing:
        recommendations.append(f"Probe candidate's exposure to {' and '.join(must_missing[:2])} during the technical screen.")
    if final_score >= 80:
        recommendations.append("Fast-track to onsite/technical interview — high overall confidence.")
    if final_score < 50:
        recommendations.append("Not an immediate fit for this requisition; consider for adjacent roles.")
    if not recommendations:
        recommendations.append("Proceed with a structured technical interview to validate hands-on depth.")

    confidence = (
        "Strong Fit" if final_score >= 82 else
        "Good Fit" if final_score >= 66 else
        "Moderate Fit" if final_score >= 48 else
        "Weak Fit"
    )
    interview_readiness = min(100, max(0, final_score * 0.7 + skill_score * 0.2 + career_score * 0.1))

    # ── AI Summary (template-based, ready for LLM upgrade) ─
    tier = "an exceptional" if final_score >= 82 else "a strong" if final_score >= 66 else "a moderate" if final_score >= 48 else "a limited"
    skills_clause = f"demonstrates hands-on strength in {', '.join(must_matched[:3])}" if must_matched else "shows limited overlap with the core requirements"
    gap_clause = f" The main gap to address is {' and '.join(must_missing[:2])}." if must_missing else " No critical skill gaps were detected."
    summary = f"is {tier} match ({final_score:.1f}/100). Based on semantic analysis of {candidate_years} years of experience across {len(candidate_experience)} role(s), the candidate {skills_clause}.{gap_clause}"

    # ── Interview Questions ────────────────────────────────
    questions = []
    if must_matched:
        questions.append(f"Walk me through a production system where you used {must_matched[0]} — what tradeoffs did you make?")
    if candidate_projects:
        questions.append(f"In your \"{candidate_projects[0].get('name','project')}\" project, what was the hardest technical decision and why?")
    if must_missing:
        questions.append(f"We heavily use {must_missing[0]} here — how would you ramp up on it in your first 30 days?")
    questions.append("Describe a time you had to influence a cross-functional team without direct authority.")
    questions.append("How do you evaluate the tradeoff between shipping speed and code quality?")

    return {
        "semantic_score": round(semantic_score, 2),
        "skill_score": round(skill_score, 2),
        "experience_score": round(experience_score, 2),
        "education_score": round(education_score, 2),
        "project_score": round(project_score, 2),
        "career_growth_score": round(career_score, 2),
        "final_score": round(final_score, 2),
        "strengths": strengths,
        "weaknesses": weaknesses,
        "missing_skills": must_missing,
        "matched_skills": must_matched + nice_matched,
        "recommendations": recommendations,
        "hiring_confidence": confidence,
        "interview_readiness": round(interview_readiness, 2),
        "ai_summary": summary,
        "interview_questions": questions[:5],
    }


def rank_candidates(scored: list[dict]) -> list[dict]:
    """Sort candidates by final_score descending and assign rank."""
    scored.sort(key=lambda c: c.get("final_score", 0), reverse=True)
    for i, c in enumerate(scored):
        c["rank"] = i + 1
    return scored


# ── TF-IDF fallback ────────────────────────────────────────────

_STOPWORDS = set("the a an and or of to in on for with is are was were be as by at from this that it we you our their who will have has had can should must using use used strong good years year experience working work team role job responsibilities looking".split())

def _tokenize(text: str) -> list[str]:
    return [t for t in re.findall(r"[a-z0-9+.#]+", text.lower()) if len(t) > 1 and t not in _STOPWORDS]

def _tfidf_cosine(a: str, b: str) -> float:
    ta = _tokenize(a)
    tb = _tokenize(b)
    if not ta or not tb:
        return 0.0
    fa, fb = {}, {}
    for t in ta:
        fa[t] = fa.get(t, 0) + 1
    for t in tb:
        fb[t] = fb.get(t, 0) + 1
    vocab = set(fa) | set(fb)
    dot = sum(fa.get(v, 0) * fb.get(v, 0) for v in vocab)
    mag = math.sqrt(sum(v ** 2 for v in fa.values())) * math.sqrt(sum(v ** 2 for v in fb.values()))
    return dot / mag if mag > 0 else 0.0
