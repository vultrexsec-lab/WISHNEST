"""Landing-page survey responses (e.g. Satara realtor survey)."""
from __future__ import annotations

import uuid

from sqlalchemy import Boolean, Column, DateTime, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID

from app.database import Base


class LandingSurveyResponse(Base):
    __tablename__ = "landing_survey_responses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    reference = Column(String(32), unique=True, nullable=False, index=True)
    survey_slug = Column(String(64), nullable=False, index=True)  # e.g. satara-survey

    contact_name = Column(String(255), nullable=True)
    designation = Column(String(255), nullable=True)
    company = Column(String(255), nullable=True)
    email = Column(String(255), nullable=True, index=True)
    phone = Column(String(64), nullable=True)
    city = Column(String(128), nullable=True)

    answers = Column(JSONB, nullable=False, default=dict)
    consent_contact = Column(Boolean, nullable=False, default=False)
    status = Column(String(64), nullable=False, default="received", index=True)
    source = Column(String(64), nullable=True, default="website")
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )
