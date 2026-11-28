"""Public landing surveys + admin list of responses."""
from __future__ import annotations

import logging
import secrets
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin
from app.models.survey_response import LandingSurveyResponse

router = APIRouter(tags=["surveys"])
logger = logging.getLogger("wishnest.surveys")


def _ref() -> str:
    day = datetime.now(timezone.utc).strftime("%Y%m%d")
    return f"SV-{day}-{secrets.token_hex(3).upper()}"


class SurveySubmitIn(BaseModel):
    contact_name: str | None = None
    designation: str | None = None
    company: str | None = None
    email: str | None = None
    phone: str | None = None
    city: str | None = None
    answers: dict = Field(default_factory=dict)
    consent_contact: bool = False
    source: str | None = "website"


class SurveyResponseOut(BaseModel):
    id: str
    reference: str
    survey_slug: str
    contact_name: str | None
    designation: str | None
    company: str | None
    email: str | None
    phone: str | None
    city: str | None
    answers: dict
    consent_contact: bool
    status: str
    source: str | None
    created_at: str | None


def _out(row: LandingSurveyResponse) -> SurveyResponseOut:
    return SurveyResponseOut(
        id=str(row.id),
        reference=row.reference,
        survey_slug=row.survey_slug,
        contact_name=row.contact_name,
        designation=row.designation,
        company=row.company,
        email=row.email,
        phone=row.phone,
        city=row.city,
        answers=row.answers or {},
        consent_contact=bool(row.consent_contact),
        status=row.status,
        source=row.source,
        created_at=row.created_at.isoformat() if row.created_at else None,
    )


@router.post("/api/surveys/{slug}/submit")
def submit_survey(slug: str, body: SurveySubmitIn, db: Session = Depends(get_db)):
    slug = (slug or "").strip().lower()[:64]
    if not slug:
        raise HTTPException(400, "Invalid survey")
    # Require at least name or email or phone for quality
    if not (body.contact_name or body.email or body.phone):
        raise HTTPException(400, "Please provide name, email or phone")
    row = LandingSurveyResponse(
        id=uuid.uuid4(),
        reference=_ref(),
        survey_slug=slug,
        contact_name=(body.contact_name or "").strip()[:255] or None,
        designation=(body.designation or "").strip()[:255] or None,
        company=(body.company or "").strip()[:255] or None,
        email=(body.email or "").strip()[:255] or None,
        phone=(body.phone or "").strip()[:64] or None,
        city=(body.city or "").strip()[:128] or None,
        answers=body.answers or {},
        consent_contact=bool(body.consent_contact),
        status="received",
        source=(body.source or "website")[:64],
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    logger.info("Survey %s submitted %s", slug, row.reference)
    return {"ok": True, "reference": row.reference, "id": str(row.id)}


@router.get("/api/surveys/responses")
def list_responses(
    slug: str | None = None,
    limit: int = 100,
    db: Session = Depends(get_db),
    _admin=Depends(require_admin),
):
    q = db.query(LandingSurveyResponse).order_by(LandingSurveyResponse.created_at.desc())
    if slug:
        q = q.filter(LandingSurveyResponse.survey_slug == slug.strip().lower())
    rows = q.limit(min(limit, 500)).all()
    return {"items": [_out(r) for r in rows], "count": len(rows)}


@router.delete("/api/surveys/responses/{response_id}")
def delete_response(
    response_id: uuid.UUID,
    db: Session = Depends(get_db),
    _admin=Depends(require_admin),
):
    row = db.query(LandingSurveyResponse).filter(LandingSurveyResponse.id == response_id).first()
    if not row:
        raise HTTPException(404, "Not found")
    db.delete(row)
    db.commit()
    return {"ok": True}
