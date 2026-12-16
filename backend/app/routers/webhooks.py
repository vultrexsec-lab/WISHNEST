"""Outbound webhook proxies (n8n / Adora). Avoid browser CORS + centralize secrets."""
from __future__ import annotations

import logging
import os
from typing import Any

import requests
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)
router = APIRouter(tags=["webhooks"])

# Override with env N8N_ARROWX_WEBHOOK if the Hostinger URL changes
DEFAULT_N8N = "https://breezy-peony-968547.hostingersite.com/webhook/arrowx-form"


class ArrowxFormPayload(BaseModel):
    data: dict[str, Any] = Field(default_factory=dict)


@router.post("/api/webhooks/n8n/arrowx-form")
def proxy_arrowx_form(body: dict[str, Any]):
    """
    Browser → WishNest API → n8n production webhook.
    Returns n8n status so the form can surface failures.
    """
    url = (os.getenv("N8N_ARROWX_WEBHOOK") or DEFAULT_N8N).strip()
    if not url:
        raise HTTPException(500, "N8N webhook URL not configured")

    try:
        r = requests.post(
            url,
            json=body,
            headers={
                "Content-Type": "application/json",
                "User-Agent": "WishNest-Backend/1.0",
                "Accept": "application/json",
            },
            timeout=20,
        )
    except requests.RequestException as e:
        logger.exception("n8n webhook request failed")
        raise HTTPException(502, f"Could not reach n8n webhook: {e}") from e

    text = (r.text or "")[:500]
    # Hostinger bot wall returns HTML 403
    if r.status_code == 403 or "Checking your browser" in text:
        raise HTTPException(
            502,
            "n8n host is blocking the request (Hostinger bot protection on /webhook/*). "
            "Disable JS challenge for /webhook and /webhook-test, and ensure the workflow is Active.",
        )

    if r.status_code >= 400:
        logger.warning("n8n webhook HTTP %s: %s", r.status_code, text)
        raise HTTPException(
            502,
            f"n8n returned {r.status_code}. "
            "If 404: activate the workflow (top-right toggle). Body: " + text[:200],
        )

    try:
        data = r.json()
    except Exception:
        data = {"ok": True, "raw": text[:200]}
    return {"ok": True, "n8n_status": r.status_code, "n8n": data}
