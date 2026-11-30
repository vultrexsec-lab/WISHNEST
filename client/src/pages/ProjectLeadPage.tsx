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
const WA_NUMBER = "919199440961";

const PROJECT_TYPES = [
  "Hotel / resort (new)",
  "Operating hotel / resort upgrade",
  "Boutique stay",
  "Villa / second home",
  "Villa community",
  "Land — hospitality potential",
  "Other",
];

const STAGES = [
  { value: "upcoming", label: "Upcoming / planning" },
  { value: "under_development", label: "Under development" },
  { value: "existing", label: "Operating property" },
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
    location: "",
    property_type: "",
    project_stage: "upcoming",
    property_name: "",
    project_details: "",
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
      setError("Please enter your name.");
      return;
    }
    if (!email.includes("@")) {
      setError("Please enter a valid email.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 8) {
      setError("Please enter a valid mobile / WhatsApp number.");
      return;
    }
    if (!form.consent) {
      setError("Please confirm we may contact you about this request.");
      return;
    }
    setBusy(true);
    try {
      const utm = utmFromWindow();
      const propName =
        form.property_name.trim() ||
        `${form.property_type || "Project"} — ${form.location.trim() || name}`;
      const fd = new FormData();
      fd.append("property_name", propName.slice(0, 255));
      fd.append("contact_name", name);
      fd.append("email", email);
      fd.append("phone", phone);
      fd.append("whatsapp", phone);
      fd.append("location", form.location.trim());
      fd.append("property_type", form.property_type || "Hospitality / villa");
      fd.append("project_stage", form.project_stage);
      fd.append(
        "project_details",
        [
          form.project_details.trim() || "(No extra detail)",
          `Type: ${form.property_type || "n/a"}`,
          "Inbound from /project ad landing — initial design conversation request.",
        ].join("\n"),
      );
      fd.append(
        "review_focus",
        "Complimentary initial design perspective / project conversation (ArrowX)",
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
              Request
            </a>
            <a className="pl-btn pl-btn-sm" href={waHref} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          </div>
        </div>
      </header>

      <section className="pl-hero">
        <video
          className="pl-hero-media"
          autoPlay
          muted
          loop
          playsInline
          poster="/advisory/images/bridge-house-render.png"
          controlsList="nodownload noplaybackrate noremoteplayback"
          disablePictureInPicture
          onContextMenu={(e) => e.preventDefault()}
          aria-hidden
        >
          <source src="/advisory/videos/land-potential.mp4" type="video/mp4" />
        </video>
        <img
          className="pl-hero-fallback"
          src="/advisory/images/bridge-house-render.png"
          alt=""
        />
        <div className="pl-hero-shade" />
        <div className="pl-wrap pl-hero-copy">
          <p className="pl-eyebrow">Architecture for hospitality &amp; second homes</p>
          <h1>Build the right project — before you spend on the wrong plan.</h1>
          <p className="pl-lede">
            For owners and developers of hotels, resorts, villas and land. A complimentary initial
            design conversation with design partner ArrowX. Clear thinking on site, product and
            guest experience — no obligation to proceed.
          </p>
          <div className="pl-meta">
            <span>Owners &amp; developers</span>
            <span>2-minute form</span>
            <span>WhatsApp reply option</span>
          </div>
          <div className="pl-actions">
            <a className="pl-btn pl-btn-lg" href="#request">
              Request a conversation
            </a>
            <a className="pl-btn pl-ghost-light" href={waHref} target="_blank" rel="noreferrer">
              Prefer WhatsApp
            </a>
          </div>
        </div>
      </section>

      <section className="pl-strip">
        <div className="pl-wrap pl-strip-grid">
          <div>
            <h3>What you get</h3>
            <p>
              A structured first discussion on site logic, product type, guest sequence and
              commercial sense — not a free full design set or construction drawings.
            </p>
          </div>
          <div>
            <h3>Who this is for</h3>
            <p>
              Landowners, hotel and resort operators, villa developers and promoters planning new
              or upgraded hospitality product in India and similar markets.
            </p>
          </div>
          <div>
            <h3>How WishNest fits</h3>
            <p>
              WishNest is an independent editorial platform. Design exploration is with partner
              ArrowX. Editorial coverage is never sold as a package with design work.
            </p>
          </div>
        </div>
      </section>

      <section className="pl-wrap pl-pain">
        <p className="pl-eyebrow">Typical situations we discuss</p>
        <div className="pl-pain-grid">
          <div className="pl-pain-card">
            <h3>Operating property feels dated</h3>
            <p>Rooms, arrival or F&amp;B no longer match the rate you want to defend.</p>
          </div>
          <div className="pl-pain-card">
            <h3>Land without a clear product</h3>
            <p>You own land and need a credible hospitality or villa direction before capital.</p>
          </div>
          <div className="pl-pain-card">
            <h3>New resort or boutique</h3>
            <p>Keys, villa mix and guest journey need to be set before detailed drawings.</p>
          </div>
          <div className="pl-pain-card">
            <h3>Second home / villa community</h3>
            <p>Privacy, views and shared amenities need a coherent architectural plan.</p>
          </div>
        </div>
      </section>

      <section className="pl-wrap pl-form-sec" id="request">
        <div className="pl-form-grid">
          <div className="pl-form-intro">
            <p className="pl-eyebrow">Start here</p>
            <h2>Request an initial design conversation</h2>
            <p className="pl-muted">
              Takes about two minutes. We use your details only to respond. Prefer chat? Use
              WhatsApp — same team.
            </p>
            <ul className="pl-list">
              <li>Hotel, resort, boutique, villa or land</li>
              <li>New build, upgrade or repositioning</li>
              <li>Next step only if both sides agree in writing</li>
            </ul>
            <a className="pl-btn pl-ghost" href={waHref} target="_blank" rel="noreferrer">
              Message on WhatsApp
            </a>
          </div>

          <form className="pl-card" onSubmit={onSubmit}>
            <label className="pl-field">
              <span>Your name *</span>
              <input
                value={form.contact_name}
                onChange={(e) => set("contact_name", e.target.value)}
                autoComplete="name"
                required
              />
            </label>
            <label className="pl-field">
              <span>Email *</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                autoComplete="email"
                required
              />
            </label>
            <label className="pl-field">
              <span>Mobile / WhatsApp *</span>
              <input
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                autoComplete="tel"
                placeholder="+91 …"
                required
              />
            </label>
            <label className="pl-field">
              <span>City / region</span>
              <input
                value={form.location}
                onChange={(e) => set("location", e.target.value)}
                placeholder="e.g. Lonavala, Jim Corbett, Goa"
              />
            </label>
            <label className="pl-field">
              <span>Project type</span>
              <select
                value={form.property_type}
                onChange={(e) => set("property_type", e.target.value)}
              >
                <option value="">Select…</option>
                {PROJECT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="pl-field">
              <span>Stage</span>
              <select
                value={form.project_stage}
                onChange={(e) => set("project_stage", e.target.value)}
              >
                {STAGES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="pl-field">
              <span>Property or project name (optional)</span>
              <input
                value={form.property_name}
                onChange={(e) => set("property_name", e.target.value)}
              />
            </label>
            <label className="pl-field">
              <span>What are you trying to solve? (optional)</span>
              <textarea
                rows={3}
                value={form.project_details}
                onChange={(e) => set("project_details", e.target.value)}
                placeholder="e.g. 40-key hill resort, rooms feel dated, want stronger arrival and F&B"
              />
            </label>
            <label className="pl-consent">
              <input
                type="checkbox"
                checked={form.consent}
                onChange={(e) => set("consent", e.target.checked)}
              />
              <span>
                WishNest / ArrowX may contact me about this project request. I understand this is
                not a sales offer of rooms and not a guarantee of editorial coverage.
              </span>
            </label>
            {error && <p className="pl-err">{error}</p>}
            <button type="submit" className="pl-btn pl-btn-lg pl-btn-block" disabled={busy}>
              {busy ? "Sending…" : "Submit request"}
            </button>
            <p className="pl-fine">
              By submitting you agree we may store this inquiry in our project CRM to respond to
              you.
            </p>
          </form>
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

      <div className="pl-sticky">
        <a className="pl-btn" href="#request">
          Request conversation
        </a>
        <a className="pl-btn pl-ghost-dark" href={waHref} target="_blank" rel="noreferrer">
          WhatsApp
        </a>
      </div>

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
.pl-root{--ink:#14201c;--muted:#5c6b64;--line:#d7ddd8;--paper:#f5f3ee;--green:#1c3d32;--gold:#c4a574;margin:0;font:16px/1.55 system-ui,-apple-system,sans-serif;color:var(--ink);background:var(--paper);min-height:100vh;padding-bottom:72px}
.pl-wrap{max-width:1040px;margin:0 auto;padding:0 20px}
.pl-eyebrow{font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;font-weight:700;color:var(--gold);margin:0 0 .5rem}
.pl-top{position:sticky;top:0;z-index:30;background:rgba(245,243,238,.92);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.pl-top-inner{display:flex;align-items:center;justify-content:space-between;height:56px}
.pl-top-actions{display:flex;gap:8px}
.pl-brand{font-family:Georgia,serif;font-size:1.15rem;color:var(--ink);text-decoration:none}
.pl-brand span{color:var(--green);font-size:.95rem}
.pl-hero{position:relative;min-height:520px;display:flex;align-items:flex-end;color:#f7f5ef;overflow:hidden}
.pl-hero-media,.pl-hero-fallback{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pl-hero-fallback{opacity:0;z-index:0}
.pl-hero-media{z-index:0}
.pl-hero-shade{position:absolute;inset:0;z-index:1;background:linear-gradient(to top,#0d1a14f6 12%,#0d1a1499 50%,#0d1a1433)}
.pl-hero-copy{position:relative;z-index:2;padding:48px 20px 44px}
.pl-hero h1{font-family:Georgia,serif;font-weight:400;font-size:clamp(1.75rem,4vw,2.75rem);line-height:1.15;margin:0 0 1rem;max-width:18ch}
.pl-lede{max-width:36rem;margin:0 0 1.1rem;opacity:.95;font-size:1.05rem}
.pl-meta{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 1.25rem}
.pl-meta span{font-size:.75rem;padding:6px 12px;border-radius:999px;border:1px solid rgba(232,212,168,.4);background:rgba(13,26,20,.35)}
.pl-btn{display:inline-flex;align-items:center;justify-content:center;padding:12px 18px;border-radius:8px;border:0;background:#e8d4a8;color:#14201c;font-weight:650;font:inherit;cursor:pointer;text-decoration:none}
.pl-btn:hover{filter:brightness(1.03)}
.pl-btn-lg{padding:14px 22px}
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
.pl-form-sec{padding:48px 20px}
.pl-form-grid{display:grid;gap:32px}
@media(min-width:900px){.pl-form-grid{grid-template-columns:1fr 1.05fr;align-items:start}}
.pl-form-intro h2{font-family:Georgia,serif;font-weight:400;margin:.25rem 0 0.75rem}
.pl-list{padding-left:1.1rem;color:var(--muted);margin:1rem 0 1.25rem}
.pl-card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:24px;box-shadow:0 10px 32px rgba(20,32,28,.05)}
.pl-field{display:block;margin-bottom:14px}
.pl-field span{display:block;font-size:.82rem;font-weight:650;margin-bottom:6px}
.pl-field input,.pl-field select,.pl-field textarea{width:100%;box-sizing:border-box;font:inherit;padding:11px 12px;border:1px solid var(--line);border-radius:8px;background:#fafaf8}
.pl-field input:focus,.pl-field select:focus,.pl-field textarea:focus{outline:2px solid rgba(28,61,50,.25);border-color:var(--green)}
.pl-consent{display:flex;gap:10px;align-items:flex-start;font-size:.88rem;color:var(--muted);margin:12px 0 16px}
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
.pl-sticky{position:fixed;bottom:0;left:0;right:0;z-index:40;display:flex;gap:8px;justify-content:center;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:rgba(245,243,238,.94);backdrop-filter:blur(8px);border-top:1px solid var(--line)}
.pl-lb{position:fixed;inset:0;z-index:100;background:rgba(8,12,10,.92);display:flex;align-items:center;justify-content:center;padding:48px 16px 24px}
.pl-lb-fig{margin:0;max-width:min(960px,100%);max-height:100%;display:flex;flex-direction:column;align-items:center}
.pl-lb-fig img{max-width:100%;max-height:min(78vh,820px);object-fit:contain;border-radius:8px;box-shadow:0 20px 60px rgba(0,0,0,.45)}
.pl-lb-fig figcaption{color:#f0ebe3;text-align:center;margin-top:12px;font-size:.9rem;display:flex;flex-direction:column;gap:4px}
.pl-lb-fig figcaption span{opacity:.75;font-size:.82rem}
.pl-lb-close{position:absolute;top:12px;right:16px;border:0;background:rgba(255,255,255,.12);color:#fff;width:40px;height:40px;border-radius:999px;font-size:1.5rem;cursor:pointer;line-height:1}
.pl-lb-nav{position:absolute;top:50%;transform:translateY(-50%);border:0;background:rgba(255,255,255,.1);color:#fff;width:44px;height:44px;border-radius:999px;font-size:1.6rem;cursor:pointer}
.pl-lb-prev{left:10px}
.pl-lb-next{right:10px}
@media(prefers-reduced-motion:reduce){.pl-hero-media{display:none}.pl-hero-fallback{opacity:1}.pl-gallery-item img{transition:none}}
`;
