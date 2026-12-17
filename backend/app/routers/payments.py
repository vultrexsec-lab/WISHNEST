"""Razorpay orders for ArrowX design packages."""
from __future__ import annotations

import logging
import os
from typing import Any

import requests
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)
router = APIRouter(tags=["payments"])

PACKAGES: dict[str, dict[str, Any]] = {
    "p1": {
        "id": "p1",
        "name": "Concept & Vision",
        "amount_inr": 11000,
        "amount_paise": 11000 * 100,
    },
    "p2": {
        "id": "p2",
        "name": "Advanced Concept Design",
        "amount_inr": 51000,
        "amount_paise": 51000 * 100,
    },
    "p3": {
        "id": "p3",
        "name": "Premium Design Development",
        "amount_inr": 100000,
        "amount_paise": 100000 * 100,
    },
}


def _keys() -> tuple[str, str]:
    key_id = (os.getenv("RAZORPAY_KEY_ID") or "").strip()
    secret = (os.getenv("RAZORPAY_KEY_SECRET") or "").strip()
    if not key_id or not secret:
        raise HTTPException(
            503,
            "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server.",
        )
    return key_id, secret


class CreateOrderBody(BaseModel):
    package_id: str = Field(..., description="p1 | p2 | p3")
    name: str | None = None
    email: str | None = None
    phone: str | None = None


@router.get("/api/payments/razorpay/config")
def razorpay_config():
    key_id, _ = _keys()
    return {
        "key_id": key_id,
        "currency": "INR",
        "packages": {
            pid: {
                "id": p["id"],
                "name": p["name"],
                "amount_inr": p["amount_inr"],
            }
            for pid, p in PACKAGES.items()
        },
    }


@router.post("/api/payments/razorpay/order")
def create_order(body: CreateOrderBody):
    pkg = PACKAGES.get((body.package_id or "").strip().lower())
    if not pkg:
        raise HTTPException(400, "Invalid package_id. Use p1, p2 or p3.")

    key_id, secret = _keys()
    receipt = f"ax-{pkg['id']}-{os.urandom(4).hex()}"
    payload = {
        "amount": pkg["amount_paise"],
        "currency": "INR",
        "receipt": receipt[:40],
        "notes": {
            "package_id": pkg["id"],
            "package_name": pkg["name"],
            "source": "design-packages",
            "customer_name": (body.name or "")[:120],
            "customer_email": (body.email or "")[:120],
            "customer_phone": (body.phone or "")[:32],
        },
    }

    try:
        r = requests.post(
            "https://api.razorpay.com/v1/orders",
            json=payload,
            auth=(key_id, secret),
            timeout=25,
        )
    except requests.RequestException as e:
        logger.exception("Razorpay order request failed")
        raise HTTPException(502, f"Could not reach Razorpay: {e}") from e

    if r.status_code >= 400:
        logger.warning("Razorpay order error %s: %s", r.status_code, r.text[:300])
        raise HTTPException(502, f"Razorpay error: {r.text[:200]}")

    data = r.json()
    return {
        "order_id": data.get("id"),
        "amount": data.get("amount"),
        "currency": data.get("currency", "INR"),
        "key_id": key_id,
        "package_id": pkg["id"],
        "package_name": pkg["name"],
        "amount_inr": pkg["amount_inr"],
        "receipt": receipt,
    }


@router.post("/api/payments/razorpay/verify")
def verify_payment(body: dict[str, Any]):
    """Optional client callback after checkout success (signature check)."""
    import hashlib
    import hmac

    key_id, secret = _keys()
    order_id = str(body.get("razorpay_order_id") or "")
    payment_id = str(body.get("razorpay_payment_id") or "")
    signature = str(body.get("razorpay_signature") or "")
    if not order_id or not payment_id or not signature:
        raise HTTPException(400, "Missing razorpay_order_id, razorpay_payment_id or razorpay_signature")

    expected = hmac.new(
        secret.encode("utf-8"),
        f"{order_id}|{payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(expected, signature):
        raise HTTPException(400, "Invalid payment signature")

    return {
        "ok": True,
        "order_id": order_id,
        "payment_id": payment_id,
        "message": "Payment verified. Our team will contact you shortly.",
    }
