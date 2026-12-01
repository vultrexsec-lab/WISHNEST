/**
 * Primary paid-ad lead landing — architect / hospitality design inquiries.
 * URL: /project
 * Submissions → POST /api/submissions (CRM Project Submissions inbox)
 */
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { usePageMeta } from "@/hooks/usePageMeta";
import { trackEvent } from "@/lib/tracking";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "").replace(
  /\/$/,
  "",
);
function apiUrl(path: string) {
  return API_BASE ? `${API_BASE}${path}` : path;
}

/** Campaign WhatsApp — user specified */
const WA_NUMBER = "919406558643";

const PROJECT_TYPES = [
  "New Hotel / Resort",
  "Luxury Villa",
  "Existing Property Redesign / Renovation",
];

const UK_CITIES = [
  "Dehradun",
  "Mussoorie",
  "Rishikesh",
  "Nainital",
  "Tehri",
  "Mukteshwar",
  "Other (Uttarakhand)",
];

const LAND_STATUS = [
  "I already own land",
  "I own an existing building / property",
  "Looking to acquire land or property",
  "Not sure yet",
];

const BUDGETS = [
  "₹1 Crore – ₹2 Crores",
  "₹2 Crores – ₹3 Crores",
  "₹3 Crores – ₹4 Crores",
  "₹4 Crores – ₹5 Crores",
  "₹5 Crores+",
];

const TIMELINES = [
  "Immediately",
  "Within 1–3 Months",
  "3–6 Months",
  "6+ Months / Exploring",
];

const GALLERY = [
  {
    src: "/advisory/images/bridge-house-render.png",
    caption: "Residence in landscape",
    note: "Concept study — massing and view relationship",
  },
  {
    src: "/advisory/covers/forest-01.jpg",
    caption: "Hospitality & wellness",
    note: "Resort / retreat orientation in tree cover",
  },
  {
    src: "/advisory/covers/hilltop-01.jpg",
    caption: "Hill & horizon living",
    note: "Second-home and estate siting",
  },
  {
    src: "/advisory/covers/khaniyara-01.jpg",
    caption: "Villa in terrain",
    note: "Private villa against slope and sky",
  },
  {
    src: "/advisory/covers/proposed-01.jpg",
    caption: "Resort concept",
    note: "Illustrative hospitality product",
  },
  {
    src: "/advisory/covers/your-house-01.jpg",
    caption: "House in the hills",
    note: "Domestic scale in hill climate",
  },
  {
    src: "/advisory/covers/tons-01.jpg",
    caption: "River retreat",
    note: "Water-edge living concept",
  },
  {
    src: "/advisory/covers/tehri-01.jpg",
    caption: "Lake & pine",
    note: "Lakeside hospitality study",
  },
  {
    src: "/advisory/covers/satva-01.jpg",
    caption: "Wellness setting",
    note: "Quiet programme and landscape",
  },
];

function utmFromWindow() {
  if (typeof window === "undefined") return { utm_source: "", utm_medium: "", utm_campaign: "" };
  const q = new URLSearchParams(window.location.search);
  return {
    utm_source: q.get("utm_source") || "",
    utm_medium: q.get("utm_medium") || "",
    utm_campaign: q.get("utm_campaign") || "",
  };
}

export default function ProjectLeadPage() {
  usePageMeta({
    title: "Start a hospitality or villa project | WishNest × ArrowX",
    description:
      "Owners and developers: request a complimentary initial design conversation for hotels, resorts, villas and land. Design partner ArrowX. No obligation.",
    path: "/project",
  });

  const waHref = useMemo(() => {
    const msg =
      "Hello WishNest / ArrowX — I am exploring a hospitality or villa project and would like an initial design conversation.";
    return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  }, []);

  const [form, setForm] = useState({
    contact_name: "",
    email: "",
    phone: "",
    property_type: "",
    location: "",
    land_status: "",
    budget: "",
    timeline: "",
    preferred_slot: "",
    consent: false,
  });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [lightbox, setLightbox] = useState<number | null>(null);

  const set = (k: keyof typeof form, v: string | boolean) =>
    setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight")
        setLightbox((i) => (i === null ? 0 : (i + 1) % GALLERY.length));
      if (e.key === "ArrowLeft")
        setLightbox((i) => (i === null ? 0 : (i - 1 + GALLERY.length) % GALLERY.length));
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [lightbox]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const name = form.contact_name.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();
    if (name.length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 8) {
      setError("Please enter a valid mobile / WhatsApp number.");
      return;
    }
    if (!form.property_type) {
      setError("Please select a project type.");
      return;
    }
    if (!form.location) {
      setError("Please select property location / city.");
      return;
    }
    if (!form.land_status) {
      setError("Please select current property / land status.");
      return;
    }
    if (!form.budget) {
      setError("Please select an estimated project budget.");
      return;
    }
    if (!form.timeline) {
      setError("Please select a project timeline.");
      return;
    }
    if (!form.preferred_slot.trim()) {
      setError("Please share a preferred time slot for the 15-minute call.");
      return;
    }
    if (!form.consent) {
      setError("Please confirm we may contact you about this request.");
      return;
    }
    // API requires email — use provided or a reachable placeholder from phone
    const emailSafe = email.includes("@")
      ? email
      : `lead+${phone.replace(/\D/g, "").slice(-10)}@wishnest.leads`;
    setBusy(true);
    try {
      const utm = utmFromWindow();
      const propName = `${form.property_type} — ${form.location}`.slice(0, 255);
      const stage =
        form.land_status.includes("existing building") ||
        form.property_type.includes("Redesign")
          ? "existing"
          : form.land_status.includes("Looking")
            ? "upcoming"
            : "upcoming";
      const fd = new FormData();
      fd.append("property_name", propName);
      fd.append("contact_name", name);
      fd.append("email", emailSafe);
      fd.append("phone", phone);
      fd.append("whatsapp", phone);
      fd.append("location", form.location);
      fd.append("property_type", form.property_type);
      fd.append("project_stage", stage);
      fd.append(
        "project_details",
        [
          "Inbound from /project — Initial Property Assessment (15 min).",
          `Project type: ${form.property_type}`,
          `Location: ${form.location}`,
          `Land / property status: ${form.land_status}`,
          `Estimated budget: ${form.budget}`,
          `Timeline: ${form.timeline}`,
          `Preferred call slot: ${form.preferred_slot.trim()}`,
        ].join("\n"),
      );
      fd.append(
        "review_focus",
        "15-minute Initial Property Assessment call",
      );
      fd.append("source", "ad_project_landing");
      fd.append("consent_contact", "true");
      fd.append("consent_materials", "true");
      if (utm.utm_source) fd.append("utm_source", utm.utm_source);
      if (utm.utm_medium) fd.append("utm_medium", utm.utm_medium);
      if (utm.utm_campaign) fd.append("utm_campaign", utm.utm_campaign);

      const res = await fetch(apiUrl("/api/submissions"), { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : data.message || "Could not submit. Please try WhatsApp.",
        );
      }
      const ref = data.reference || "OK";
      setDone(ref);
      try {
        trackEvent("lead_created", {
          event_id: String(data.id || ref),
          source: "ad_project_landing",
        });
      } catch {
        /* ignore */
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Submit failed");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="pl-root">
        <style>{PL_CSS}</style>
        <div className="pl-wrap pl-thanks">
          <p className="pl-eyebrow">WishNest × ArrowX</p>
          <h1>Request received</h1>
          <p>
            Reference <strong className="pl-ref">{done}</strong>. Our team will review and reach
            out on email or WhatsApp — usually within one to two working days.
          </p>
          <p className="pl-muted">
            This is not a fee quote or construction commitment. A first conversation clarifies
            scope; any further work is agreed separately in writing.
          </p>
          <div className="pl-actions">
            <a className="pl-btn" href={waHref} target="_blank" rel="noreferrer">
              Message on WhatsApp
            </a>
            <Link href="/">
              <a className="pl-btn pl-ghost">Back to WishNest</a>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const lb = lightbox !== null ? GALLERY[lightbox] : null;

  return (
    <div className="pl-root">
      <style>{PL_CSS}</style>

      <header className="pl-top">
        <div className="pl-wrap pl-top-inner">
          <Link href="/">
            <a className="pl-brand">
              WishNest <span>× ArrowX</span>
            </a>
          </Link>
          <div className="pl-top-actions">
            <a className="pl-btn pl-btn-sm pl-ghost" href="#request">
              Form
            </a>
            <a className="pl-btn pl-btn-sm" href={waHref} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          </div>
        </div>
      </header>

      <section className="pl-banner">
        <div className="pl-wrap pl-banner-inner">
          <div>
            <p className="pl-eyebrow">WishNest × ArrowX</p>
            <h1>15-minute property assessment</h1>
            <p className="pl-banner-sub">
              Hotels, resorts &amp; villas in Uttarakhand — fill the form below. No obligation.
            </p>
          </div>
          <a className="pl-btn pl-btn-sm" href={waHref} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
        </div>
      </section>

      <section className="pl-wrap pl-form-sec" id="request">
        <div className="pl-form-grid">
          <form className="pl-card pl-card-first" onSubmit={onSubmit}>
            <p className="pl-form-title">Book your assessment</p>
            <p className="pl-form-sub">Takes under 2 minutes. We call only on the slot you prefer.</p>

            <label className="pl-field">
              <span>1. Full Name *</span>
              <input
                value={form.contact_name}
                onChange={(e) => set("contact_name", e.target.value)}
                autoComplete="name"
                placeholder="Your full name"
                required
              />
            </label>
            <label className="pl-field">
              <span>2. Phone / WhatsApp Number *</span>
              <input
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                autoComplete="tel"
                placeholder="+91 …"
                required
              />
            </label>
            <label className="pl-field">
              <span>Email (optional — for confirmation)</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                autoComplete="email"
                placeholder="you@email.com"
              />
            </label>
            <label className="pl-field">
              <span>3. Project Type *</span>
              <select
                value={form.property_type}
                onChange={(e) => set("property_type", e.target.value)}
                required
              >
                <option value="">Select project type…</option>
                {PROJECT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="pl-field">
              <span>4. Property Location / City *</span>
              <select
                value={form.location}
                onChange={(e) => set("location", e.target.value)}
                required
              >
                <option value="">Select city / district…</option>
                {UK_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <span className="pl-hint">Uttarakhand focus — Dehradun, Mussoorie, Rishikesh, Nainital, Tehri, Mukteshwar</span>
            </label>
            <label className="pl-field">
              <span>5. Current Property / Land Status *</span>
              <select
                value={form.land_status}
                onChange={(e) => set("land_status", e.target.value)}
                required
              >
                <option value="">Select status…</option>
                {LAND_STATUS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="pl-field">
              <span>6. Estimated Project Budget *</span>
              <select
                value={form.budget}
                onChange={(e) => set("budget", e.target.value)}
                required
              >
                <option value="">Select budget range…</option>
                {BUDGETS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
            <label className="pl-field">
              <span>7. Project Timeline *</span>
              <select
                value={form.timeline}
                onChange={(e) => set("timeline", e.target.value)}
                required
              >
                <option value="">When do you plan to start?…</option>
                {TIMELINES.map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <label className="pl-field">
              <span>8. Preferred Time Slot *</span>
              <input
                value={form.preferred_slot}
                onChange={(e) => set("preferred_slot", e.target.value)}
                placeholder="e.g. Tomorrow 4–6 PM, or Sat morning"
                required
              />
              <span className="pl-hint">Preferred date / time window for a 15-minute Initial Property Assessment call</span>
            </label>
            <label className="pl-consent">
              <input
                type="checkbox"
                checked={form.consent}
                onChange={(e) => set("consent", e.target.checked)}
              />
              <span>
                WishNest / ArrowX may contact me about this request on phone or WhatsApp. This is
                not a sales offer of rooms and not a guarantee of editorial coverage.
              </span>
            </label>
            {error && <p className="pl-err">{error}</p>}
            <button type="submit" className="pl-btn pl-btn-lg pl-btn-block" disabled={busy}>
              {busy ? "Sending…" : "Book 15-min assessment"}
            </button>
            <p className="pl-fine">
              By submitting you agree we may store this inquiry in our project CRM to respond to
              you.
            </p>
          </form>
        </div>
      </section>

      <section className="pl-strip pl-strip-below">
        <div className="pl-wrap pl-strip-grid">
          <div>
            <h3>What you get</h3>
            <p>A focused 15-minute call on site, product type and next design steps — not a free full design package.</p>
          </div>
          <div>
            <h3>Who this is for</h3>
            <p>Owners and developers planning hotels, resorts or villas in Uttarakhand.</p>
          </div>
          <div>
            <h3>After you submit</h3>
            <p>We confirm on WhatsApp and schedule your preferred slot. No obligation to proceed.</p>
          </div>
        </div>
      </section>

      <section className="pl-work" id="work">
        <div className="pl-wrap">
          <p className="pl-eyebrow">Selected work &amp; concepts</p>
          <h2>Visual language of the practice</h2>
          <p className="pl-muted pl-work-lede">
            Tap any image to open full size. These are illustrative studies from WishNest × ArrowX
            advisory material — not a claim that every frame is a completed commission.
          </p>
          <div className="pl-gallery">
            {GALLERY.map((g, i) => (
              <button
                key={g.src}
                type="button"
                className="pl-gallery-item"
                onClick={() => setLightbox(i)}
                aria-label={`Open ${g.caption}`}
              >
                <img src={g.src} alt={g.caption} loading="lazy" />
                <span className="pl-gallery-cap">
                  <strong>{g.caption}</strong>
                  <em>Tap to open</em>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="pl-wrap pl-process">
        <h2>Simple process</h2>
        <ol>
          <li>
            <strong>You write</strong> — form or WhatsApp with location and project type.
          </li>
          <li>
            <strong>We qualify</strong> — fit for hospitality / villa architecture conversation.
          </li>
          <li>
            <strong>First call or chat</strong> — scope, constraints, whether a formal brief makes
            sense.
          </li>
          <li>
            <strong>Only then</strong> — drawings, fees and timelines if both sides proceed.
          </li>
        </ol>
      </section>

      <section className="pl-wrap pl-faq">
        <h2>Questions owners ask</h2>
        <details>
          <summary>Is the first conversation really free?</summary>
          <p>
            Yes. The initial conversation is complimentary. Any paid design or documentation work is
            scoped and agreed in writing afterwards.
          </p>
        </details>
        <details>
          <summary>Do you only work on large hotels?</summary>
          <p>
            No. Boutique stays, villa projects, land-to-hospitality ideas and operating property
            upgrades are all relevant — if there is a serious brief.
          </p>
        </details>
        <details>
          <summary>Will submitting this get my property published on WishNest?</summary>
          <p>
            No. Editorial coverage is separate and never sold as part of a design inquiry. See our
            commercial disclosure.
          </p>
        </details>
        <details>
          <summary>Can I send drawings later?</summary>
          <p>
            Yes. Start with the form or WhatsApp. Site photos and drawings can follow once we know
            the conversation is a fit.
          </p>
        </details>
      </section>

      <footer className="pl-foot">
        <div className="pl-wrap">
          <p>
            WishNest.info · Design partner ArrowX ·{" "}
            <Link href="/commercial-disclosure">
              <a>Commercial disclosure</a>
            </Link>
          </p>
          <p className="pl-fine">
            Illustrative media from public advisory assets. Not an offer to sell real estate or
            hotel rooms.
          </p>
        </div>
      </footer>

      {lb && lightbox !== null && (
        <div
          className="pl-lb"
          role="dialog"
          aria-modal="true"
          aria-label={lb.caption}
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            className="pl-lb-close"
            onClick={() => setLightbox(null)}
            aria-label="Close"
          >
            ×
          </button>
          <button
            type="button"
            className="pl-lb-nav pl-lb-prev"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox((i) => (i === null ? 0 : (i - 1 + GALLERY.length) % GALLERY.length));
            }}
            aria-label="Previous"
          >
            ‹
          </button>
          <button
            type="button"
            className="pl-lb-nav pl-lb-next"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox((i) => (i === null ? 0 : (i + 1) % GALLERY.length));
            }}
            aria-label="Next"
          >
            ›
          </button>
          <figure className="pl-lb-fig" onClick={(e) => e.stopPropagation()}>
            <img src={lb.src} alt={lb.caption} />
            <figcaption>
              <strong>{lb.caption}</strong>
              <span>{lb.note}</span>
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}

const PL_CSS = `
.pl-root{--ink:#14201c;--muted:#5c6b64;--line:#d7ddd8;--paper:#f5f3ee;--green:#1c3d32;--gold:#c4a574;margin:0;font:16px/1.45 system-ui,-apple-system,sans-serif;color:var(--ink);background:var(--paper);min-height:100vh;padding-bottom:24px}
.pl-wrap{max-width:1040px;margin:0 auto;padding:0 20px}
.pl-eyebrow{font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;font-weight:700;color:var(--gold);margin:0 0 .5rem}
.pl-top{position:sticky;top:0;z-index:30;background:rgba(245,243,238,.92);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.pl-top-inner{display:flex;align-items:center;justify-content:space-between;height:56px}
.pl-top-actions{display:flex;gap:8px}
.pl-brand{font-family:Georgia,serif;font-size:1.15rem;color:var(--ink);text-decoration:none}
.pl-brand span{color:var(--green);font-size:.95rem}
.pl-banner{background:linear-gradient(135deg,#1c3d32 0%,#0d1a14 100%);color:#f7f5ef;padding:20px 0 18px;border-bottom:1px solid rgba(232,212,168,.2)}
.pl-banner-inner{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.pl-banner h1{font-family:Georgia,serif;font-weight:400;font-size:clamp(1.25rem,3.5vw,1.65rem);line-height:1.2;margin:0 0 .35rem}
.pl-banner-sub{margin:0;font-size:.88rem;opacity:.88;max-width:28rem;line-height:1.4}
.pl-banner .pl-eyebrow{color:var(--gold);margin-bottom:.35rem}
.pl-btn{display:inline-flex;align-items:center;justify-content:center;padding:12px 18px;border-radius:8px;border:0;background:#e8d4a8;color:#14201c;font-weight:650;font:inherit;cursor:pointer;text-decoration:none}
.pl-btn:hover{filter:brightness(1.03)}
.pl-btn-lg{padding:12px 18px;font-size:.95rem}
.pl-btn-sm{padding:8px 14px;font-size:.85rem}
.pl-btn-block{width:100%}
.pl-ghost{background:transparent;border:1px solid var(--line);color:var(--ink)}
.pl-ghost-light{background:transparent;border:1px solid rgba(255,255,255,.35);color:#f7f5ef}
.pl-ghost-dark{background:#fff;border:1px solid var(--line);color:var(--ink)}
.pl-actions{display:flex;flex-wrap:wrap;gap:10px}
.pl-strip{background:#fff;border-bottom:1px solid var(--line);padding:36px 0}
.pl-strip-grid{display:grid;gap:22px}
@media(min-width:800px){.pl-strip-grid{grid-template-columns:repeat(3,1fr)}}
.pl-strip h3{font-family:Georgia,serif;font-weight:400;margin:0 0 .4rem;color:var(--green)}
.pl-strip p{margin:0;color:var(--muted);font-size:.92rem}
.pl-pain{padding:40px 20px 8px}
.pl-pain-grid{display:grid;gap:12px;margin-top:12px}
@media(min-width:720px){.pl-pain-grid{grid-template-columns:repeat(2,1fr)}}
.pl-pain-card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px 16px}
.pl-pain-card h3{font-family:Georgia,serif;font-weight:400;font-size:1.05rem;margin:0 0 .35rem}
.pl-pain-card p{margin:0;color:var(--muted);font-size:.9rem}
.pl-form-sec{padding:16px 16px 28px}
.pl-form-grid{display:block;max-width:480px;margin:0 auto}
.pl-form-title{font-family:Georgia,serif;font-size:1.2rem;margin:0 0 .25rem;color:var(--green)}
.pl-form-sub{margin:0 0 14px;font-size:.85rem;color:var(--muted);line-height:1.4}
.pl-strip-below{padding:28px 0}
.pl-list{padding-left:1.1rem;color:var(--muted);margin:1rem 0 1.25rem}
.pl-card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:16px;box-shadow:0 8px 24px rgba(20,32,28,.05)}
.pl-card-first{margin-top:0}
.pl-field{display:block;margin-bottom:10px}
.pl-field span{display:block;font-size:.78rem;font-weight:650;margin-bottom:4px;color:#2a3530}
.pl-hint{display:block!important;font-weight:400!important;font-size:.7rem!important;color:var(--muted);margin-top:4px;line-height:1.3}
.pl-field input,.pl-field select,.pl-field textarea{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px 11px;border:1px solid var(--line);border-radius:8px;background:#fafaf8;min-height:44px}
.pl-field input:focus,.pl-field select:focus,.pl-field textarea:focus{outline:2px solid rgba(28,61,50,.25);border-color:var(--green)}
.pl-consent{display:flex;gap:8px;align-items:flex-start;font-size:.8rem;color:var(--muted);margin:8px 0 12px;line-height:1.35}
.pl-err{color:#a32e20;font-size:.9rem}
.pl-fine{font-size:.78rem;color:var(--muted);margin-top:12px}
.pl-muted{color:var(--muted)}
.pl-work{padding:24px 0 48px;background:#ebe8e1}
.pl-work h2{font-family:Georgia,serif;font-weight:400;margin:.25rem 0 .5rem}
.pl-work-lede{max-width:40rem;margin:0 0 1.5rem}
.pl-gallery{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
@media(min-width:720px){.pl-gallery{grid-template-columns:repeat(3,1fr)}}
.pl-gallery-item{margin:0;padding:0;border:0;background:#111;border-radius:10px;overflow:hidden;cursor:pointer;text-align:left;display:block;width:100%;font:inherit;color:inherit;position:relative}
.pl-gallery-item:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.pl-gallery-item img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;transition:transform .25s ease}
.pl-gallery-item:hover img{transform:scale(1.03)}
.pl-gallery-cap{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:.75rem;padding:8px 10px;color:rgba(255,255,255,.85);background:#1a2420}
.pl-gallery-cap em{font-style:normal;opacity:.65;font-size:.7rem}
.pl-process{padding:40px 20px 24px}
.pl-process h2,.pl-faq h2{font-family:Georgia,serif;font-weight:400}
.pl-process ol{padding-left:1.2rem;color:var(--muted)}
.pl-process li{margin-bottom:.75rem}
.pl-faq{padding:8px 20px 56px}
.pl-faq details{border:1px solid var(--line);border-radius:10px;background:#fff;padding:12px 14px;margin-bottom:8px}
.pl-faq summary{cursor:pointer;font-weight:650}
.pl-faq details p{margin:.6rem 0 0;color:var(--muted);font-size:.92rem}
.pl-thanks{padding:80px 20px}
.pl-thanks h1{font-family:Georgia,serif;font-weight:400}
.pl-ref{font-family:ui-monospace,monospace;color:var(--green)}
.pl-foot{border-top:1px solid var(--line);padding:28px 0;font-size:.85rem;color:var(--muted)}
.pl-foot a{color:var(--green)}

.pl-lb{position:fixed;inset:0;z-index:100;background:rgba(8,12,10,.92);display:flex;align-items:center;justify-content:center;padding:48px 16px 24px}
.pl-lb-fig{margin:0;max-width:min(960px,100%);max-height:100%;display:flex;flex-direction:column;align-items:center}
.pl-lb-fig img{max-width:100%;max-height:min(78vh,820px);object-fit:contain;border-radius:8px;box-shadow:0 20px 60px rgba(0,0,0,.45)}
.pl-lb-fig figcaption{color:#f0ebe3;text-align:center;margin-top:12px;font-size:.9rem;display:flex;flex-direction:column;gap:4px}
.pl-lb-fig figcaption span{opacity:.75;font-size:.82rem}
.pl-lb-close{position:absolute;top:12px;right:16px;border:0;background:rgba(255,255,255,.12);color:#fff;width:40px;height:40px;border-radius:999px;font-size:1.5rem;cursor:pointer;line-height:1}
.pl-lb-nav{position:absolute;top:50%;transform:translateY(-50%);border:0;background:rgba(255,255,255,.1);color:#fff;width:44px;height:44px;border-radius:999px;font-size:1.6rem;cursor:pointer}
.pl-lb-prev{left:10px}
.pl-lb-next{right:10px}
@media(prefers-reduced-motion:reduce){.pl-gallery-item img{transition:none}}
`;
