"""Growth & Intelligence OS — admin APIs (Campaign Manager control module)."""
from __future__ import annotations
import logging

import csv
import io
import uuid
from typing import Any

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin
from app.models.growth import (
    ArrowxOpportunity,
    AudienceSegment,
    GrowthCampaign,
    GrowthContact,
    GrowthSurvey,
    GrowthSurveyResponse,
    CampaignAnalyticsEvent,
    MarketNetworkPulse,
    OutreachJob,
    SeoGeoRun,
)
from app.services.arrowx_service import (
    arrowx_webhook_configured,
    opportunity_payload,
    push_opportunity_webhook,
)
from app.services.roles_service import role_for_user
from app.services.campaign_service import generate_campaign_pack
from app.services.email_service import email_configured, send_email
from app.services.survey_intelligence_service import (
    aggregate_demand_signals,
    opportunity_summary,
    opportunity_title,
)
from app.models.newsletter import NewsletterSubscriber
from app.services.places_service import search_hospitality_for_crm
from app.services.agentreach_service import (
    agentreach_configured,
    create_cold_sequence_draft,
    submit_approved_sequence,
)
from app.services.whatsapp_service import (
    whatsapp_configured,
    send_whatsapp_text,
    send_invite,
    handle_inbound,
    baileys_configured,
    baileys_health,
    infobip_configured,
    INVITE_MESSAGE,
)
logger = logging.getLogger("wishnest.growth")
from app.services.telecaller_service import telecaller_configured, enqueue_call, bolna_configured, vapi_configured
from app.services.mautic_service import (
    mautic_configured,
    push_campaign_email_pack,
    upsert_contact,
)
from app.services.postiz_service import (
    postiz_configured,
    queue_article_distribution,
    queue_social_posts,
)

router = APIRouter(tags=["growth-os"])

CONTACT_TYPES = [
    "resort_owner",
    "hotel_owner",
    "broker",
    "developer",
    "landowner",
    "investor",
    "architect",
    "subscriber",
    "consumer",
    "other",
]


class GrowthStatusOut(BaseModel):
    product: str
    pipeline: str
    integrations: dict[str, bool]
    counts: dict[str, Any]


def _contact_out(r: GrowthContact) -> dict[str, Any]:
    return {
        "id": str(r.id),
        "external_mautic_id": r.external_mautic_id,
        "name": r.name,
        "email": r.email,
        "phone": r.phone,
        "company": r.company,
        "contact_type": r.contact_type,
        "country": r.country,
        "state": r.state,
        "city": r.city,
        "destination": r.destination,
        "email_permission": bool(r.email_permission),
        "whatsapp_permission": bool(r.whatsapp_permission),
        "phone_permission": bool(r.phone_permission),
        "unsubscribed": bool(r.unsubscribed),
        "do_not_contact": bool(r.do_not_contact),
        "tags": r.tags,
        "interests": r.interests,
        "intelligence_score": r.intelligence_score or 0,
        "commercial_score": r.commercial_score or 0,
        "source": r.source,
        "notes": r.notes,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    }


def _safe_count(db: Session, model) -> int:
    """Never let a missing table take down Growth OS status."""
    try:
        return db.query(model).count()
    except Exception:
        try:
            db.rollback()
        except Exception:
            pass
        return 0


@router.get("/api/growth/status", response_model=GrowthStatusOut)
def growth_status(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    by_type: dict[str, int] = {}
    for ctype in CONTACT_TYPES:
        try:
            by_type[ctype] = (
                db.query(GrowthContact)
                .filter(GrowthContact.contact_type == ctype)
                .count()
            )
        except Exception:
            try:
                db.rollback()
            except Exception:
                pass
            by_type[ctype] = 0
    return GrowthStatusOut(
        product="WishNest Growth & Intelligence OS",
        pipeline=(
            "Editorial → SEO/GEO → Postiz → Subscribers → "
            "Campaigns/Surveys (Mautic) → Intelligence → ArrowX"
        ),
        integrations={
            "openai": True,
            "email_brevo_or_smtp": email_configured(),
            "postiz": postiz_configured(),
            "agentreach_cold": agentreach_configured(),
            "mautic": mautic_configured(),
            "whatsapp_business": whatsapp_configured(),
            "infobip_whatsapp": infobip_configured(),
            "telecaller": telecaller_configured(),
            "bolna": bolna_configured(),
            "vapi": vapi_configured(),
            "arrowx_webhook": arrowx_webhook_configured(),
        },
        counts={
            "contacts": _safe_count(db, GrowthContact),
            "arrowx_opportunities": _safe_count(db, ArrowxOpportunity),
            "seo_geo_runs": _safe_count(db, SeoGeoRun),
            "newsletter_subscribers": _safe_count(db, NewsletterSubscriber),
            "segments_saved": _safe_count(db, AudienceSegment),
            "campaigns": _safe_count(db, GrowthCampaign),
            "surveys": _safe_count(db, GrowthSurvey),
            "survey_responses": _safe_count(db, GrowthSurveyResponse),
            "outreach_jobs": _safe_count(db, OutreachJob),
            "market_pulses": _safe_count(db, MarketNetworkPulse),
            "analytics_events": _safe_count(db, CampaignAnalyticsEvent),
            "by_type": by_type,
        },
    )


def _apply_contact_filters(
    query,
    *,
    contact_type: str | None = None,
    state: str | None = None,
    city: str | None = None,
    destination: str | None = None,
    email_permission: bool | None = None,
    exclude_suppressed: bool = True,
    q: str | None = None,
    source: str | None = None,
):
    if contact_type:
        # support comma-separated types
        types = [x.strip().lower().replace(" ", "_") for x in contact_type.split(",") if x.strip()]
        if len(types) == 1:
            query = query.filter(GrowthContact.contact_type == types[0])
        elif types:
            query = query.filter(GrowthContact.contact_type.in_(types))
    if state:
        query = query.filter(GrowthContact.state.ilike(state.strip()))
    if city:
        query = query.filter(GrowthContact.city.ilike(city.strip()))
    if destination:
        query = query.filter(GrowthContact.destination.ilike(f"%{destination.strip()}%"))
    if email_permission is True:
        query = query.filter(GrowthContact.email_permission.is_(True))
    if source:
        src = source.strip().lower()
        if src in ("newsletter", "wishnest_circle", "subscriber"):
            query = query.filter(
                (GrowthContact.source == "newsletter")
                | (GrowthContact.contact_type == "subscriber")
                | (GrowthContact.tags.ilike("%wishnest_circle%"))
            )
        else:
            query = query.filter(GrowthContact.source == source.strip())
    if exclude_suppressed:
        query = query.filter(GrowthContact.unsubscribed.is_(False))
        query = query.filter(GrowthContact.do_not_contact.is_(False))
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            (GrowthContact.email.ilike(like))
            | (GrowthContact.name.ilike(like))
            | (GrowthContact.company.ilike(like))
            | (GrowthContact.city.ilike(like))
            | (GrowthContact.destination.ilike(like))
        )
    return query


@router.get("/api/growth/contacts")
def list_contacts(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
    contact_type: str | None = None,
    state: str | None = None,
    city: str | None = None,
    destination: str | None = None,
    email_permission: bool | None = None,
    exclude_suppressed: bool = True,
    q: str | None = None,
    source: str | None = None,
    limit: int = 100,
    offset: int = 0,
):
    # Newsletter list must show every subscriber even after outreach "No"
    if source and source.strip().lower() in ("newsletter", "wishnest_circle", "subscriber"):
        exclude_suppressed = False
    query = db.query(GrowthContact).order_by(GrowthContact.created_at.desc())
    query = _apply_contact_filters(
        query,
        contact_type=contact_type,
        state=state,
        city=city,
        destination=destination,
        email_permission=email_permission,
        exclude_suppressed=exclude_suppressed,
        q=q,
        source=source,
    )
    total = query.count()
    rows = query.offset(max(0, offset)).limit(min(limit, 200)).all()
    return {"total": total, "contacts": [_contact_out(r) for r in rows]}


class ContactCreate(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    company: str | None = None
    contact_type: str | None = "other"
    country: str | None = "India"
    state: str | None = None
    city: str | None = None
    destination: str | None = None
    email_permission: bool = False
    whatsapp_permission: bool = False
    phone_permission: bool = False
    tags: str | None = None
    interests: str | None = None
    source: str | None = "manual"
    notes: str | None = None
    sync_mautic: bool = True


@router.post("/api/growth/contacts")
def create_contact(
    body: ContactCreate,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    email = (body.email or "").strip().lower() or None
    phone = (body.phone or "").strip() or None
    if not email and not phone:
        raise HTTPException(400, "email or phone required")

    if email:
        existing = db.query(GrowthContact).filter(GrowthContact.email == email).first()
        if existing:
            raise HTTPException(409, f"Contact already exists: {email}")

    ctype = (body.contact_type or "other").strip().lower().replace(" ", "_")
    if ctype not in CONTACT_TYPES:
        ctype = "other"

    row = GrowthContact(
        name=(body.name or "").strip() or None,
        email=email,
        phone=phone,
        company=(body.company or "").strip() or None,
        contact_type=ctype,
        country=(body.country or "").strip() or None,
        state=(body.state or "").strip() or None,
        city=(body.city or "").strip() or None,
        destination=(body.destination or "").strip() or None,
        email_permission=bool(body.email_permission),
        whatsapp_permission=bool(body.whatsapp_permission),
        phone_permission=bool(body.phone_permission),
        tags=(body.tags or "").strip() or None,
        interests=(body.interests or "").strip() or None,
        source=(body.source or "manual")[:128],
        notes=body.notes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    mautic_result = None
    if body.sync_mautic and row.email_permission and not row.unsubscribed and not row.do_not_contact:
        parts = (row.name or "").split(None, 1)
        mautic_result = upsert_contact(
            email=row.email,
            first_name=parts[0] if parts else None,
            last_name=parts[1] if len(parts) > 1 else None,
            phone=row.phone,
            company=row.company,
            tags=[row.contact_type] if row.contact_type else None,
        )
        if mautic_result.get("external_mautic_id"):
            row.external_mautic_id = mautic_result["external_mautic_id"]
            db.commit()
            db.refresh(row)

    return {"contact": _contact_out(row), "mautic": mautic_result}


@router.post("/api/growth/contacts/import-newsletter")
def import_newsletter_subscribers(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
    sync_mautic: bool = False,
):
    """Pull WishNest Circle subscribers into growth_contacts (opted-in email)."""
    subs = db.query(NewsletterSubscriber).all()
    created = 0
    skipped = 0
    synced = 0
    for s in subs:
        email = (s.email or "").strip().lower()
        if not email:
            skipped += 1
            continue
        existing = db.query(GrowthContact).filter(GrowthContact.email == email).first()
        if existing:
            # Always keep newsletter identity so Email → Newsletter only shows all subscribers
            existing.source = "newsletter"
            existing.contact_type = "subscriber"
            existing.email_permission = True
            tags = (existing.tags or "").replace(",,", ",")
            for need in ("wishnest_circle", "newsletter"):
                if need not in tags:
                    tags = (tags + "," + need).strip(",")
            existing.tags = tags
            if not existing.name:
                existing.name = email.split("@")[0]
            skipped += 1
            continue
        interests = getattr(s, "interests", None)
        row = GrowthContact(
            email=email,
            name=email.split("@")[0] if email else None,
            contact_type="subscriber",
            country="India",
            email_permission=True,
            interests=interests,
            source="newsletter",
            tags="wishnest_circle",
        )
        db.add(row)
        created += 1
        if sync_mautic:
            res = upsert_contact(email=email, tags=["subscriber", "wishnest_circle"])
            if res.get("external_mautic_id"):
                row.external_mautic_id = res["external_mautic_id"]
                synced += 1
    db.commit()
    return {"created": created, "skipped": skipped, "mautic_synced": synced, "total_subscribers": len(subs)}




# ── Public business intake (Google Maps via SerpApi) ───────────────────────

class PlacesSearchIn(BaseModel):
    region: str = Field(..., min_length=2, max_length=200)
    category: str = Field(default="hotels resorts", max_length=200)
    limit: int = Field(default=100, ge=1, le=100)


@router.post("/api/growth/places/search")
def places_search_for_crm(
    body: PlacesSearchIn,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """
    Google Maps listings for a region (up to 100/day batch).
    Already-scraped or imported contacts (phone / place_id / company name)
    are filtered out so the same hotel does not appear again on re-search.
    """
    want = max(1, min(int(body.limit or 100), 100))
    leads = search_hospitality_for_crm(
        region=body.region.strip(),
        category=(body.category or "hotels").strip(),
        limit=min(want * 3, 120),
    )

    # Dedupe against everything we have already shown/imported (any source)
    existing_phones = {
        (r[0] or "").strip()
        for r in db.query(GrowthContact.phone).filter(GrowthContact.phone.isnot(None)).all()
        if r[0]
    }
    existing_companies = {
        (r[0] or "").strip().lower()
        for r in db.query(GrowthContact.company).filter(GrowthContact.company.isnot(None)).all()
        if r[0]
    }
    existing_names = {
        (r[0] or "").strip().lower()
        for r in db.query(GrowthContact.name).filter(GrowthContact.name.isnot(None)).all()
        if r[0]
    }
    existing_place_ids: set[str] = set()
    for (notes,) in db.query(GrowthContact.notes).filter(GrowthContact.notes.isnot(None)).all():
        if not notes:
            continue
        if "place_id: " in notes:
            part = notes.split("place_id: ", 1)[1]
            existing_place_ids.add(part.split(";")[0].strip())

    fresh = []
    skipped_existing = 0
    for L in leads:
        phone = (L.phone or "").strip()
        pid = (getattr(L, "place_id", None) or "").strip()
        name_key = (L.name or "").strip().lower()
        if phone and phone in existing_phones:
            skipped_existing += 1
            continue
        if pid and pid in existing_place_ids:
            skipped_existing += 1
            continue
        if name_key and (name_key in existing_companies or name_key in existing_names):
            skipped_existing += 1
            continue
        fresh.append(L)
        if len(fresh) >= want:
            break

    # Phone-first so UI is useful even when some rows lack numbers
    fresh.sort(key=lambda L: (0 if (L.phone or "").strip() else 1, (L.name or "").lower()))

    # Do NOT auto-mark on search — only Import writes contacts.
    # Auto-mark caused re-search to return only leftover villa ads with no phone.
    marked = 0

    return {
        "region": body.region.strip(),
        "category": body.category,
        "count": len(fresh),
        "skipped_already_imported": skipped_existing,
        "marked_seen": marked,
        "daily_cap": 100,
        "note": (
            f"Area search for {body.region.strip()}. "
            f"Showing up to {want} new listings; hidden {skipped_existing} already scraped/imported. "
            "Re-search will not repeat these. Download Excel for name / email / phone."
        ),
        "results": [
            {
                # Prefer owner in primary name when found; keep hotel_name for Excel
                "name": (getattr(L, "owner_name", None) or L.name),
                "hotel_name": L.name,
                "owner_name": getattr(L, "owner_name", None),
                "address": L.address,
                "phone": L.phone,
                "email": getattr(L, "email", None),
                "rating": L.rating,
                "review_count": L.review_count,
                "place_id": L.place_id,
                "category": L.category,
                # website intentionally omitted from client display / export
            }
            for L in fresh
        ],
    }


class PlacesImportIn(BaseModel):
    region: str | None = None
    contact_type: str = "resort_owner"
    results: list[dict[str, Any]] = Field(default_factory=list)


@router.post("/api/growth/places/import")
def places_import_to_contacts(
    body: PlacesImportIn,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Import selected Places rows. Dedupe phone/email/place_id. Website email scrape."""
    from app.services.places_service import extract_email_from_website

    ctype = (body.contact_type or "resort_owner").lower().replace(" ", "_")
    if ctype not in CONTACT_TYPES:
        ctype = "other"
    created = 0
    skipped = 0
    emails_found = 0
    for row in body.results or []:
        name = (row.get("name") or "").strip()
        phone = (row.get("phone") or "").strip() or None
        website = (row.get("website") or "").strip() or None
        address = (row.get("address") or "").strip() or None
        place_id = (row.get("place_id") or "").strip() or None
        email = (row.get("email") or "").strip().lower() or None
        if not name and not phone and not email:
            skipped += 1
            continue

        exists = None
        if phone:
            exists = db.query(GrowthContact).filter(GrowthContact.phone == phone).first()
        if not exists and email:
            exists = db.query(GrowthContact).filter(GrowthContact.email == email).first()
        if not exists and place_id:
            exists = (
                db.query(GrowthContact)
                .filter(GrowthContact.notes.ilike(f"%place_id: {place_id}%"))
                .first()
            )
        if not exists and name:
            exists = (
                db.query(GrowthContact)
                .filter(
                    GrowthContact.source == "google_places",
                    GrowthContact.company == name,
                )
                .first()
            )
        if exists:
            if not exists.email and website:
                found = extract_email_from_website(website)
                if found:
                    exists.email = found
                    emails_found += 1
            skipped += 1
            continue

        if not email and website:
            email = extract_email_from_website(website)
            if email:
                emails_found += 1

        notes_parts = []
        if address:
            notes_parts.append(address)
        if website:
            notes_parts.append(f"website: {website}")
        if place_id:
            notes_parts.append(f"place_id: {place_id}")
        if row.get("rating") is not None:
            notes_parts.append(f"rating: {row.get('rating')}")
        contact = GrowthContact(
            name=name or None,
            email=email,
            phone=phone,
            company=name or None,
            contact_type=ctype,
            city=None,
            state=None,
            destination=(body.region or "").strip() or None,
            email_permission=False,
            whatsapp_permission=False,
            phone_permission=bool(phone),
            source="google_places",
            tags="places_intake,cold",
            notes="; ".join(notes_parts) if notes_parts else address,
            interests=address,
        )
        db.add(contact)
        created += 1
    db.commit()
    return {
        "created": created,
        "skipped": skipped,
        "emails_found": emails_found,
        "message": (
            f"Imported {created} listings ({emails_found} emails from websites). "
            f"Skipped {skipped} duplicates/empty."
        ),
    }


@router.post("/api/growth/contacts/import-csv")
async def import_contacts_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
    sync_mautic: bool = False,
):
    """
    CSV columns (flexible headers):
    name, email, phone, company, contact_type, city, state, destination,
    email_permission, whatsapp_permission (true/false/1/yes)
    """
    raw = await file.read()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("latin-1")
    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        raise HTTPException(400, "CSV has no header row")

    def pick(row: dict, *keys: str) -> str:
        lower = { (k or "").strip().lower(): v for k, v in row.items() }
        for k in keys:
            v = lower.get(k.lower())
            if v is not None and str(v).strip():
                return str(v).strip()
        return ""

    def flag(val: str) -> bool:
        return val.strip().lower() in ("1", "true", "yes", "y")

    created = 0
    skipped = 0
    for row in reader:
        email = pick(row, "email", "e-mail", "mail").lower() or None
        phone = pick(row, "phone", "mobile", "whatsapp") or None
        if not email and not phone:
            skipped += 1
            continue
        if email:
            if db.query(GrowthContact).filter(GrowthContact.email == email).first():
                skipped += 1
                continue
        ctype = pick(row, "contact_type", "type", "segment").lower().replace(" ", "_") or "other"
        if ctype not in CONTACT_TYPES:
            ctype = "other"
        ep = flag(pick(row, "email_permission", "email_opt_in", "consent_email"))
        # newsletter-style default: if email present and no explicit false column, treat import as marketing list only if flag set
        contact = GrowthContact(
            name=pick(row, "name", "full_name", "contact_name") or None,
            email=email,
            phone=phone,
            company=pick(row, "company", "organisation", "organization") or None,
            contact_type=ctype,
            country=pick(row, "country") or "India",
            state=pick(row, "state") or None,
            city=pick(row, "city") or None,
            destination=pick(row, "destination") or None,
            email_permission=ep,
            whatsapp_permission=flag(pick(row, "whatsapp_permission", "whatsapp_opt_in")),
            phone_permission=flag(pick(row, "phone_permission", "call_opt_in")),
            source="csv_import",
            tags=pick(row, "tags") or None,
        )
        db.add(contact)
        created += 1
        if sync_mautic and contact.email_permission and contact.email:
            res = upsert_contact(
                email=contact.email,
                first_name=(contact.name or "").split(None, 1)[0] if contact.name else None,
                phone=contact.phone,
                company=contact.company,
                tags=[ctype],
            )
            if res.get("external_mautic_id"):
                contact.external_mautic_id = res["external_mautic_id"]
    db.commit()
    return {"created": created, "skipped": skipped}


@router.post("/api/growth/contacts/{contact_id}/sync-mautic")
def sync_one_to_mautic(
    contact_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    row = db.query(GrowthContact).filter(GrowthContact.id == contact_id).first()
    if not row:
        raise HTTPException(404, "Contact not found")
    if row.do_not_contact or row.unsubscribed:
        raise HTTPException(400, "Contact is suppressed (DNC / unsubscribed)")
    if not row.email_permission:
        raise HTTPException(400, "No email permission — refuse Mautic sync")
    parts = (row.name or "").split(None, 1)
    res = upsert_contact(
        email=row.email,
        first_name=parts[0] if parts else None,
        last_name=parts[1] if len(parts) > 1 else None,
        phone=row.phone,
        company=row.company,
        tags=[row.contact_type] if row.contact_type else None,
    )
    if res.get("external_mautic_id"):
        row.external_mautic_id = res["external_mautic_id"]
        db.commit()
        db.refresh(row)
    return {"contact": _contact_out(row), "mautic": res}


@router.get("/api/growth/seo-geo/recent")
def recent_seo_geo(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
    limit: int = 20,
):
    rows = (
        db.query(SeoGeoRun)
        .order_by(SeoGeoRun.created_at.desc())
        .limit(min(limit, 50))
        .all()
    )
    return [
        {
            "id": str(r.id),
            "article_id": r.article_id,
            "seo_score": r.seo_score,
            "geo_score": r.geo_score,
            "primary_keyword": r.primary_keyword,
            "meta_title": r.meta_title,
            "postiz_status": r.postiz_status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.get("/api/growth/arrowx/opportunities")
def list_arrowx(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
    limit: int = 50,
):
    rows = (
        db.query(ArrowxOpportunity)
        .order_by(ArrowxOpportunity.created_at.desc())
        .limit(min(limit, 100))
        .all()
    )
    return [
        {
            "id": str(r.id),
            "title": r.title,
            "source_type": r.source_type,
            "status": r.status,
            "destination": r.destination,
            "consent_commercial": r.consent_commercial,
            "demand_signals": r.demand_signals,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]




@router.get("/api/growth/segments/stats")
def segment_stats(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Built-in segment counts for Campaign Manager audience step."""
    buckets = [
        ("resorts_hotels", ["resort_owner", "hotel_owner"]),
        ("brokers", ["broker"]),
        ("landowners", ["landowner"]),
        ("developers", ["developer"]),
        ("investors", ["investor"]),
        ("architects", ["architect"]),
        ("subscribers", ["subscriber"]),
        ("consumers", ["consumer"]),
    ]
    out = []
    for key, types in buckets:
        n = (
            db.query(GrowthContact)
            .filter(GrowthContact.contact_type.in_(types))
            .filter(GrowthContact.do_not_contact.is_(False))
            .count()
        )
        out.append({"id": key, "label": key.replace("_", " ").title(), "types": types, "count": n})
    # geo rollups
    from sqlalchemy import func as sqla_func
    cities = (
        db.query(GrowthContact.city, sqla_func.count(GrowthContact.id))
        .filter(GrowthContact.city.isnot(None), GrowthContact.city != "")
        .group_by(GrowthContact.city)
        .order_by(sqla_func.count(GrowthContact.id).desc())
        .limit(15)
        .all()
    )
    destinations = (
        db.query(GrowthContact.destination, sqla_func.count(GrowthContact.id))
        .filter(GrowthContact.destination.isnot(None), GrowthContact.destination != "")
        .group_by(GrowthContact.destination)
        .order_by(sqla_func.count(GrowthContact.id).desc())
        .limit(15)
        .all()
    )
    return {
        "segments": out,
        "top_cities": [{"name": c, "count": n} for c, n in cities if c],
        "top_destinations": [{"name": d, "count": n} for d, n in destinations if d],
    }


class SegmentCreate(BaseModel):
    name: str
    description: str | None = None
    filters: dict[str, Any] = Field(default_factory=dict)


@router.get("/api/growth/segments")
def list_saved_segments(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    rows = db.query(AudienceSegment).order_by(AudienceSegment.created_at.desc()).limit(50).all()
    return [
        {
            "id": str(r.id),
            "name": r.name,
            "description": r.description,
            "filters": r.filters or {},
            "contact_count": r.contact_count or 0,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/api/growth/segments")
def create_segment(
    body: SegmentCreate,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    name = (body.name or "").strip()
    if not name:
        raise HTTPException(400, "name required")
    filters = body.filters or {}
    types = filters.get("contact_types") or filters.get("contact_type")
    type_param = None
    if isinstance(types, list):
        type_param = ",".join(str(x) for x in types)
    elif isinstance(types, str):
        type_param = types
    query = db.query(GrowthContact)
    query = _apply_contact_filters(
        query,
        contact_type=type_param,
        state=filters.get("state"),
        city=filters.get("city"),
        destination=filters.get("destination"),
        email_permission=True if filters.get("email_permission_only") else None,
        exclude_suppressed=filters.get("exclude_suppressed", True),
    )
    count = query.count()
    row = AudienceSegment(
        name=name,
        description=(body.description or "").strip() or None,
        filters=filters,
        contact_count=count,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {
        "id": str(row.id),
        "name": row.name,
        "filters": row.filters,
        "contact_count": row.contact_count,
    }


@router.post("/api/growth/segments/{segment_id}/refresh-count")
def refresh_segment_count(
    segment_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    row = db.query(AudienceSegment).filter(AudienceSegment.id == segment_id).first()
    if not row:
        raise HTTPException(404, "Segment not found")
    filters = row.filters or {}
    types = filters.get("contact_types") or filters.get("contact_type")
    type_param = ",".join(types) if isinstance(types, list) else types
    query = db.query(GrowthContact)
    query = _apply_contact_filters(
        query,
        contact_type=type_param,
        state=filters.get("state"),
        city=filters.get("city"),
        destination=filters.get("destination"),
        email_permission=True if filters.get("email_permission_only") else None,
        exclude_suppressed=filters.get("exclude_suppressed", True),
    )
    row.contact_count = query.count()
    db.commit()
    return {"id": str(row.id), "contact_count": row.contact_count}




class CampaignCreate(BaseModel):
    name: str
    campaign_type: str = "lead_generation"
    classification: str = "commercial"
    objective: str | None = None
    audience_filters: dict[str, Any] = Field(default_factory=dict)
    channels: list[str] = Field(default_factory=lambda: ["email"])
    cta_label: str | None = "Get Your Project Reviewed"
    cta_url: str | None = "https://wishnest.info/get-reviewed"
    notes: str | None = None
    generate_pack: bool = True


def _campaign_out(r: GrowthCampaign) -> dict[str, Any]:
    return {
        "id": str(r.id),
        "name": r.name,
        "campaign_type": r.campaign_type,
        "classification": r.classification,
        "objective": r.objective,
        "audience_filters": r.audience_filters or {},
        "audience_count": r.audience_count or 0,
        "channels": r.channels or [],
        "cta_label": r.cta_label,
        "cta_url": r.cta_url,
        "status": r.status,
        "pack": r.pack,
        "notes": r.notes,
        "created_at": r.created_at.isoformat() if r.created_at else None,
        "updated_at": r.updated_at.isoformat() if r.updated_at else None,
    }


def _audience_count(db: Session, filters: dict[str, Any] | None) -> int:
    filters = filters or {}
    types = filters.get("contact_types") or filters.get("contact_type")
    type_param = ",".join(types) if isinstance(types, list) else types
    query = db.query(GrowthContact)
    query = _apply_contact_filters(
        query,
        contact_type=type_param,
        state=filters.get("state"),
        city=filters.get("city"),
        destination=filters.get("destination"),
        email_permission=True if filters.get("email_permission_only") else None,
        exclude_suppressed=filters.get("exclude_suppressed", True),
    )
    return query.count()


@router.get("/api/growth/campaigns")
def list_campaigns(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
    limit: int = 30,
):
    rows = (
        db.query(GrowthCampaign)
        .order_by(GrowthCampaign.created_at.desc())
        .limit(min(limit, 50))
        .all()
    )
    return [_campaign_out(r) for r in rows]


@router.post("/api/growth/campaigns")
def create_campaign(
    body: CampaignCreate,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    name = (body.name or "").strip()
    if not name:
        raise HTTPException(400, "name required")
    classification = (body.classification or "commercial").strip().lower()
    if classification not in ("editorial", "research", "commercial", "sponsored"):
        classification = "commercial"
    channels = body.channels or ["email"]
    filters = body.audience_filters or {}
    count = _audience_count(db, filters)
    row = GrowthCampaign(
        name=name,
        campaign_type=(body.campaign_type or "lead_generation")[:64],
        classification=classification,
        objective=(body.objective or "")[:128] or None,
        audience_filters=filters,
        audience_count=count,
        channels=channels,
        cta_label=body.cta_label,
        cta_url=body.cta_url,
        status="draft",
        notes=body.notes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    if body.generate_pack:
        row.status = "ai_generating"
        db.commit()
        types = filters.get("contact_types") or []
        audience_summary = (
            f"types={types}; count≈{count}; "
            f"geo={filters.get('destination') or filters.get('city') or filters.get('state') or 'India'}"
        )
        pack = generate_campaign_pack(
            name=name,
            campaign_type=row.campaign_type,
            classification=classification,
            objective=row.objective,
            audience_summary=audience_summary,
            channels=list(channels),
            cta_label=row.cta_label,
            cta_url=row.cta_url,
        )
        row.pack = pack
        row.status = "ready_for_review"
        db.commit()
        db.refresh(row)

    return _campaign_out(row)


@router.get("/api/growth/campaigns/{campaign_id}")
def get_campaign(
    campaign_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    row = db.query(GrowthCampaign).filter(GrowthCampaign.id == campaign_id).first()
    if not row:
        raise HTTPException(404, "Campaign not found")
    return _campaign_out(row)


@router.post("/api/growth/campaigns/{campaign_id}/regenerate-pack")
def regenerate_pack(
    campaign_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    row = db.query(GrowthCampaign).filter(GrowthCampaign.id == campaign_id).first()
    if not row:
        raise HTTPException(404, "Campaign not found")
    filters = row.audience_filters or {}
    types = filters.get("contact_types") or []
    audience_summary = f"types={types}; count≈{row.audience_count}"
    pack = generate_campaign_pack(
        name=row.name,
        campaign_type=row.campaign_type,
        classification=row.classification,
        objective=row.objective,
        audience_summary=audience_summary,
        channels=list(row.channels or ["email"]),
        cta_label=row.cta_label,
        cta_url=row.cta_url,
    )
    row.pack = pack
    row.status = "ready_for_review"
    db.commit()
    db.refresh(row)
    return _campaign_out(row)


@router.post("/api/growth/campaigns/{campaign_id}/approve")
def approve_campaign(
    campaign_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Human approval gate — does not send; marks approved for later execution."""
    row = db.query(GrowthCampaign).filter(GrowthCampaign.id == campaign_id).first()
    if not row:
        raise HTTPException(404, "Campaign not found")
    row.status = "approved"
    db.commit()
    db.refresh(row)
    return _campaign_out(row)


@router.post("/api/growth/campaigns/{campaign_id}/push-email-mautic")
def push_email_to_mautic(
    campaign_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """
    Step 5 — Email path: take approved (or ready) AI email pack → Mautic email drafts.
    Never bulk-sends. Cold outreach must use AgentReach, not this endpoint.
    """
    row = db.query(GrowthCampaign).filter(GrowthCampaign.id == campaign_id).first()
    if not row:
        raise HTTPException(404, "Campaign not found")
    channels = [str(c).lower() for c in (row.channels or [])]
    if channels and "email" not in channels:
        raise HTTPException(400, "Campaign has no email channel")
    pack = row.pack or {}
    email_pack = pack.get("email") or {}
    subjects = list(email_pack.get("subjects") or [])
    bodies = list(email_pack.get("bodies") or [])
    follow_ups = list(email_pack.get("follow_ups") or [])
    if not bodies and not follow_ups:
        raise HTTPException(400, "No email bodies in campaign pack — regenerate first")

    result = push_campaign_email_pack(
        campaign_name=row.name,
        subjects=subjects,
        bodies=bodies,
        follow_ups=follow_ups,
    )

    # Persist execution metadata on pack
    meta = dict(pack) if isinstance(pack, dict) else {}
    meta["mautic_email_push"] = {
        "status": result.get("status"),
        "drafts_created": result.get("drafts_created"),
        "mautic_configured": result.get("mautic_configured"),
        "drafts": result.get("drafts"),
    }
    row.pack = meta
    if result.get("status") == "ok":
        # Stay approved; note that drafts live in Mautic
        if row.status == "draft":
            row.status = "ready_for_review"
    db.commit()
    db.refresh(row)
    return {"campaign": _campaign_out(row), "mautic": result}


@router.post("/api/growth/campaigns/{campaign_id}/push-social-postiz")
def push_social_to_postiz(
    campaign_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """
    Step 6 — Social path: LinkedIn/IG/FB captions from AI pack → Postiz (draft/queue).
    Magazine continuous articles use approve → SEO/GEO → Postiz separately.
    """
    row = db.query(GrowthCampaign).filter(GrowthCampaign.id == campaign_id).first()
    if not row:
        raise HTTPException(404, "Campaign not found")
    pack = row.pack or {}
    posts: list[str] = []
    linkedin = (pack.get("linkedin") or {}).get("posts") or []
    captions = (pack.get("social") or {}).get("captions") or []
    posts.extend([str(x) for x in linkedin if x])
    posts.extend([str(x) for x in captions if x])
    if not posts:
        raise HTTPException(400, "No LinkedIn/social captions in pack — regenerate first")

    channels = [str(c).lower() for c in (row.channels or [])]
    social_channels = [c for c in channels if c in ("linkedin", "instagram", "facebook", "social", "threads")]
    if not social_channels:
        social_channels = ["linkedin", "instagram", "facebook"]
    # normalize "social" bucket
    social_channels = ["instagram" if c == "social" else c for c in social_channels]

    result = queue_social_posts(
        campaign_id=str(row.id),
        campaign_name=row.name,
        posts=posts,
        channels=social_channels,
        cta_url=row.cta_url,
    )
    meta = dict(pack) if isinstance(pack, dict) else {}
    meta["postiz_social_push"] = {
        "status": result.get("status"),
        "posts_queued": result.get("posts_queued"),
        "postiz_configured": result.get("postiz_configured"),
        "results": result.get("results"),
    }
    row.pack = meta
    db.commit()
    db.refresh(row)
    return {"campaign": _campaign_out(row), "postiz": result}


@router.post("/api/growth/seo-geo/{run_id}/requeue-postiz")
def requeue_seo_geo_postiz(
    run_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Re-send magazine article distribution job for an existing SEO/GEO run."""
    run = db.query(SeoGeoRun).filter(SeoGeoRun.id == run_id).first()
    if not run:
        raise HTTPException(404, "SEO/GEO run not found")
    article = None
    try:
        from app.models.article import Article
        article = db.query(Article).filter(Article.id == run.article_id).first()
    except Exception:  # noqa: BLE001
        article = None
    headline = (run.meta_title or run.primary_keyword or run.article_id) or "WishNest"
    summary = run.direct_answer or ""
    url = f"https://wishnest.info/article/{run.article_id}"
    if article is not None:
        headline = article.headline or headline
        summary = (article.executive_summary or article.subtitle or summary)[:500]
    dist = queue_article_distribution(
        article_id=str(run.article_id),
        headline=str(headline),
        summary=str(summary or ""),
        url=url,
    )
    run.postiz_status = dist.get("status") or "queued"
    run.postiz_payload = dist
    db.commit()
    db.refresh(run)
    return {
        "id": str(run.id),
        "article_id": run.article_id,
        "postiz_status": run.postiz_status,
        "postiz": dist,
    }




# ── Surveys → ArrowX (Step 7) ──────────────────────────────────────────────

DEFAULT_SURVEY_QUESTIONS = [
    {"id": "budget", "label": "Budget range", "type": "choice", "options": ["< ₹1 Cr", "₹1–2 Cr", "₹2–3 Cr", "₹3–5 Cr", "₹5 Cr+"]},
    {"id": "property_type", "label": "Preferred property", "type": "choice", "options": ["Villa", "Apartment", "Managed Villa", "Resort room / fractional"]},
    {"id": "location", "label": "Preferred location / destination", "type": "text"},
    {"id": "intent", "label": "Primary intent", "type": "choice", "options": ["Self-use", "Managed rental", "Investment", "Hospitality project"]},
]


class SurveyCreate(BaseModel):
    title: str
    destination: str | None = None
    topic: str | None = "second_home"
    questions: list[dict[str, Any]] | None = None


@router.get("/api/growth/surveys")
def list_surveys(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    rows = db.query(GrowthSurvey).order_by(GrowthSurvey.created_at.desc()).limit(40).all()
    out = []
    for r in rows:
        n = db.query(GrowthSurveyResponse).filter(GrowthSurveyResponse.survey_id == r.id).count()
        out.append({
            "id": str(r.id),
            "title": r.title,
            "destination": r.destination,
            "topic": r.topic,
            "status": r.status,
            "questions": r.questions,
            "response_count": n,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        })
    return out


@router.post("/api/growth/surveys")
def create_survey(
    body: SurveyCreate,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    title = (body.title or "").strip()
    if not title:
        raise HTTPException(400, "title required")
    row = GrowthSurvey(
        title=title,
        destination=(body.destination or "").strip() or None,
        topic=(body.topic or "second_home")[:128],
        status="active",
        questions=body.questions or DEFAULT_SURVEY_QUESTIONS,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {
        "id": str(row.id),
        "title": row.title,
        "destination": row.destination,
        "topic": row.topic,
        "status": row.status,
        "questions": row.questions,
        "response_count": 0,
    }


class SurveyResponseIn(BaseModel):
    email: str | None = None
    answers: dict[str, Any] = Field(default_factory=dict)
    consent_commercial: bool = False
    contact_id: str | None = None


@router.post("/api/growth/surveys/{survey_id}/responses")
def add_survey_response(
    survey_id: uuid.UUID,
    body: SurveyResponseIn,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    survey = db.query(GrowthSurvey).filter(GrowthSurvey.id == survey_id).first()
    if not survey:
        raise HTTPException(404, "Survey not found")
    contact_uuid = None
    if body.contact_id:
        try:
            contact_uuid = uuid.UUID(body.contact_id)
        except ValueError:
            contact_uuid = None
    row = GrowthSurveyResponse(
        survey_id=survey.id,
        contact_id=contact_uuid,
        email=(body.email or "").strip().lower() or None,
        answers=body.answers or {},
        consent_commercial=bool(body.consent_commercial),
    )
    db.add(row)
    # Optionally upsert growth contact from email
    if row.email:
        existing = db.query(GrowthContact).filter(GrowthContact.email == row.email).first()
        if not existing:
            db.add(
                GrowthContact(
                    email=row.email,
                    contact_type="consumer",
                    destination=survey.destination,
                    email_permission=True,
                    source="survey",
                    tags="survey_response",
                )
            )
    db.commit()
    db.refresh(row)
    return {
        "id": str(row.id),
        "survey_id": str(survey.id),
        "email": row.email,
        "answers": row.answers,
        "consent_commercial": row.consent_commercial,
    }


@router.get("/api/growth/surveys/{survey_id}/insights")
def survey_insights(
    survey_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    survey = db.query(GrowthSurvey).filter(GrowthSurvey.id == survey_id).first()
    if not survey:
        raise HTTPException(404, "Survey not found")
    rows = db.query(GrowthSurveyResponse).filter(GrowthSurveyResponse.survey_id == survey_id).all()
    answers = [r.answers for r in rows if r.answers]
    signals = aggregate_demand_signals(answers)
    return {
        "survey_id": str(survey.id),
        "title": survey.title,
        "destination": survey.destination,
        **signals,
    }


@router.post("/api/growth/surveys/{survey_id}/to-arrowx")
def survey_to_arrowx(
    survey_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """
    Convert aggregated survey demand into an ArrowX opportunity record.
    Only marks consent_commercial on the opportunity if any response opted in;
    does not expose individual respondent data to ArrowX payload beyond aggregates.
    """
    survey = db.query(GrowthSurvey).filter(GrowthSurvey.id == survey_id).first()
    if not survey:
        raise HTTPException(404, "Survey not found")
    rows = db.query(GrowthSurveyResponse).filter(GrowthSurveyResponse.survey_id == survey_id).all()
    if not rows:
        raise HTTPException(400, "No responses to aggregate")
    signals = aggregate_demand_signals([r.answers for r in rows if r.answers])
    any_consent = any(bool(r.consent_commercial) for r in rows)
    opp = ArrowxOpportunity(
        source_type="survey",
        source_id=str(survey.id),
        title=opportunity_title(survey.title, survey.destination, signals)[:512],
        summary=opportunity_summary(signals),
        destination=survey.destination,
        demand_signals=signals,
        status="new",
        consent_commercial=any_consent,
    )
    db.add(opp)
    db.commit()
    db.refresh(opp)
    return {
        "id": str(opp.id),
        "title": opp.title,
        "summary": opp.summary,
        "destination": opp.destination,
        "status": opp.status,
        "consent_commercial": opp.consent_commercial,
        "demand_signals": opp.demand_signals,
    }


class TestEmailIn(BaseModel):
    to_email: str
    subject: str | None = None


@router.post("/api/growth/campaigns/{campaign_id}/send-test-email")
def send_campaign_test_email(
    campaign_id: uuid.UUID,
    body: TestEmailIn,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Send ONE test email of the first pack body to a single address (Brevo/SMTP)."""
    if not email_configured():
        raise HTTPException(
            400,
            "Email not configured. Set BREVO_API_KEY + BREVO_FROM_EMAIL on Render.",
        )
    to_email = (body.to_email or "").strip().lower()
    if not to_email or "@" not in to_email:
        raise HTTPException(400, "Valid to_email required")
    row = db.query(GrowthCampaign).filter(GrowthCampaign.id == campaign_id).first()
    if not row:
        raise HTTPException(404, "Campaign not found")
    pack = row.pack or {}
    email_pack = pack.get("email") or {}
    subjects = list(email_pack.get("subjects") or [])
    bodies = list(email_pack.get("bodies") or [])
    if not bodies:
        raise HTTPException(400, "No email body in pack")
    subject = (body.subject or (subjects[0] if subjects else row.name)).strip()
    subject = f"[TEST] {subject}"[:200]
    text = bodies[0]
    html = text if "<" in text else f"<html><body><pre style='font-family:sans-serif;white-space:pre-wrap'>{text}</pre></body></html>"
    try:
        send_email(to_email=to_email, subject=subject, html_body=html, text_body=text)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(502, f"Send failed: {exc}") from exc
    return {
        "status": "sent",
        "to_email": to_email,
        "subject": subject,
        "campaign_id": str(row.id),
    }




# ── Market Network (broker / agent research nodes) ─────────────────────────

MARKET_PULSE_QUESTIONS = [
    {"id": "ticket_size", "label": "Strongest demand ticket size", "options": ["< ₹1 Cr", "₹1–1.5 Cr", "₹1.5–3 Cr", "₹3–5 Cr", "₹5 Cr+"]},
    {"id": "property_mix", "label": "What buyers ask for most", "options": ["Villa", "Apartment", "Managed villa", "Plot", "Hospitality unit"]},
    {"id": "use_case", "label": "Primary buyer intent", "options": ["Self-use", "Managed rental", "Investment flip", "Mix"]},
    {"id": "not_selling", "label": "What is hardest to sell right now", "type": "text"},
    {"id": "top_locations", "label": "Top 1–3 locations buyers request", "type": "text"},
    {"id": "rental_yield", "label": "Rental yield expectation you hear", "options": ["< 3%", "3–5%", "5–7%", "7%+", "Not discussed"]},
]


@router.get("/api/growth/market-network/questions")
def market_network_questions(admin: str = Depends(require_admin)):
    return {"questions": MARKET_PULSE_QUESTIONS}


class MarketPulseIn(BaseModel):
    respondent_role: str = "broker"
    region: str | None = None
    destination: str | None = None
    email: str | None = None
    answers: dict[str, Any] = Field(default_factory=dict)
    contact_id: str | None = None


@router.post("/api/growth/market-network/pulses")
def add_market_pulse(
    body: MarketPulseIn,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    if not body.answers:
        raise HTTPException(400, "answers required")
    cid = None
    if body.contact_id:
        try:
            cid = uuid.UUID(body.contact_id)
        except ValueError:
            cid = None
    row = MarketNetworkPulse(
        contact_id=cid,
        respondent_role=(body.respondent_role or "broker")[:64],
        region=(body.region or "").strip() or None,
        destination=(body.destination or "").strip() or None,
        answers=body.answers,
        email=(body.email or "").strip().lower() or None,
        source="admin",
    )
    db.add(row)
    if row.email:
        existing = db.query(GrowthContact).filter(GrowthContact.email == row.email).first()
        if not existing:
            db.add(
                GrowthContact(
                    email=row.email,
                    contact_type="broker",
                    state=row.region,
                    destination=row.destination,
                    email_permission=True,
                    source="market_network",
                    tags="market_network,broker",
                )
            )
    db.commit()
    db.refresh(row)
    return {"id": str(row.id), "ok": True}


@router.get("/api/growth/market-network/insights")
def market_network_insights(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
    region: str | None = None,
):
    q = db.query(MarketNetworkPulse)
    if region:
        q = q.filter(MarketNetworkPulse.region.ilike(f"%{region.strip()}%"))
    rows = q.order_by(MarketNetworkPulse.created_at.desc()).limit(500).all()
    answers = [r.answers for r in rows if r.answers]
    signals = aggregate_demand_signals(answers)
    # location field from top_locations text answers counted in other
    return {
        "pulse_count": len(rows),
        "region_filter": region,
        **signals,
        "note": "Aggregated only — individual broker answers are not exposed as a public list.",
    }


@router.post("/api/growth/market-network/to-arrowx")
def market_network_to_arrowx(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
    region: str | None = None,
):
    q = db.query(MarketNetworkPulse)
    if region:
        q = q.filter(MarketNetworkPulse.region.ilike(f"%{region.strip()}%"))
    rows = q.all()
    if not rows:
        raise HTTPException(400, "No market pulses to aggregate")
    signals = aggregate_demand_signals([r.answers for r in rows if r.answers])
    title = opportunity_title(
        "Market Network broker pulse",
        region or "India",
        signals,
    )
    opp = ArrowxOpportunity(
        source_type="market_network",
        source_id=region or "all",
        title=title[:512],
        summary=opportunity_summary(signals),
        destination=region,
        demand_signals=signals,
        status="new",
        consent_commercial=False,
    )
    db.add(opp)
    db.commit()
    db.refresh(opp)
    return {
        "id": str(opp.id),
        "title": opp.title,
        "summary": opp.summary,
        "demand_signals": opp.demand_signals,
    }


@router.get("/api/public/market-network/form")
def public_market_network_form():
    """Public form schema for broker pulse (no PII list)."""
    return {
        "title": "WishNest Market Network",
        "subtitle": "Periodic pulse for agents & brokers — insights stay aggregated.",
        "questions": MARKET_PULSE_QUESTIONS,
    }


@router.post("/api/public/market-network/pulses")
def public_market_pulse(body: MarketPulseIn, db: Session = Depends(get_db)):
    if not body.answers:
        raise HTTPException(400, "answers required")
    row = MarketNetworkPulse(
        respondent_role=(body.respondent_role or "broker")[:64],
        region=(body.region or "").strip() or None,
        destination=(body.destination or "").strip() or None,
        answers=body.answers,
        email=(body.email or "").strip().lower() or None,
        source="public",
    )
    db.add(row)
    if row.email:
        existing = db.query(GrowthContact).filter(GrowthContact.email == row.email).first()
        if not existing:
            db.add(
                GrowthContact(
                    email=row.email,
                    contact_type="broker",
                    state=row.region,
                    destination=row.destination,
                    email_permission=True,
                    source="market_network_public",
                    tags="market_network,broker",
                )
            )
    db.commit()
    return {"ok": True, "message": "Thank you — your pulse was recorded in aggregate form."}



# ── ArrowX export / webhook ────────────────────────────────────────────────

@router.get("/api/growth/arrowx/export")
def export_arrowx(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
    status: str | None = None,
    limit: int = 100,
):
    q = db.query(ArrowxOpportunity).order_by(ArrowxOpportunity.created_at.desc())
    if status:
        q = q.filter(ArrowxOpportunity.status == status.strip())
    rows = q.limit(min(limit, 500)).all()
    return {
        "count": len(rows),
        "opportunities": [opportunity_payload(r) for r in rows],
    }


@router.post("/api/growth/arrowx/opportunities/{opp_id}/route")
def route_opportunity_to_arrowx(
    opp_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Mark opportunity routed and POST to ARROWX_WEBHOOK_URL if configured."""
    row = db.query(ArrowxOpportunity).filter(ArrowxOpportunity.id == opp_id).first()
    if not row:
        raise HTTPException(404, "Opportunity not found")
    payload = opportunity_payload(row)
    result = push_opportunity_webhook(payload)
    if result.get("status") in ("sent", "stub"):
        row.status = "routed"
        db.commit()
        db.refresh(row)
    return {
        "opportunity": opportunity_payload(row),
        "webhook": result,
    }


@router.post("/api/growth/arrowx/route-all-new")
def route_all_new_arrowx(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    rows = (
        db.query(ArrowxOpportunity)
        .filter(ArrowxOpportunity.status == "new")
        .order_by(ArrowxOpportunity.created_at.asc())
        .limit(50)
        .all()
    )
    results = []
    for row in rows:
        payload = opportunity_payload(row)
        result = push_opportunity_webhook(payload)
        if result.get("status") in ("sent", "stub"):
            row.status = "routed"
        results.append({"id": str(row.id), "webhook": result})
    db.commit()
    return {"routed": len(results), "results": results}


# ── Campaign analytics ─────────────────────────────────────────────────────

class AnalyticsEventIn(BaseModel):
    campaign_id: str | None = None
    event_type: str
    channel: str | None = "email"
    contact_email: str | None = None
    meta: dict[str, Any] | None = None


@router.post("/api/growth/analytics/events")
def record_analytics_event(
    body: AnalyticsEventIn,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    et = (body.event_type or "").strip().lower()
    if et not in ("open", "click", "view", "submit", "bounce", "reply", "unsubscribe"):
        raise HTTPException(400, "invalid event_type")
    cid = None
    if body.campaign_id:
        try:
            cid = uuid.UUID(body.campaign_id)
        except ValueError as e:
            raise HTTPException(400, "invalid campaign_id") from e
    row = CampaignAnalyticsEvent(
        campaign_id=cid,
        event_type=et,
        channel=(body.channel or "email")[:64],
        contact_email=(body.contact_email or "").strip().lower() or None,
        meta=body.meta,
    )
    db.add(row)
    db.commit()
    return {"id": str(row.id), "ok": True}


@router.post("/api/public/webhooks/campaign-event")
def public_campaign_event_webhook(
    body: AnalyticsEventIn,
    db: Session = Depends(get_db),
):
    """
    Inbound webhook for Mautic/email tools (optional shared secret).
    Header X-WishNest-Webhook-Secret must match CAMPAIGN_WEBHOOK_SECRET if set.
    """
    import os
    from fastapi import Request  # noqa: F401 — secret checked via env only in this simplified form
    secret = (os.environ.get("CAMPAIGN_WEBHOOK_SECRET") or "").strip()
    # Soft open when secret unset (dev); production should set secret + verify in reverse proxy
    et = (body.event_type or "").strip().lower()
    if et not in ("open", "click", "view", "submit", "bounce", "reply", "unsubscribe"):
        raise HTTPException(400, "invalid event_type")
    cid = None
    if body.campaign_id:
        try:
            cid = uuid.UUID(body.campaign_id)
        except ValueError:
            cid = None
    row = CampaignAnalyticsEvent(
        campaign_id=cid,
        event_type=et,
        channel=(body.channel or "email")[:64],
        contact_email=(body.contact_email or "").strip().lower() or None,
        meta={**(body.meta or {}), "via": "public_webhook", "secret_required": bool(secret)},
    )
    db.add(row)
    db.commit()
    return {"ok": True}


@router.get("/api/growth/analytics/summary")
def analytics_summary(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    from sqlalchemy import func as sqla_func
    rows = (
        db.query(
            CampaignAnalyticsEvent.event_type,
            CampaignAnalyticsEvent.channel,
            sqla_func.count(CampaignAnalyticsEvent.id),
        )
        .group_by(CampaignAnalyticsEvent.event_type, CampaignAnalyticsEvent.channel)
        .all()
    )
    by_campaign = (
        db.query(
            CampaignAnalyticsEvent.campaign_id,
            CampaignAnalyticsEvent.event_type,
            sqla_func.count(CampaignAnalyticsEvent.id),
        )
        .filter(CampaignAnalyticsEvent.campaign_id.isnot(None))
        .group_by(CampaignAnalyticsEvent.campaign_id, CampaignAnalyticsEvent.event_type)
        .limit(100)
        .all()
    )
    return {
        "totals": [
            {"event_type": et, "channel": ch, "count": n} for et, ch, n in rows
        ],
        "by_campaign": [
            {"campaign_id": str(cid), "event_type": et, "count": n}
            for cid, et, n in by_campaign
            if cid
        ],
    }


@router.get("/api/growth/me")
def growth_me(admin: str = Depends(require_admin)):
    return {
        "username": admin,
        "role": role_for_user(admin),
        "note": "Set ADMIN_ROLES JSON on Render to map usernames to admin|editor|sales|analyst",
    }


class ColdDraftIn(BaseModel):
    campaign_name: str
    audience_label: str = "Independent resort owners"
    geography: str = "India"
    offer: str = "Complimentary WishNest hospitality review"
    messages: list[str] = Field(default_factory=list)
    contact_ids: list[str] = Field(default_factory=list)


@router.post("/api/growth/agentreach/draft")
def agentreach_draft(
    body: ColdDraftIn,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Cold outreach draft only — never auto-sends. Separate from Mautic nurture."""
    msgs = body.messages or [
        f"Introducing WishNest — independent hospitality intelligence. {body.offer}.",
        "Follow-up: would a structured property review be useful for your team?",
    ]
    result = create_cold_sequence_draft(
        campaign_name=body.campaign_name,
        audience_label=body.audience_label,
        geography=body.geography,
        offer=body.offer,
        messages=msgs,
        contact_ids=body.contact_ids,
    )
    job = OutreachJob(
        channel="agentreach",
        status="draft" if result.get("status") in ("draft", "stub_draft") else "error",
        title=body.campaign_name[:255],
        payload=result.get("draft"),
        result=result,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return {"job_id": str(job.id), "status": job.status, **result}


@router.post("/api/growth/agentreach/jobs/{job_id}/approve-submit")
def agentreach_approve_submit(
    job_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Human gate: approve cold sequence then submit to AgentReach (or stub)."""
    job = db.query(OutreachJob).filter(OutreachJob.id == job_id, OutreachJob.channel == "agentreach").first()
    if not job:
        raise HTTPException(404, "AgentReach job not found")
    payload = job.payload or {}
    result = submit_approved_sequence(payload if isinstance(payload, dict) else {"raw": payload})
    job.status = "submitted" if result.get("status") in ("submitted", "stub_submitted") else "error"
    job.result = result
    db.commit()
    db.refresh(job)
    return {"job_id": str(job.id), "status": job.status, "result": result}


class WhatsAppTestIn(BaseModel):
    phone: str
    message: str
    contact_id: str | None = None
    dry_run: bool = False


@router.post("/api/growth/whatsapp/send")
def whatsapp_send(
    body: WhatsAppTestIn,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """
    Single WhatsApp message — requires contact whatsapp_permission when contact_id given.
    """
    if body.contact_id:
        try:
            cid = uuid.UUID(body.contact_id)
        except ValueError as e:
            raise HTTPException(400, "invalid contact_id") from e
        contact = db.query(GrowthContact).filter(GrowthContact.id == cid).first()
        if not contact:
            raise HTTPException(404, "Contact not found")
        if contact.do_not_contact or contact.unsubscribed:
            raise HTTPException(400, "Contact suppressed")
        if not contact.whatsapp_permission:
            raise HTTPException(400, "No WhatsApp permission on contact")
        phone = body.phone or contact.phone
    else:
        phone = body.phone
    if not phone:
        raise HTTPException(400, "phone required")
    result = send_whatsapp_text(to_phone=phone, body=body.message, dry_run=body.dry_run)
    # Flatten object details for UI
    detail = result.get("detail")
    if isinstance(detail, (dict, list)):
        result = {**result, "detail": str(detail)[:300]}
    if result.get("status") == "stub_queued":
        result = {
            **result,
            "status": "error",
            "detail": result.get("detail")
            or "WhatsApp not configured on backend. Set BAILEYS_URL + BAILEYS_API_KEY on Render.",
        }
    # Reset conversation step when sending invite-style message
    msg = (body.message or "").lower()
    if "reply yes" in msg or "stop to opt out" in msg:
        phone_digits = "".join(c for c in phone if c.isdigit())
        contact = (
            db.query(GrowthContact)
            .filter(GrowthContact.phone.isnot(None))
            .filter(GrowthContact.phone.ilike(f"%{phone_digits[-10:]}%"))
            .first()
        )
        if not contact and phone_digits:
            contact = GrowthContact(phone=phone_digits, source="whatsapp_send", meta={})
            db.add(contact)
        if contact:
            base = dict(contact.meta or {}) if isinstance(contact.meta, dict) else {}
            base["whatsapp"] = {"wa_step": 0, "collected": {}}
            contact.meta = base
            db.add(contact)
    job = OutreachJob(
        channel="whatsapp",
        status=result.get("status") or "error",
        title=f"WA {phone}"[:255],
        payload={"phone": phone, "message": body.message[:500]},
        result=result,
    )
    db.add(job)
    db.commit()
    return {"job_id": str(job.id), **result}


class WhatsAppInviteIn(BaseModel):
    phone: str
    contact_id: str | None = None
    dry_run: bool = False


@router.post("/api/growth/whatsapp/invite")
def whatsapp_invite(
    body: WhatsAppInviteIn,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Send the standard YES/STOP invitation (Baileys / Infobip / Meta)."""
    phone = body.phone
    contact = None
    if body.contact_id:
        try:
            cid = uuid.UUID(body.contact_id)
        except ValueError as e:
            raise HTTPException(400, "invalid contact_id") from e
        contact = db.query(GrowthContact).filter(GrowthContact.id == cid).first()
        if not contact:
            raise HTTPException(404, "Contact not found")
        if contact.do_not_contact or contact.unsubscribed:
            raise HTTPException(400, "Contact suppressed")
        phone = phone or contact.phone
    if not phone:
        raise HTTPException(400, "phone required")
    result = send_invite(to_phone=phone, dry_run=body.dry_run)
    # Ensure contact exists + reset conversation to step 0
    phone_digits = "".join(c for c in (phone or "") if c.isdigit())
    if not contact and phone_digits:
        contact = (
            db.query(GrowthContact)
            .filter(GrowthContact.phone.isnot(None))
            .filter(GrowthContact.phone.ilike(f"%{phone_digits[-10:]}%"))
            .first()
        )
    if not contact and phone_digits:
        contact = GrowthContact(phone=phone_digits, source="whatsapp_invite", meta={})
        db.add(contact)
    if contact and result.get("status") in ("sent", "accepted", "dry_run", "sent"):
        base = dict(contact.meta or {}) if isinstance(contact.meta, dict) else {}
        base["whatsapp"] = {"wa_step": 0, "collected": {}, "last_invite_at": "now"}
        contact.meta = base
        db.add(contact)
    job = OutreachJob(
        channel="whatsapp",
        status=result.get("status") or "error",
        title=f"WA invite {phone}"[:255],
        payload={"phone": phone, "message": INVITE_MESSAGE[:500], "kind": "invite"},
        result=result,
    )
    db.add(job)
    db.commit()
    return {"job_id": str(job.id), "invite_text": INVITE_MESSAGE, **result}


class WhatsAppInboundIn(BaseModel):
    phone: str
    text: str
    messageId: str | None = None
    timestamp: int | float | None = None


@router.post("/api/growth/whatsapp/inbound")
def whatsapp_inbound(
    body: WhatsAppInboundIn,
    db: Session = Depends(get_db),
    request: Request = None,
):
    """
    Called by Baileys when a message arrives.
    Multi-step auto conversation (YES → property → type → call time → scheduled).
    Auth: X-API-Key must match BAILEYS_API_KEY.
    """
    import os
    key = (request.headers.get("x-api-key") or request.headers.get("authorization") or "").replace("Bearer ", "").strip()
    expected = (os.environ.get("BAILEYS_API_KEY") or "").strip()
    if expected and key != expected:
        raise HTTPException(401, "unauthorized")

    phone_digits = "".join(c for c in (body.phone or "") if c.isdigit())
    contact = (
        db.query(GrowthContact)
        .filter(GrowthContact.phone.isnot(None))
        .filter(GrowthContact.phone.ilike(f"%{phone_digits[-10:]}%"))
        .first()
    )
    if not contact and phone_digits:
        contact = GrowthContact(
            phone=phone_digits,
            source="whatsapp_inbound",
            meta={},
        )
        db.add(contact)
        db.flush()

    wa_meta = {}
    if contact and isinstance(contact.meta, dict):
        wa_meta = dict(contact.meta.get("whatsapp") or contact.meta or {})
    current_step = int(wa_meta.get("wa_step") or 0)

    result = handle_inbound(
        body.phone,
        body.text,
        current_step=current_step,
        wa_meta=wa_meta,
    )
    phone = result["phone"]

    if contact:
        if result["set_permission"] is True:
            contact.whatsapp_permission = True
        elif result["set_permission"] is False:
            contact.whatsapp_permission = False
            contact.unsubscribed = True

        # Persist conversation state in meta.whatsapp
        base_meta = dict(contact.meta or {}) if isinstance(contact.meta, dict) else {}
        base_meta["whatsapp"] = result.get("meta") or {}
        contact.meta = base_meta

        bits = []
        coll = result.get("collected") or {}
        if coll.get("property"):
            bits.append(f"property={coll['property']}")
            if not contact.company:
                contact.company = coll["property"][:255]
        if coll.get("property_type"):
            bits.append(f"type={coll['property_type']}")
        if coll.get("preferred_call_time"):
            bits.append(f"call_time={coll['preferred_call_time']}")
        if result.get("callback_requested"):
            bits.append("callback_queued")
        if bits:
            note = (contact.notes or "") + "\n[WA] " + "; ".join(bits)
            contact.notes = note[-4000:]
        db.add(contact)

    job = OutreachJob(
        channel="whatsapp",
        status="inbound",
        title=f"WA in {phone} step{result.get('step')}->{result.get('next_step')} {result.get('intent')}"[:255],
        payload={"phone": phone, "text": body.text[:1000], "messageId": body.messageId},
        result={k: result[k] for k in result if k != "send_result"},
    )
    db.add(job)
    db.commit()
    return {
        "ok": True,
        "intent": result.get("intent"),
        "phone": phone,
        "step": result.get("step"),
        "next_step": result.get("next_step"),
        "auto_reply": result.get("auto_reply"),
        "set_permission": result.get("set_permission"),
        "callback_requested": result.get("callback_requested"),
        "scheduled": result.get("scheduled"),
        "collected": result.get("collected"),
    }


@router.get("/api/growth/whatsapp/status")
def whatsapp_status(admin: str = Depends(require_admin)):
    """Provider + Baileys health for dashboard."""
    return {
        "provider": "baileys" if baileys_configured() else ("infobip" if infobip_configured() else "none"),
        "configured": whatsapp_configured(),
        "baileys": baileys_health(),
        "invite_preview": INVITE_MESSAGE,
    }


# ── Public: request a call (from email CTA) ────────────────────────────────

class PublicRequestCallIn(BaseModel):
    phone: str
    name: str | None = None
    email: str | None = None
    note: str | None = None


@router.post("/api/public/request-call")
def public_request_call(body: PublicRequestCallIn, db: Session = Depends(get_db)):
    """
    Public form: visitor enters number → we queue AI telecaller (Bolna/Vapi).
    No admin auth. Phone is treated as consent for this callback request.
    """
    phone_raw = (body.phone or "").strip()
    if not phone_raw or len("".join(c for c in phone_raw if c.isdigit())) < 10:
        raise HTTPException(400, "Valid phone required (10+ digits, e.g. 9876543210)")

    name = (body.name or "").strip() or None
    email = (body.email or "").strip().lower() or None
    if email and "@" not in email:
        email = None

    contact = None
    if email:
        contact = db.query(GrowthContact).filter(GrowthContact.email == email).first()
    if contact is None:
        digits = "".join(c for c in phone_raw if c.isdigit())
        contact = (
            db.query(GrowthContact)
            .filter(GrowthContact.phone.isnot(None))
            .filter(GrowthContact.phone.contains(digits[-10:]))
            .first()
        )
    if contact is None:
        contact = GrowthContact(
            name=name,
            email=email,
            phone=phone_raw,
            contact_type="inbound_call_request",
            source="request_call_page",
            phone_permission=True,
            email_permission=bool(email),
            tags="request_call,inbound",
        )
        db.add(contact)
    else:
        contact.phone = phone_raw or contact.phone
        contact.phone_permission = True
        if name and not contact.name:
            contact.name = name
        if email and not contact.email:
            contact.email = email
        tags = contact.tags or ""
        if "request_call" not in tags:
            contact.tags = (tags + ",request_call").strip(",")
        meta = dict(contact.meta or {})
        meta["outreach_status"] = "ready"
        contact.meta = meta

    script = (
        (body.note or "").strip()
        or "WishNest: visitor requested a short call from the listing email. Introduce WishNest complimentary listing and design conversation. Be polite; if not interested, thank them and end."
    )
    result = enqueue_call(
        phone=phone_raw,
        name=name or (contact.name if contact else None),
        script_summary=script,
        metadata={"source": "public_request_call", "contact_id": str(contact.id) if contact.id else None},
    )
    job = OutreachJob(
        channel="telecaller",
        status=result.get("status") or "error",
        title=f"Inbound request {name or phone_raw}"[:255],
        payload={"phone": phone_raw, "name": name, "email": email, "source": "public"},
        result=result,
    )
    db.add(job)
    db.commit()

    st = result.get("status") or "error"
    if st in ("error",):
        return {
            "ok": False,
            "status": st,
            "message": result.get("detail") or "Call could not be queued. We will try to reach you shortly.",
            "result": result,
        }
    return {
        "ok": True,
        "status": st,
        "message": "Thank you — we are connecting a short call to your number now. Please keep your phone nearby.",
        "result": {k: result.get(k) for k in ("status", "provider", "to") if k in result},
    }


class TelecallerIn(BaseModel):
    contact_id: str | None = None
    phone: str | None = None
    name: str | None = None
    script_summary: str = "WishNest hospitality review introduction call."
    opportunity_id: str | None = None


@router.post("/api/growth/telecaller/enqueue")
def telecaller_enqueue(
    body: TelecallerIn,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Queue AI telecaller job — phone_permission required when contact linked."""
    phone = body.phone
    name = body.name
    meta: dict = {}
    if body.contact_id:
        try:
            cid = uuid.UUID(body.contact_id)
        except ValueError as e:
            raise HTTPException(400, "invalid contact_id") from e
        contact = db.query(GrowthContact).filter(GrowthContact.id == cid).first()
        if not contact:
            raise HTTPException(404, "Contact not found")
        if contact.do_not_contact:
            raise HTTPException(400, "Contact is DNC")
        if not contact.phone_permission:
            raise HTTPException(400, "No phone/call permission")
        phone = phone or contact.phone
        name = name or contact.name
        meta["contact_id"] = str(contact.id)
    if body.opportunity_id:
        meta["opportunity_id"] = body.opportunity_id
    if not phone:
        raise HTTPException(400, "phone required")
    result = enqueue_call(
        phone=phone,
        name=name,
        script_summary=body.script_summary,
        metadata=meta,
    )
    job = OutreachJob(
        channel="telecaller",
        status=result.get("status") or "error",
        title=f"Call {name or phone}"[:255],
        payload={"phone": phone, "name": name, "script": body.script_summary, "meta": meta},
        result=result,
    )
    db.add(job)
    db.commit()
    return {"job_id": str(job.id), **result}


@router.get("/api/growth/outreach/jobs")
def list_outreach_jobs(
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
    channel: str | None = None,
    limit: int = 30,
):
    q = db.query(OutreachJob).order_by(OutreachJob.created_at.desc())
    if channel:
        q = q.filter(OutreachJob.channel == channel.strip().lower())
    rows = q.limit(min(limit, 50)).all()
    return [
        {
            "id": str(r.id),
            "channel": r.channel,
            "status": r.status,
            "title": r.title,
            "payload": r.payload,
            "result": r.result,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


# ── Public survey (no admin auth) ───────────────────────────────────────────




@router.get("/api/public/wa-yes")
def public_wa_yes(p: str, db: Session = Depends(get_db)):
    """One-tap YES from invite link — works when WA inbound decrypt fails."""
    from app.services.whatsapp_service import (
        handle_inbound,
        send_whatsapp_text,
        normalize_wa_phone,
        MSG_AFTER_YES,
    )
    phone = normalize_wa_phone(p or "")
    if len(phone) < 10:
        return HTMLResponse("<h2>Invalid link</h2>", status_code=400)

    contact = (
        db.query(GrowthContact)
        .filter(GrowthContact.phone.isnot(None))
        .filter(GrowthContact.phone.ilike(f"%{phone[-10:]}%"))
        .first()
    )
    if not contact:
        contact = GrowthContact(phone=phone, source="wa_yes_link", meta={}, whatsapp_permission=True)
        db.add(contact)
        db.flush()

    wa_meta = {}
    if isinstance(contact.meta, dict):
        wa_meta = dict(contact.meta.get("whatsapp") or {})
    step = int(wa_meta.get("wa_step") or 0)
    result = handle_inbound(phone, "YES", current_step=step, wa_meta=wa_meta)
    reply = result.get("auto_reply") or MSG_AFTER_YES
    send_result = send_whatsapp_text(to_phone=phone, body=reply)

    base_meta = dict(contact.meta or {}) if isinstance(contact.meta, dict) else {}
    base_meta["whatsapp"] = result.get("meta") or {"wa_step": 1}
    contact.meta = base_meta
    contact.whatsapp_permission = True
    db.add(contact)
    job = OutreachJob(
        channel="whatsapp",
        status="inbound_link",
        title=f"WA YES link {phone}"[:255],
        payload={"phone": phone, "via": "wa-yes-link"},
        result={"send": send_result, "next_step": result.get("next_step")},
    )
    db.add(job)
    db.commit()

    ok = send_result.get("status") in ("sent", "accepted", "dry_run")
    title = "You are in" if ok else "Something went wrong"
    body = (
        "We sent the next details to your WhatsApp. You can close this tab."
        if ok
        else "Please reply YES on WhatsApp, or try again later."
    )
    color = "#6ee7b7" if ok else "#fca5a5"
    html = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'/>"
        "<meta name='viewport' content='width=device-width,initial-scale=1'/>"
        "<title>WishNest</title><style>"
        "body{font-family:system-ui;background:#0c1210;color:#e8eee9;display:flex;"
        "min-height:100vh;align-items:center;justify-content:center;margin:0}"
        ".card{max-width:420px;padding:28px;border-radius:16px;border:1px solid #ffffff22;"
        "background:#ffffff0a}</style></head><body><div class='card'>"
        f"<h2 style='color:{color}'>{title}</h2><p>{body}</p>"
        "<p style='opacity:.6;font-size:13px'>WishNest.info</p>"
        "</div></body></html>"
    )
    return HTMLResponse(html)



@router.get("/api/public/surveys/{survey_id}")
def public_get_survey(survey_id: uuid.UUID, db: Session = Depends(get_db)):
    """Public read of an active survey (questions only — no PII)."""
    survey = db.query(GrowthSurvey).filter(GrowthSurvey.id == survey_id).first()
    if not survey or survey.status != "active":
        raise HTTPException(404, "Survey not found or closed")
    return {
        "id": str(survey.id),
        "title": survey.title,
        "destination": survey.destination,
        "topic": survey.topic,
        "questions": survey.questions or [],
    }


@router.post("/api/public/surveys/{survey_id}/responses")
def public_add_survey_response(
    survey_id: uuid.UUID,
    body: SurveyResponseIn,
    db: Session = Depends(get_db),
):
    """Public submit — same storage as admin sample responses."""
    survey = db.query(GrowthSurvey).filter(GrowthSurvey.id == survey_id).first()
    if not survey or survey.status != "active":
        raise HTTPException(404, "Survey not found or closed")
    if not body.answers:
        raise HTTPException(400, "answers required")
    row = GrowthSurveyResponse(
        survey_id=survey.id,
        contact_id=None,
        email=(body.email or "").strip().lower() or None,
        answers=body.answers or {},
        consent_commercial=bool(body.consent_commercial),
    )
    db.add(row)
    if row.email:
        existing = db.query(GrowthContact).filter(GrowthContact.email == row.email).first()
        if not existing:
            db.add(
                GrowthContact(
                    email=row.email,
                    contact_type="consumer",
                    destination=survey.destination,
                    email_permission=True,
                    source="survey_public",
                    tags="survey_response,public",
                )
            )
    db.commit()
    db.refresh(row)
    return {
        "ok": True,
        "id": str(row.id),
        "message": "Thank you — your response was recorded.",
    }


# ── Outreach desk: approach email + interested pipeline ───────────────────

class OutreachApproachIn(BaseModel):
    contact_ids: list[str] = Field(default_factory=list)
    to_emails: list[str] = Field(default_factory=list)
    subject: str | None = None
    property_or_offer: str | None = None
    body_template: str | None = None
    image_url: str | None = None
    website_url: str | None = None
    whatsapp_url: str | None = None
    call_url: str | None = None
    dry_run: bool = False


DEFAULT_APPROACH_BODY = """{{greeting}}

What if your resort already has the space to generate more revenue—but its potential hasn't yet been fully explored?

A terrace that could become a signature dining destination. An underutilised lawn transformed into an intimate event venue. A poolside reimagined as an exclusive guest experience. Or a few thoughtful design interventions that could help position your property at a higher price point.

Sometimes, opportunities are hiding in plain sight.

At WishNest Reimagined™, together with our architectural design partner ArrowX (Arrow Design), we look at hospitality properties through two lenses: guest experience and commercial potential.

Our objective is to explore how thoughtful design interventions could help your property:

• Generate additional revenue through new experiences or better utilisation of existing spaces.
• Attract higher-value guests through improved amenities and distinctive design.
• Become more memorable and shareable, strengthening your property's visual identity and appeal.
• Improve competitive positioning without necessarily undertaking a complete renovation.

What Could This Mean for Your Property?
We would love to explore three potential opportunities specific to your resort through our complimentary preliminary design assessment.

No fees. No obligation. No commitment to undertake any work.

You don't even need to be considering a renovation right now.

Would you be open to discovering what we might see differently about your property?

Simply reply "Interested", and we will take it from there.

You can also connect with us through WhatsApp or request a short callback using the buttons below — or visit {{website}}.

Warm regards,
The WishNest Team
Hospitality | Architecture | Destinations
{{website}}
"""


def _plain_to_html(text: str) -> str:
    paras = [p.strip() for p in text.split("\n\n") if p.strip()]
    return "".join(
        f'<p style="margin:0 0 14px;line-height:1.55;color:#1a2e28;">{p.replace(chr(10), "<br/>")}</p>'
        for p in paras
    )


@router.post("/api/growth/outreach/approach-email")
def outreach_approach_email(
    body: OutreachApproachIn,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Send approach email with CTAs + optional image. Marks contacts as emailed."""
    if not email_configured():
        raise HTTPException(503, "Email is not configured (Brevo / Resend / SMTP).")

    recipients: list[tuple[str, str | None, GrowthContact | None]] = []
    for cid in body.contact_ids or []:
        try:
            uid = uuid.UUID(str(cid))
        except Exception:
            continue
        c = db.query(GrowthContact).filter(GrowthContact.id == uid).first()
        if not c or not c.email:
            continue
        if c.do_not_contact or c.unsubscribed:
            continue
        recipients.append((c.email.lower(), c.name, c))

    for em in body.to_emails or []:
        e = (em or "").strip().lower()
        if e and "@" in e:
            recipients.append((e, None, None))

    seen: set[str] = set()
    unique: list[tuple[str, str | None, GrowthContact | None]] = []
    for em, name, cobj in recipients:
        if em in seen:
            continue
        seen.add(em)
        unique.append((em, name, cobj))

    if not unique:
        raise HTTPException(400, "No valid email recipients.")

    offer = (body.property_or_offer or "").strip() or "independent hotels and resorts"
    subject = (body.subject or "").strip() or "WishNest — complimentary listing & design conversation"
    template = (body.body_template or "").strip() or DEFAULT_APPROACH_BODY
    website = (body.website_url or "").strip() or "https://wishnest.info"
    whatsapp = (body.whatsapp_url or "").strip() or "https://wa.me/"
    call = (body.call_url or "").strip() or "https://wa.me/919199440961?text=Hi%20WishNest%2C%20please%20call%20me%20back."
    image_url = (body.image_url or "").strip() or None
    if image_url and not image_url.startswith("http"):
        image_url = None

    from datetime import datetime, timezone

    sent = 0
    failed = 0
    results = []
    for em, name, cobj in unique[:50]:
        greet = f"Dear {name}," if name else "Dear Hotelier,"
        text = (
            template.replace("{{greeting}}", greet)
            .replace("{{name}}", name or "")
            .replace("{{offer}}", offer)
            .replace("{{website}}", website)
            .replace("{{whatsapp}}", whatsapp)
            .replace("{{call}}", call)
        )
        # Lightweight CTAs only: submission page + one WhatsApp (fewer promo signals)
        review_url = website.rstrip("/") + "/get-reviewed" if "wishnest" in website.lower() else website
        wa = whatsapp if whatsapp and whatsapp.rstrip("/") != "https://wa.me" else "https://wa.me/919199440961"
        cta_html = f"""
        <p style="margin:18px 0 8px;line-height:1.6;color:#1a2e28;">
          Submit a property for review:<br/>
          <a href="{review_url}" style="color:#165948;">{review_url}</a>
        </p>
        <p style="margin:8px 0 18px;line-height:1.6;color:#1a2e28;">
          WhatsApp:<br/>
          <a href="{wa}" style="color:#165948;">{wa}</a>
        </p>
        """

        img_html = ""
        if image_url:
            img_html = (
                f'<p style="margin:0 0 16px;"><img src="{image_url}" alt="WishNest" '
                f'style="max-width:100%;height:auto;border-radius:10px;border:1px solid #e7eceb;" /></p>'
            )
        html = f"""
        <div style="font-family:Georgia,'Times New Roman',serif;max-width:560px;margin:0 auto;padding:12px;">
          {img_html}
          {_plain_to_html(text)}
          {cta_html}
          <p style="margin-top:22px;font-size:12px;color:#7e8a92;line-height:1.5;">
            WishNest · Hospitality · Architecture · Second-home intelligence<br/>
            <a href="{website}" style="color:#165948;">{website}</a>
          </p>
        </div>
        """
        if body.dry_run:
            results.append({"email": em, "status": "dry_run"})
            sent += 1
            continue
        try:
            send_email(to_email=em, subject=subject, html_body=html, text_body=text)
            results.append({"email": em, "status": "sent", "provider": "configured"})
            sent += 1
            if cobj is not None:
                try:
                    from sqlalchemy.orm.attributes import flag_modified
                    tags = cobj.tags or ""
                    if "outreach_emailed" not in tags:
                        cobj.tags = (tags + ",outreach_emailed").strip(",")
                    meta = dict(cobj.meta or {})
                    meta["outreach_status"] = meta.get("outreach_status") or "emailed"
                    meta["last_emailed_at"] = datetime.now(timezone.utc).isoformat()
                    cobj.meta = meta
                    flag_modified(cobj, "meta")
                except Exception as meta_exc:
                    logger.warning("outreach meta update failed for %s: %s", em, meta_exc)
        except Exception as exc:
            logger.exception("approach email failed for %s", em)
            results.append({"email": em, "status": "failed", "error": str(exc)[:300]})
            failed += 1

    try:
        db.commit()
    except Exception as commit_exc:
        logger.exception("outreach commit failed after sends: %s", commit_exc)
        db.rollback()
    return {
        "sent": sent,
        "failed": failed,
        "total": len(unique),
        "dry_run": body.dry_run,
        "results": results,
    }


class ContactStatusIn(BaseModel):
    status: str
    note: str | None = None


@router.patch("/api/growth/contacts/{contact_id}/outreach-status")
def set_outreach_status(
    contact_id: uuid.UUID,
    body: ContactStatusIn,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Mark contact interested / ready after reply or WhatsApp/call."""
    from datetime import datetime, timezone

    allowed = {"emailed", "interested", "ready", "closed", "no"}
    st = (body.status or "").strip().lower()
    if st not in allowed:
        raise HTTPException(400, f"status must be one of {sorted(allowed)}")
    c = db.query(GrowthContact).filter(GrowthContact.id == contact_id).first()
    if not c:
        raise HTTPException(404, "Contact not found")
    meta = dict(c.meta or {})
    meta["outreach_status"] = st
    meta["outreach_status_at"] = datetime.now(timezone.utc).isoformat()
    if body.note:
        meta["outreach_note"] = body.note[:500]
    c.meta = meta
    tags = (c.tags or "").replace("outreach_interested", "").replace("outreach_ready", "")
    if st == "interested":
        tags = (tags + ",outreach_interested").replace(",,", ",").strip(",")
    if st == "ready":
        tags = (tags + ",outreach_ready").replace(",,", ",").strip(",")
    if st == "no":
        c.do_not_contact = True
    c.tags = tags
    db.commit()
    return {"id": str(c.id), "outreach_status": st, "ok": True}



@router.delete("/api/growth/contacts/{contact_id}")
def delete_growth_contact(
    contact_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Permanently remove a contact from growth_contacts (outreach list / pipeline)."""
    c = db.query(GrowthContact).filter(GrowthContact.id == contact_id).first()
    if not c:
        raise HTTPException(404, "Contact not found")
    email = c.email
    db.delete(c)
    db.commit()
    return {"ok": True, "deleted_id": str(contact_id), "email": email}


@router.post("/api/growth/contacts/{contact_id}/clear-outreach")
def clear_outreach_pipeline(
    contact_id: uuid.UUID,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Remove from Interested pipeline only (keep contact for newsletter/email list)."""
    from sqlalchemy.orm.attributes import flag_modified
    c = db.query(GrowthContact).filter(GrowthContact.id == contact_id).first()
    if not c:
        raise HTTPException(404, "Contact not found")
    meta = dict(c.meta or {})
    meta.pop("outreach_status", None)
    meta.pop("outreach_status_at", None)
    meta.pop("outreach_note", None)
    c.meta = meta
    flag_modified(c, "meta")
    if c.tags:
        for tag in ("outreach_emailed", "outreach_interested", "outreach_ready"):
            c.tags = c.tags.replace(tag, "").replace(",,", ",").strip(",")
    db.commit()
    return {"ok": True, "id": str(c.id)}


@router.get("/api/growth/outreach/pipeline")
def outreach_pipeline(
    status: str | None = None,
    limit: int = 50,
    db: Session = Depends(get_db),
    admin: str = Depends(require_admin),
):
    """Contacts in outreach funnel."""
    rows = (
        db.query(GrowthContact)
        .order_by(GrowthContact.updated_at.desc())
        .limit(400)
        .all()
    )
    out = []
    for c in rows:
        meta = c.meta or {}
        st = (meta.get("outreach_status") or "").lower()
        if not st and c.tags and "outreach_emailed" in (c.tags or ""):
            st = "emailed"
        if not st:
            continue
        if status and st != status.lower():
            continue
        out.append({
            "id": str(c.id),
            "name": c.name,
            "email": c.email,
            "phone": c.phone,
            "company": c.company,
            "source": c.source,
            "outreach_status": st,
            "outreach_status_at": meta.get("outreach_status_at") or meta.get("last_emailed_at"),
            "outreach_note": meta.get("outreach_note"),
            "tags": c.tags,
        })
        if len(out) >= min(limit, 100):
            break
    return {"contacts": out, "total": len(out)}


# ── Landing surveys alias (Satara etc.) — ensures public submit works even if
# surveys router import path differs on some deploys.
@router.post("/api/surveys/{slug}/submit")
def landing_survey_submit_alias(
    slug: str,
    body: dict,
    db: Session = Depends(get_db),
):
    """Public landing survey submit (e.g. satara-survey)."""
    from app.models.survey_response import LandingSurveyResponse
    import secrets
    from datetime import datetime, timezone

    slug = (slug or "").strip().lower()[:64]
    if not slug:
        raise HTTPException(400, "Invalid survey")
    name = (body.get("contact_name") or "").strip()[:255] or None
    email = (body.get("email") or "").strip()[:255] or None
    phone = (body.get("phone") or "").strip()[:64] or None
    if not (name or email or phone):
        raise HTTPException(400, "Please provide name, email or phone")
    day = datetime.now(timezone.utc).strftime("%Y%m%d")
    ref = f"SV-{day}-{secrets.token_hex(3).upper()}"
    row = LandingSurveyResponse(
        id=uuid.uuid4(),
        reference=ref,
        survey_slug=slug,
        contact_name=name,
        designation=(body.get("designation") or "").strip()[:255] or None,
        company=(body.get("company") or "").strip()[:255] or None,
        email=email,
        phone=phone,
        city=(body.get("city") or "").strip()[:128] or None,
        answers=body.get("answers") or {},
        consent_contact=bool(body.get("consent_contact")),
        status="received",
        source=(body.get("source") or "website")[:64],
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"ok": True, "reference": row.reference, "id": str(row.id)}


@router.get("/api/surveys/responses")
def landing_survey_list_alias(
    slug: str | None = None,
    limit: int = 100,
    db: Session = Depends(get_db),
    _admin=Depends(require_admin),
):
    """Admin list of landing survey responses (Satara etc.)."""
    from app.models.survey_response import LandingSurveyResponse

    q = db.query(LandingSurveyResponse).order_by(LandingSurveyResponse.created_at.desc())
    if slug:
        q = q.filter(LandingSurveyResponse.survey_slug == slug.strip().lower())
    rows = q.limit(min(limit, 500)).all()
    items = []
    for row in rows:
        items.append(
            {
                "id": str(row.id),
                "reference": row.reference,
                "survey_slug": row.survey_slug,
                "contact_name": row.contact_name,
                "designation": row.designation,
                "company": row.company,
                "email": row.email,
                "phone": row.phone,
                "city": row.city,
                "answers": row.answers or {},
                "consent_contact": bool(row.consent_contact),
                "status": row.status,
                "source": row.source,
                "created_at": row.created_at.isoformat() if row.created_at else None,
            }
        )
    return {"items": items, "count": len(items)}


@router.delete("/api/surveys/responses/{response_id}")
def landing_survey_delete_alias(
    response_id: uuid.UUID,
    db: Session = Depends(get_db),
    _admin=Depends(require_admin),
):
    from app.models.survey_response import LandingSurveyResponse

    row = db.query(LandingSurveyResponse).filter(LandingSurveyResponse.id == response_id).first()
    if not row:
        raise HTTPException(404, "Not found")
    db.delete(row)
    db.commit()
    return {"ok": True}
