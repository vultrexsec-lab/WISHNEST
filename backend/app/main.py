"""
WishNest AI Research Editor Agent — FastAPI backend entrypoint.
"""
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.routers import approve, articles, auth, image_proxy, newsletter, research, vision, reimaging, submissions, growth, entities, listening, social, surveys
from app.routers import use_engine as use_engine_router
from app.routers import scheduler as scheduler_router
from app.routers import webhooks
from app.routers import payments
from app.models import automation  # noqa: F401 ensures settings table metadata is loaded
from app.models import media_blob  # noqa: F401 ensures media_blobs table metadata is loaded
from app.models import submission  # noqa: F401 ensures hospitality_submissions tables are loaded
from app.models import use_engine as use_engine_models  # noqa: F401 USE MVP P1 tables

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)

settings = get_settings()


def _sync_schema() -> None:
    """
    Force-add every ABCDE score column that might be missing from the articles
    table using raw SQL (ALTER TABLE … ADD COLUMN IF NOT EXISTS).

    This runs synchronously inside the lifespan handler before uvicorn begins
    serving requests, so it is guaranteed to execute even if start.sh's
    apply_columns.py step was skipped or silently failed on the host (Render).
    It is completely independent of Alembic's version-tracking state.
    """
    import logging
    from sqlalchemy import text
    from app.database import engine

    REQUIRED_COLS = [
        ("architecture_score",  "DOUBLE PRECISION"),
        ("landscape_score",     "DOUBLE PRECISION"),
        ("connectivity_score",  "DOUBLE PRECISION"),
        ("delight_score",       "DOUBLE PRECISION"),
        ("eat_explore_score",   "DOUBLE PRECISION"),
        ("abcde_overall",       "TEXT"),
        ("is_trash",            "BOOLEAN NOT NULL DEFAULT false"),
        ("place_id",            "TEXT"),
        ("newsletter_sent_at",  "TIMESTAMPTZ"),
    ]
    log = logging.getLogger("wishnest.schema")
    try:
        with engine.connect() as conn:
            # The daily automation is opt-in and must survive API restarts.
            automation.AutomationSettings.__table__.create(bind=conn, checkfirst=True)
            for col, pg_type in REQUIRED_COLS:
                conn.execute(
                    text(f"ALTER TABLE articles ADD COLUMN IF NOT EXISTS {col} {pg_type}")
                )
            automation_cols = [
                ("enabled", "BOOLEAN NOT NULL DEFAULT false"),
                ("daily_time", "VARCHAR(5) NOT NULL DEFAULT '08:00'"),
                ("timezone", "VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata'"),
                ("notification_email", "TEXT"),
                ("public_app_url", "TEXT"),
                ("last_run_date", "DATE"),
                ("last_run_status", "VARCHAR(32)"),
                ("last_run_message", "TEXT"),
                ("last_run_at", "TIMESTAMPTZ"),
                ("last_article_id", "VARCHAR(64)"),
                ("updated_at", "TIMESTAMPTZ NOT NULL DEFAULT now()"),
            ]
            for col, pg_type in automation_cols:
                conn.execute(
                    text(
                        f"ALTER TABLE automation_settings "
                        f"ADD COLUMN IF NOT EXISTS {col} {pg_type}"
                    )
                )
            # Partial unique index: one active (non-trashed) article per place_id.
            # Prevents duplicate rows when the scheduler or concurrent POST /api/research
            # requests race to insert articles for the same Google Maps property.
            # IF NOT EXISTS keeps this idempotent across restarts.
            conn.execute(text(
                "CREATE UNIQUE INDEX IF NOT EXISTS uq_articles_place_id_active "
                "ON articles (place_id) "
                "WHERE place_id IS NOT NULL AND is_trash = false"
            ))
            # Persistent image storage for Reimaging Studio (survives disk resets)
            conn.execute(text(
                """
                CREATE TABLE IF NOT EXISTS media_blobs (
                    id UUID PRIMARY KEY,
                    content_type VARCHAR(64) NOT NULL DEFAULT 'image/png',
                    filename VARCHAR(255),
                    data BYTEA NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                )
                """
            ))
            conn.execute(text(
                """
                CREATE TABLE IF NOT EXISTS hospitality_submissions (
                    id UUID PRIMARY KEY,
                    reference VARCHAR(32) NOT NULL UNIQUE,
                    property_name VARCHAR(255) NOT NULL,
                    project_stage VARCHAR(64) NOT NULL,
                    property_type VARCHAR(128),
                    company_name VARCHAR(255),
                    contact_name VARCHAR(255) NOT NULL,
                    contact_role VARCHAR(128),
                    email VARCHAR(255) NOT NULL,
                    phone VARCHAR(64),
                    whatsapp VARCHAR(64),
                    location VARCHAR(255),
                    website VARCHAR(512),
                    social_links TEXT,
                    unit_count VARCHAR(64),
                    project_details TEXT,
                    review_focus TEXT,
                    consent_contact BOOLEAN NOT NULL DEFAULT false,
                    consent_materials BOOLEAN NOT NULL DEFAULT false,
                    status VARCHAR(64) NOT NULL DEFAULT 'application_received',
                    source VARCHAR(64),
                    admin_notes TEXT,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                )
                """
            ))
            conn.execute(text(
                "CREATE INDEX IF NOT EXISTS ix_hospitality_submissions_email ON hospitality_submissions (email)"
            ))
            conn.execute(text(
                "CREATE INDEX IF NOT EXISTS ix_hospitality_submissions_status ON hospitality_submissions (status)"
            ))
            conn.execute(text(
                """
                CREATE TABLE IF NOT EXISTS submission_files (
                    id UUID PRIMARY KEY,
                    submission_id UUID NOT NULL REFERENCES hospitality_submissions(id) ON DELETE CASCADE,
                    original_name VARCHAR(512) NOT NULL,
                    stored_name VARCHAR(512) NOT NULL,
                    content_type VARCHAR(128),
                    size_bytes INTEGER,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                )
                """
            ))
            conn.execute(text(
                "CREATE INDEX IF NOT EXISTS ix_submission_files_submission_id ON submission_files (submission_id)"
            ))
            conn.commit()

            for col, typ in (
                ("utm_source", "VARCHAR(128)"),
                ("utm_medium", "VARCHAR(128)"),
                ("utm_campaign", "VARCHAR(128)"),
            ):
                conn.execute(text(
                    f"ALTER TABLE hospitality_submissions ADD COLUMN IF NOT EXISTS {col} {typ}"
                ))
            conn.commit()

            conn.execute(text(
                "ALTER TABLE newsletter_subscribers ADD COLUMN IF NOT EXISTS interests VARCHAR(512)"
            ))
            conn.commit()
        
            # Growth & Intelligence OS tables
            for tbl_sql in (
                """
                CREATE TABLE IF NOT EXISTS growth_contacts (
                    id UUID PRIMARY KEY,
                    external_mautic_id VARCHAR(64),
                    name VARCHAR(255),
                    email VARCHAR(255),
                    phone VARCHAR(64),
                    company VARCHAR(255),
                    contact_type VARCHAR(64),
                    country VARCHAR(64),
                    state VARCHAR(128),
                    city VARCHAR(128),
                    destination VARCHAR(128),
                    email_permission BOOLEAN DEFAULT false,
                    whatsapp_permission BOOLEAN DEFAULT false,
                    phone_permission BOOLEAN DEFAULT false,
                    unsubscribed BOOLEAN DEFAULT false,
                    do_not_contact BOOLEAN DEFAULT false,
                    tags TEXT,
                    interests TEXT,
                    intelligence_score INTEGER DEFAULT 0,
                    commercial_score INTEGER DEFAULT 0,
                    source VARCHAR(128),
                    notes TEXT,
                    meta JSONB,
                    created_at TIMESTAMPTZ DEFAULT now(),
                    updated_at TIMESTAMPTZ DEFAULT now()
                )
                """,
                """
                CREATE TABLE IF NOT EXISTS arrowx_opportunities (
                    id UUID PRIMARY KEY,
                    contact_id UUID,
                    source_type VARCHAR(64) NOT NULL,
                    source_id VARCHAR(128),
                    title VARCHAR(512) NOT NULL,
                    summary TEXT,
                    destination VARCHAR(128),
                    demand_signals JSONB,
                    status VARCHAR(64) NOT NULL DEFAULT 'new',
                    consent_commercial BOOLEAN DEFAULT false,
                    created_at TIMESTAMPTZ DEFAULT now(),
                    updated_at TIMESTAMPTZ DEFAULT now()
                )
                """,
                """
                CREATE TABLE IF NOT EXISTS seo_geo_runs (
                    id UUID PRIMARY KEY,
                    article_id VARCHAR(64) NOT NULL,
                    seo_score FLOAT,
                    geo_score FLOAT,
                    primary_keyword VARCHAR(255),
                    meta_title VARCHAR(512),
                    meta_description VARCHAR(1024),
                    direct_answer TEXT,
                    faq_json JSONB,
                    schema_json JSONB,
                    internal_links JSONB,
                    postiz_status VARCHAR(64),
                    postiz_payload JSONB,
                    raw JSONB,
                    created_at TIMESTAMPTZ DEFAULT now()
                )
                """,
                """
                CREATE TABLE IF NOT EXISTS audience_segments (
                    id UUID PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    description TEXT,
                    filters JSONB NOT NULL DEFAULT '{}',
                    contact_count INTEGER DEFAULT 0,
                    created_at TIMESTAMPTZ DEFAULT now(),
                    updated_at TIMESTAMPTZ DEFAULT now()
                )
                """,
                """
                CREATE TABLE IF NOT EXISTS growth_campaigns (
                    id UUID PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    campaign_type VARCHAR(64) NOT NULL DEFAULT 'lead_generation',
                    classification VARCHAR(64) NOT NULL DEFAULT 'commercial',
                    objective VARCHAR(128),
                    audience_filters JSONB,
                    audience_count INTEGER DEFAULT 0,
                    channels JSONB,
                    cta_label VARCHAR(255),
                    cta_url VARCHAR(512),
                    status VARCHAR(64) NOT NULL DEFAULT 'draft',
                    pack JSONB,
                    notes TEXT,
                    created_at TIMESTAMPTZ DEFAULT now(),
                    updated_at TIMESTAMPTZ DEFAULT now()
                )
                """,
                """
                CREATE TABLE IF NOT EXISTS growth_surveys (
                    id UUID PRIMARY KEY,
                    title VARCHAR(255) NOT NULL,
                    destination VARCHAR(128),
                    topic VARCHAR(128),
                    status VARCHAR(64) NOT NULL DEFAULT 'active',
                    questions JSONB,
                    created_at TIMESTAMPTZ DEFAULT now(),
                    updated_at TIMESTAMPTZ DEFAULT now()
                )
                """,
                """
                CREATE TABLE IF NOT EXISTS growth_survey_responses (
                    id UUID PRIMARY KEY,
                    survey_id UUID NOT NULL,
                    contact_id UUID,
                    email VARCHAR(255),
                    answers JSONB NOT NULL DEFAULT '{}',
                    consent_commercial BOOLEAN DEFAULT false,
                    created_at TIMESTAMPTZ DEFAULT now()
                )
                """,
                """
                CREATE TABLE IF NOT EXISTS outreach_jobs (
                    id UUID PRIMARY KEY,
                    channel VARCHAR(64) NOT NULL,
                    status VARCHAR(64) NOT NULL DEFAULT 'draft',
                    title VARCHAR(255) NOT NULL,
                    payload JSONB,
                    result JSONB,
                    created_at TIMESTAMPTZ DEFAULT now(),
                    updated_at TIMESTAMPTZ DEFAULT now()
                )
                """,
                """
                CREATE TABLE IF NOT EXISTS market_network_pulses (
                    id UUID PRIMARY KEY,
                    contact_id UUID,
                    respondent_role VARCHAR(64) NOT NULL DEFAULT 'broker',
                    region VARCHAR(128),
                    destination VARCHAR(128),
                    answers JSONB NOT NULL DEFAULT '{}',
                    email VARCHAR(255),
                    source VARCHAR(64) DEFAULT 'admin',
                    created_at TIMESTAMPTZ DEFAULT now()
                )
                """,
                """
                CREATE TABLE IF NOT EXISTS campaign_analytics_events (
                    id UUID PRIMARY KEY,
                    campaign_id UUID,
                    event_type VARCHAR(64) NOT NULL,
                    channel VARCHAR(64),
                    contact_email VARCHAR(255),
                    meta JSONB,
                    created_at TIMESTAMPTZ DEFAULT now()
                )
                
                
                CREATE TABLE IF NOT EXISTS listening_businesses (
                    id UUID PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    website_url VARCHAR(512),
                    description TEXT,
                    category VARCHAR(128),
                    offerings JSONB,
                    target_markets JSONB,
                    buyer_personas JSONB,
                    competitors JSONB,
                    profile JSONB,
                    status VARCHAR(64) NOT NULL DEFAULT 'active',
                    created_at TIMESTAMPTZ DEFAULT now(),
                    updated_at TIMESTAMPTZ DEFAULT now()
                );
                CREATE TABLE IF NOT EXISTS listening_campaigns (
                    id UUID PRIMARY KEY,
                    business_id UUID NOT NULL,
                    name VARCHAR(255) NOT NULL,
                    platforms JSONB,
                    keywords JSONB,
                    negative_keywords JSONB,
                    target_geography JSONB,
                    status VARCHAR(32) NOT NULL DEFAULT 'draft',
                    last_run_at TIMESTAMPTZ,
                    meta JSONB,
                    created_at TIMESTAMPTZ DEFAULT now(),
                    updated_at TIMESTAMPTZ DEFAULT now()
                );
                CREATE TABLE IF NOT EXISTS listening_discovery_jobs (
                    id UUID PRIMARY KEY,
                    campaign_id UUID NOT NULL,
                    status VARCHAR(32) NOT NULL DEFAULT 'queued',
                    platforms JSONB,
                    posts_found INTEGER DEFAULT 0,
                    opportunities_created INTEGER DEFAULT 0,
                    error TEXT,
                    started_at TIMESTAMPTZ,
                    finished_at TIMESTAMPTZ,
                    created_at TIMESTAMPTZ DEFAULT now()
                );
                CREATE TABLE IF NOT EXISTS listening_posts (
                    id UUID PRIMARY KEY,
                    campaign_id UUID,
                    platform VARCHAR(32) NOT NULL,
                    external_id VARCHAR(255),
                    url VARCHAR(1024) NOT NULL,
                    title VARCHAR(512),
                    body TEXT,
                    author_handle VARCHAR(255),
                    language VARCHAR(16),
                    location_mentioned VARCHAR(255),
                    published_at TIMESTAMPTZ,
                    comment_count INTEGER DEFAULT 0,
                    like_count INTEGER DEFAULT 0,
                    share_count INTEGER DEFAULT 0,
                    raw JSONB,
                    collected_at TIMESTAMPTZ DEFAULT now()
                );
                CREATE TABLE IF NOT EXISTS listening_comments (
                    id UUID PRIMARY KEY,
                    post_id UUID NOT NULL,
                    external_id VARCHAR(255),
                    body TEXT,
                    author_handle VARCHAR(255),
                    published_at TIMESTAMPTZ,
                    like_count INTEGER DEFAULT 0,
                    parent_external_id VARCHAR(255),
                    collected_at TIMESTAMPTZ DEFAULT now()
                );
                CREATE TABLE IF NOT EXISTS listening_opportunities (
                    id UUID PRIMARY KEY,
                    campaign_id UUID,
                    post_id UUID,
                    platform VARCHAR(32) NOT NULL,
                    source_url VARCHAR(1024) NOT NULL,
                    excerpt TEXT,
                    category VARCHAR(128),
                    requirement TEXT,
                    location VARCHAR(255),
                    budget_hint VARCHAR(128),
                    intent_score INTEGER DEFAULT 0,
                    intent_band VARCHAR(32),
                    stage VARCHAR(64),
                    recommended_action VARCHAR(255),
                    contact_eligible BOOLEAN DEFAULT false,
                    public_author VARCHAR(255),
                    evidence JSONB,
                    status VARCHAR(32) NOT NULL DEFAULT 'new',
                    created_at TIMESTAMPTZ DEFAULT now(),
                    updated_at TIMESTAMPTZ DEFAULT now()
                );
""",
            ):
                try:
                    conn.execute(text(tbl_sql))
                except Exception as te:
                    log.warning("Growth table create skipped: %s", te)
            conn.commit()

        # USE MVP P1 tables
        for use_sql in (
            """
                CREATE TABLE IF NOT EXISTS use_tenants (
                    id UUID PRIMARY KEY,
                    slug VARCHAR(64) NOT NULL UNIQUE,
                    name VARCHAR(255) NOT NULL,
                    product_summary TEXT,
                    website VARCHAR(512),
                    geography VARCHAR(255),
                    knowledge JSONB,
                    is_active BOOLEAN DEFAULT true,
                    created_at TIMESTAMPTZ DEFAULT now(),
                    updated_at TIMESTAMPTZ DEFAULT now()
                );
            """,
            """
                CREATE TABLE IF NOT EXISTS use_strategies (
                    id UUID PRIMARY KEY,
                    tenant_id UUID NOT NULL,
                    status VARCHAR(32) NOT NULL DEFAULT 'draft',
                    a01_output JSONB,
                    a02_output JSONB,
                    a00_output JSONB,
                    ceo_notes TEXT,
                    created_at TIMESTAMPTZ DEFAULT now(),
                    updated_at TIMESTAMPTZ DEFAULT now()
                );
            """,
            """
                CREATE TABLE IF NOT EXISTS use_audit_logs (
                    id UUID PRIMARY KEY,
                    tenant_id UUID,
                    strategy_id UUID,
                    agent_id VARCHAR(16) NOT NULL,
                    action VARCHAR(64) NOT NULL,
                    status VARCHAR(32) NOT NULL DEFAULT 'COMPLETED',
                    detail JSONB,
                    created_at TIMESTAMPTZ DEFAULT now()
                );
            """,
            "CREATE INDEX IF NOT EXISTS ix_use_strategies_tenant ON use_strategies (tenant_id);",
            "CREATE INDEX IF NOT EXISTS ix_use_audit_tenant ON use_audit_logs (tenant_id);",
            """
                CREATE TABLE IF NOT EXISTS use_leads (
                    id UUID PRIMARY KEY,
                    tenant_id UUID NOT NULL,
                    name VARCHAR(255),
                    email VARCHAR(255),
                    phone VARCHAR(64),
                    company VARCHAR(255),
                    role VARCHAR(128),
                    source VARCHAR(128),
                    stage VARCHAR(64) NOT NULL DEFAULT 'new',
                    email_consent BOOLEAN DEFAULT false,
                    whatsapp_consent BOOLEAN DEFAULT false,
                    phone_consent BOOLEAN DEFAULT false,
                    do_not_contact BOOLEAN DEFAULT false,
                    notes TEXT,
                    meta JSONB,
                    created_at TIMESTAMPTZ DEFAULT now(),
                    updated_at TIMESTAMPTZ DEFAULT now()
                );
            """,
            "CREATE INDEX IF NOT EXISTS ix_use_leads_tenant ON use_leads (tenant_id);",
            "CREATE INDEX IF NOT EXISTS ix_use_leads_email ON use_leads (email);",
        ):
            try:
                conn.execute(text(use_sql))
            except Exception as ue:
                log.warning("USE table create skipped: %s", ue)
        conn.commit()

        try:
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS landing_survey_responses (
                    id UUID PRIMARY KEY,
                    reference VARCHAR(32) NOT NULL UNIQUE,
                    survey_slug VARCHAR(64) NOT NULL,
                    contact_name VARCHAR(255),
                    designation VARCHAR(255),
                    company VARCHAR(255),
                    email VARCHAR(255),
                    phone VARCHAR(64),
                    city VARCHAR(128),
                    answers JSONB NOT NULL DEFAULT '{}'::jsonb,
                    consent_contact BOOLEAN NOT NULL DEFAULT false,
                    status VARCHAR(64) NOT NULL DEFAULT 'received',
                    source VARCHAR(64),
                    notes TEXT,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                )
            """))
            conn.execute(text(
                "CREATE INDEX IF NOT EXISTS ix_landing_survey_slug ON landing_survey_responses (survey_slug)"
            ))
            conn.execute(text(
                "CREATE INDEX IF NOT EXISTS ix_landing_survey_email ON landing_survey_responses (email)"
            ))
            conn.commit()
            log.info("Schema sync: media_blobs + hospitality_submissions + landing_survey_responses present.")
        except Exception as survey_exc:
            log.warning("landing_survey_responses sync skipped: %s", survey_exc)

    except Exception as exc:
        # Log but don't crash — the articles table may not exist yet on a
        # completely fresh DB; create_tables.py in start.sh handles that case.
        log.warning("Schema sync skipped: %s", exc)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Sync schema, start the weekly scheduler on boot; stop it on shutdown."""
    try:
        _sync_schema()
    except Exception as e:
        import logging
        logging.getLogger("wishnest").warning("Schema sync failed (continuing): %s", e)
    try:
        from app.services import scheduler_service
        scheduler_service.start_scheduler()
    except Exception as e:
        import logging
        logging.getLogger("wishnest").warning("Scheduler start failed (continuing): %s", e)
    yield
    try:
        from app.services import scheduler_service
        scheduler_service.stop_scheduler()
    except Exception:
        pass


app = FastAPI(
    title="WishNest AI Research Editor Agent",
    description="Backend powering research, drafting, scoring and human-approved publishing of WishNest editorial content.",
    version="0.1.0",
    lifespan=lifespan,
)

# Serve AI-generated article images under /api/static
STATIC_IMAGES_DIR = Path(__file__).resolve().parent / "static" / "images"
STATIC_IMAGES_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/api/static/images", StaticFiles(directory=str(STATIC_IMAGES_DIR)), name="static-images")

# CORS — allow_credentials=True requires explicit origins (no wildcard).
_ALWAYS_ALLOWED = [
    "https://public-brown-one-94.vercel.app",
    "https://wishnest.info",
    "https://www.wishnest.info",
    "https://wishnests.netlify.app",
]
_env_origins = [
    o.strip()
    for o in settings.cors_origins_raw.split(",")
    if o.strip() and o.strip() != "*"
]
_allow_origins = list(dict.fromkeys(_ALWAYS_ALLOWED + _env_origins))

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allow_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

app.include_router(auth.router)
app.include_router(research.router)
app.include_router(articles.router)
app.include_router(image_proxy.router)
app.include_router(approve.router)
app.include_router(newsletter.router)
app.include_router(submissions.router)
app.include_router(webhooks.router)
app.include_router(payments.router)
app.include_router(surveys.router)  # landing survey routes active (satara-survey)
app.include_router(scheduler_router.router)
app.include_router(vision.router)
app.include_router(reimaging.router)
app.include_router(growth.router)
app.include_router(entities.router)

app.include_router(listening.router)
app.include_router(use_engine_router.router)
app.include_router(social.router)

# SEO: public sitemap (also registered on articles router; kept here so deploy always exposes it)
@app.get("/api/sitemap.xml")
def _sitemap_xml():
    from app.database import SessionLocal
    from app.models.article import Article, ArticleStatus
    from fastapi.responses import Response as FastResponse
    static = [
        ("https://www.wishnest.info/", "daily", "1.0"),
        ("https://www.wishnest.info/reviews", "daily", "0.9"),
        ("https://www.wishnest.info/destinations", "weekly", "0.8"),
        ("https://www.wishnest.info/reimagined", "weekly", "0.9"),
        ("https://www.wishnest.info/best-of", "weekly", "0.7"),
        ("https://www.wishnest.info/methodology", "monthly", "0.6"),
        ("https://www.wishnest.info/editorial-standards", "monthly", "0.6"),
        ("https://www.wishnest.info/commercial-disclosure", "monthly", "0.6"),
        ("https://www.wishnest.info/get-reviewed", "monthly", "0.7"),
    ]
    db = SessionLocal()
    try:
        rows = (
            db.query(Article)
            .filter(
                Article.is_trash.is_(False),
                Article.status.in_(
                    [ArticleStatus.approved, ArticleStatus.scheduled, ArticleStatus.published]
                ),
            )
            .order_by(Article.updated_at.desc())
            .limit(500)
            .all()
        )
    finally:
        db.close()
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for loc, freq, pri in static:
        lines.append(
            f"  <url><loc>{loc}</loc><changefreq>{freq}</changefreq><priority>{pri}</priority></url>"
        )
    for a in rows:
        lines.append(
            f"  <url><loc>https://www.wishnest.info/article/{a.id}</loc>"
            f"<changefreq>weekly</changefreq><priority>0.8</priority></url>"
        )
    lines.append("</urlset>")
    return FastResponse(content="\n".join(lines), media_type="application/xml; charset=utf-8")



@app.get("/api/health")
@app.get("/health")
def health_check():
    return {"status": "ok", "service": "wishnest-api"}


# ── Serve built React frontend for all non-API routes ─────────────────────
# Mount the Vite build output so assets (JS/CSS/images) are served directly.
# The catch-all route below handles SPA client-side routing (e.g. /dashboard).
FRONTEND_DIST = Path(__file__).resolve().parents[2] / "dist" / "public"

if FRONTEND_DIST.exists():
    app.mount(
        "/assets",
        StaticFiles(directory=str(FRONTEND_DIST / "assets")),
        name="frontend-assets",
    )

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        """
        Catch-all: serve index.html for every path that isn't an /api route,
        so React Router (wouter) handles client-side navigation.
        """
        # Serve known static root files directly (favicon, robots.txt, etc.)
        candidate = FRONTEND_DIST / full_path
        if candidate.is_file():
            return FileResponse(str(candidate))
        # Everything else → SPA shell
        return FileResponse(str(FRONTEND_DIST / "index.html"))
else:
    @app.get("/")
    def root():
        return {"status": "ok", "service": "WishNest API (frontend not built)"}

                
