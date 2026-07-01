"""
AetherHire AI — Resume & JD Parsers
=====================================
Extracts structured data from PDF/DOCX resumes and free-text JDs.
Uses NLP, regex, and heuristic parsing.
"""

import re
import io
import unicodedata
from typing import Optional

# PDF parsing — prefer PyMuPDF (fitz), fall back to pdfplumber
try:
    import fitz  # PyMuPDF
except ImportError:
    fitz = None

try:
    import pdfplumber
except ImportError:
    pdfplumber = None

try:
    import docx
except ImportError:
    docx = None


# ── Sanitization ───────────────────────────────────────────────
_CONTROL_RE = re.compile(r"[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]")
_ZW_RE = re.compile(r"[\uFEFF\u200B-\u200D]")


def sanitize_text(text: str) -> str:
    """
    Guarantee clean UTF-8 output: strip the replacement character (the source
    of ���� artifacts), control bytes, zero-width chars, and normalize whitespace.
    Never returns raw binary/PDF stream data.
    """
    if not text:
        return ""
    try:
        text = unicodedata.normalize("NFKC", text)
    except Exception:
        pass
    text = text.replace("\uFFFD", "")          # replacement character
    text = _ZW_RE.sub("", text)                # zero-width
    text = _CONTROL_RE.sub(" ", text)          # control chars (keep \t \n \r)
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def clean_field(text: str) -> str:
    """Sanitize a value into a single clean line; drop mostly-garbage strings."""
    s = sanitize_text(text).replace("\n", " ").strip()
    if not s:
        return ""
    alnum = sum(c.isalnum() for c in s)
    if alnum / max(1, len(s)) < 0.3:
        return ""
    return s


# ── Resume Parser ──────────────────────────────────────────────

SKILL_KEYWORDS = [
    "python", "typescript", "javascript", "react", "next.js", "node.js", "fastapi",
    "django", "postgresql", "mongodb", "redis", "docker", "kubernetes", "aws", "gcp",
    "azure", "pytorch", "tensorflow", "scikit-learn", "pandas", "numpy", "langchain",
    "openai", "sentence-transformers", "faiss", "vector databases", "rest apis",
    "graphql", "microservices", "ci/cd", "github actions", "system design",
    "data structures", "sql", "spark", "airflow", "nlp", "computer vision",
    "mlops", "terraform", "tailwind css", "figma", "java", "c++", "go", "rust",
    "flutter", "swift", "kotlin", "svelte", "vue", "angular", "flask",
    "elasticsearch", "kafka", "rabbitmq", "nginx", "linux", "git",
]

SECTION_HEADERS = {
    "experience": ["experience", "work experience", "professional experience", "employment history"],
    "education": ["education", "academic background", "qualifications"],
    "skills": ["skills", "technical skills", "core competencies", "technologies"],
    "projects": ["projects", "personal projects", "key projects", "portfolio"],
    "certifications": ["certifications", "certificates", "licenses"],
    "achievements": ["achievements", "awards", "honors"],
}

EMAIL_RE = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")
PHONE_RE = re.compile(r"(?:\+?91[-.\s]?)?[6-9]\d{9}")
LINKEDIN_RE = re.compile(r"linkedin\.com/in/[a-zA-Z0-9_-]+")
GITHUB_RE = re.compile(r"github\.com/[a-zA-Z0-9_-]+")
URL_RE = re.compile(r"https?://[^\s<>\"']+")
YEARS_RE = re.compile(r"(\d+)\+?\s*(?:years?|yrs?)\s*(?:of\s+)?(?:experience|exp)?", re.I)


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """
    Extract clean text from a PDF. Uses PyMuPDF first, then pdfplumber.
    NEVER decodes raw PDF bytes as text (that produced ���� corruption).
    """
    # 1. PyMuPDF (fitz) — fast and accurate
    if fitz is not None:
        try:
            doc = fitz.open(stream=file_bytes, filetype="pdf")
            pages = [page.get_text("text") for page in doc]
            doc.close()
            joined = "\n".join(pages)
            if joined.strip():
                return sanitize_text(joined)
        except Exception:
            pass
    # 2. pdfplumber fallback
    if pdfplumber is not None:
        try:
            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                pages = [page.extract_text() or "" for page in pdf.pages]
            joined = "\n".join(pages)
            if joined.strip():
                return sanitize_text(joined)
        except Exception:
            pass
    # 3. No usable text — return empty (do NOT emit binary bytes)
    return ""


def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract clean UTF-8 text from a DOCX byte stream."""
    if docx is None:
        return ""
    try:
        document = docx.Document(io.BytesIO(file_bytes))
        return sanitize_text("\n".join(para.text for para in document.paragraphs))
    except Exception:
        return ""


def extract_text(filename: str, file_bytes: bytes) -> str:
    """Route to correct parser by file extension; always returns sanitized text."""
    lower = filename.lower()
    if lower.endswith(".pdf"):
        return extract_text_from_pdf(file_bytes)
    elif lower.endswith((".docx", ".doc")):
        return extract_text_from_docx(file_bytes)
    else:
        # Plain text — force UTF-8 with graceful fallback, then sanitize
        try:
            decoded = file_bytes.decode("utf-8")
        except UnicodeDecodeError:
            decoded = file_bytes.decode("latin-1", errors="ignore")
        return sanitize_text(decoded)


def _split_sections(text: str) -> dict[str, str]:
    """Split resume text into named sections."""
    lines = text.split("\n")
    sections: dict[str, list[str]] = {}
    current = "header"
    sections[current] = []

    for line in lines:
        stripped = line.strip().lower()
        found_section = None
        for section_key, headers in SECTION_HEADERS.items():
            for h in headers:
                if stripped.startswith(h) or stripped == h:
                    found_section = section_key
                    break
            if found_section:
                break
        if found_section and len(stripped) < 40:
            current = found_section
            sections[current] = []
        else:
            sections.setdefault(current, []).append(line)

    return {k: "\n".join(v) for k, v in sections.items()}


def parse_resume(filename: str, file_bytes: bytes) -> dict:
    """
    Parse a resume file and extract structured candidate data.
    Returns a dict ready to be stored in the database.
    """
    text = extract_text(filename, file_bytes)
    sections = _split_sections(text)

    # ── Basic info ─────────────────────────────────────────
    email_match = EMAIL_RE.search(text)
    phone_match = PHONE_RE.search(text)
    linkedin_match = LINKEDIN_RE.search(text)
    github_match = GITHUB_RE.search(text)
    years_match = YEARS_RE.search(text)

    # Guess name from the first plausible header line (never fabricate one)
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    name = ""
    for cand in lines[:8]:
        low = cand.lower()
        if "@" in cand or any(ch.isdigit() for ch in cand):
            continue
        if any(w in low for w in ["resume", "curriculum", "vitae"]):
            continue
        words = cand.split()
        if 2 <= len(words) <= 4 and re.match(r"^[A-Za-z][A-Za-z.'\- ]+$", cand):
            name = clean_field(cand)
            break
    if not name and email_match:
        local = re.sub(r"[._\d]+", " ", email_match.group(0).split("@")[0]).strip()
        name = local.title() if local else ""

    # ── Skills extraction ──────────────────────────────────
    skills_text = sections.get("skills", text).lower()
    found_skills = []
    for skill in SKILL_KEYWORDS:
        if skill.lower() in skills_text:
            found_skills.append(skill.title())
    if not found_skills:
        # Fallback: extract any known skill from entire text
        for skill in SKILL_KEYWORDS:
            if skill.lower() in text.lower():
                found_skills.append(skill.title())

    # ── Experience parsing ─────────────────────────────────
    exp_text = sections.get("experience", "")
    experience = []
    current_exp = None
    for line in exp_text.split("\n"):
        stripped = line.strip()
        if not stripped:
            continue
        # Detect company/title lines (heuristic)
        if re.search(r"\b(?:at|@)\b", stripped, re.I) or re.search(r"\d{4}", stripped):
            if current_exp:
                experience.append(current_exp)
            current_exp = {
                "company": stripped,
                "title": "",
                "start_date": "",
                "end_date": "",
                "bullets": [],
            }
            date_match = re.search(r"(\d{4})\s*[-–]\s*(\d{4}|present)", stripped, re.I)
            if date_match:
                current_exp["start_date"] = date_match.group(1)
                current_exp["end_date"] = date_match.group(2)
        elif current_exp and stripped.startswith(("-", "•", "*")):
            current_exp["bullets"].append(stripped.lstrip("-•* "))
        elif current_exp and not current_exp["title"]:
            current_exp["title"] = stripped
    if current_exp:
        experience.append(current_exp)

    # ── Education parsing ──────────────────────────────────
    edu_text = sections.get("education", "")
    education = []
    for line in edu_text.split("\n"):
        stripped = line.strip()
        if not stripped or len(stripped) < 5:
            continue
        if any(kw in stripped.lower() for kw in ["university", "institute", "college", "iit", "nit", "bits", "vit"]):
            education.append({"school": stripped, "degree": "", "year": ""})
        elif education and not education[-1]["degree"]:
            education[-1]["degree"] = stripped
            year_match = re.search(r"\b(19|20)\d{2}\b", stripped)
            if year_match:
                education[-1]["year"] = year_match.group(0)

    # ── Projects parsing ───────────────────────────────────
    proj_text = sections.get("projects", "")
    projects = []
    current_proj = None
    for line in proj_text.split("\n"):
        stripped = line.strip()
        if not stripped:
            continue
        if not stripped.startswith(("-", "•", "*")) and len(stripped) > 5:
            if current_proj:
                projects.append(current_proj)
            current_proj = {"name": stripped, "description": "", "tech": []}
        elif current_proj:
            current_proj["description"] += " " + stripped.lstrip("-•* ")
            # Extract tech mentions
            for tech in ["python", "react", "node", "fastapi", "docker", "aws", "pytorch", "tensorflow", "postgresql", "mongodb"]:
                if tech in stripped.lower() and tech.title() not in current_proj["tech"]:
                    current_proj["tech"].append(tech.title())
    if current_proj:
        projects.append(current_proj)

    # ── Location guess ─────────────────────────────────────
    location = ""
    for city in ["Bengaluru", "Bangalore", "Hyderabad", "Pune", "Mumbai", "Chennai", "Gurugram", "Gurgaon", "Noida", "Delhi", "Remote"]:
        if city.lower() in text.lower():
            location = "Bengaluru" if city == "Bangalore" else city
            break

    # ── Certifications ─────────────────────────────────────
    cert_text = sections.get("certifications", "")
    certifications = [
        clean_field(l.lstrip("-•* "))
        for l in cert_text.split("\n")
        if len(l.strip()) > 2 and clean_field(l.lstrip("-•* "))
    ]

    # ── Current role (most recent experience title) ────────
    current_role = ""
    if experience and experience[0].get("title"):
        current_role = clean_field(experience[0]["title"])
    if not current_role:
        title_keywords = [
            "software engineer", "senior software engineer", "machine learning engineer",
            "data scientist", "full stack engineer", "backend engineer", "frontend engineer",
            "ai engineer", "devops engineer", "product manager", "product designer",
            "data analyst", "data engineer", "tech lead", "engineering manager",
        ]
        low_all = text.lower()
        for t in title_keywords:
            if t in low_all:
                current_role = t.title()
                break

    # Sanitize nested structures before returning
    for e in experience:
        e["company"] = clean_field(e.get("company", ""))
        e["title"] = clean_field(e.get("title", ""))
        e["bullets"] = [clean_field(b) for b in e.get("bullets", []) if clean_field(b)]
    for ed in education:
        ed["school"] = clean_field(ed.get("school", ""))
        ed["degree"] = clean_field(ed.get("degree", ""))
    for p in projects:
        p["name"] = clean_field(p.get("name", ""))
        p["description"] = clean_field(p.get("description", ""))

    headline = clean_field(lines[1]) if len(lines) > 1 else ""

    return {
        "name": clean_field(name),
        "email": clean_field(email_match.group(0)) if email_match else "",
        "location": location,
        "current_role": current_role,
        "headline": (headline or current_role)[:500],
        "years_experience": int(years_match.group(1)) if years_match else 0,
        "skills": found_skills,
        "experience": experience,
        "education": education,
        "projects": projects,
        "certifications": certifications,
        "resume_text": text,
        "resume_filename": filename,
        "phone": clean_field(phone_match.group(0)) if phone_match else "",
        "linkedin": clean_field(linkedin_match.group(0)) if linkedin_match else "",
        "github": clean_field(github_match.group(0)) if github_match else "",
    }


# ── JD Parser ──────────────────────────────────────────────────

def parse_job_description(text: str) -> dict:
    """
    Extract structured requirements from a free-text job description.
    """
    lower = text.lower()

    # ── Required skills ────────────────────────────────────
    must_have = []
    nice_to_have = []
    for skill in SKILL_KEYWORDS:
        if skill.lower() in lower:
            # Heuristic: if near "required"/"must" → must-have, else nice-to-have
            pattern = re.compile(
                rf"(?:required|must.have|essential|mandatory).*?{re.escape(skill)}",
                re.I | re.DOTALL,
            )
            if pattern.search(lower):
                must_have.append(skill.title())
            else:
                nice_to_have.append(skill.title())

    # If no explicit sections, treat all as must-have
    if not must_have and nice_to_have:
        must_have = nice_to_have
        nice_to_have = []

    # ── Experience ─────────────────────────────────────────
    years_match = re.search(r"(\d+)\+?\s*(?:years?|yrs?)", lower)
    min_experience = int(years_match.group(1)) if years_match else 0

    # ── Seniority ──────────────────────────────────────────
    seniority = ""
    for s in ["intern", "junior", "mid", "senior", "staff", "principal", "lead", "director", "head"]:
        if s in lower:
            seniority = s.title()
            break

    # ── Location ───────────────────────────────────────────
    location = ""
    for city in ["Bengaluru", "Bangalore", "Hyderabad", "Pune", "Mumbai", "Chennai", "Gurugram", "Remote"]:
        if city.lower() in lower:
            location = city
            break

    # ── Title extraction (first line or up to "at"/"@") ────
    first_line = text.strip().split("\n")[0].strip()
    title = first_line[:200] if first_line else "Untitled Position"

    return {
        "title": title,
        "must_have_skills": list(dict.fromkeys(must_have)),  # dedupe preserving order
        "nice_to_have_skills": list(dict.fromkeys(nice_to_have)),
        "min_experience": min_experience,
        "seniority": seniority,
        "location": location,
    }
