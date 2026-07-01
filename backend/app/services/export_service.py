"""
AetherHire AI — Export Service
================================
Generates CSV, Excel, and PDF reports from ranked candidate data.
"""

import io
import csv
from typing import Optional

from fastapi.responses import StreamingResponse


def export_csv(candidates: list[dict], job_title: str) -> StreamingResponse:
    """Generate a CSV file from ranked candidates."""
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=[
        "rank", "name", "email", "location", "years_experience",
        "final_score", "semantic_score", "skill_score", "experience_score",
        "hiring_confidence", "matched_skills", "missing_skills", "interview_readiness",
    ])
    writer.writeheader()
    for c in candidates:
        writer.writerow({
            "rank": c.get("rank", ""),
            "name": c.get("name", ""),
            "email": c.get("email", ""),
            "location": c.get("location", ""),
            "years_experience": c.get("years_experience", 0),
            "final_score": f"{c.get('final_score', 0):.1f}",
            "semantic_score": f"{c.get('semantic_score', 0):.1f}",
            "skill_score": f"{c.get('skill_score', 0):.1f}",
            "experience_score": f"{c.get('experience_score', 0):.1f}",
            "hiring_confidence": c.get("hiring_confidence", ""),
            "matched_skills": ", ".join(c.get("matched_skills", [])),
            "missing_skills": ", ".join(c.get("missing_skills", [])),
            "interview_readiness": f"{c.get('interview_readiness', 0):.1f}",
        })
    output.seek(0)
    filename = _slugify(job_title) + "-ranking.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


def export_excel(candidates: list[dict], job_title: str) -> StreamingResponse:
    """Generate an Excel (.xlsx) file from ranked candidates."""
    import openpyxl
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Ranking"
    headers = ["Rank", "Name", "Email", "Location", "Experience (yrs)", "Final Score",
               "Semantic", "Skills", "Experience", "Confidence", "Matched Skills", "Missing Skills"]
    ws.append(headers)
    for c in candidates:
        ws.append([
            c.get("rank", ""),
            c.get("name", ""),
            c.get("email", ""),
            c.get("location", ""),
            c.get("years_experience", 0),
            round(c.get("final_score", 0), 1),
            round(c.get("semantic_score", 0), 1),
            round(c.get("skill_score", 0), 1),
            round(c.get("experience_score", 0), 1),
            c.get("hiring_confidence", ""),
            ", ".join(c.get("matched_skills", [])),
            ", ".join(c.get("missing_skills", [])),
        ])
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    filename = _slugify(job_title) + "-ranking.xlsx"
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


def export_pdf(candidates: list[dict], job_title: str, company: str = "") -> StreamingResponse:
    """Generate a PDF report from ranked candidates."""
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.lib.units import inch
    from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
    from reportlab.lib.styles import getSampleStyleSheet

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, topMargin=0.5 * inch)
    styles = getSampleStyleSheet()
    elements = []

    elements.append(Paragraph("AetherHire AI — Candidate Ranking Report", styles["Title"]))
    elements.append(Paragraph(f"{job_title}  •  {company}", styles["Normal"]))
    elements.append(Spacer(1, 0.3 * inch))

    data = [["Rank", "Name", "Score", "Confidence", "Matched Skills"]]
    for c in candidates:
        data.append([
            str(c.get("rank", "-")),
            c.get("name", ""),
            f"{c.get('final_score', 0):.1f}",
            c.get("hiring_confidence", ""),
            ", ".join(c.get("matched_skills", [])[:4]),
        ])

    table = Table(data, colWidths=[0.5 * inch, 1.8 * inch, 0.7 * inch, 1.2 * inch, 2.8 * inch])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#6366f1")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTSIZE", (0, 0), (-1, 0), 9),
        ("FONTSIZE", (0, 1), (-1, -1), 8),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f5f5fa")]),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e0e0e0")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
    ]))
    elements.append(table)
    doc.build(elements)
    buf.seek(0)
    filename = _slugify(job_title) + "-ranking.pdf"
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


def _slugify(s: str) -> str:
    import re
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
