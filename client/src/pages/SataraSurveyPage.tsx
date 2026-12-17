/**
 * Satara Survey — Green Valley Satara
 * Premium project brief + agent questionnaire.
 * URL: /satara-survey
 */
import { FormEvent, useMemo, useState } from "react";
import { Link } from "wouter";

const API_BASE = (import.meta.env.VITE_API_URL as string) || "";

function api(path: string) {
  return API_BASE ? `${API_BASE}${path}` : path;
}

type Answers = Record<string, string | string[]>;

const DRIVERS = [
  "Championship golf/events",
  "International brand",
  "Heliport",
  "Private pool",
  "Views/nature",
  "Wellness",
  "Farm-to-table",
  "Mandir",
  "Privacy/security",
  "Dining/culture",
];

const OPERATORS = [
  "Four Seasons",
  "Aman",
  "Six Senses",
  "Ritz-Carlton",
  "St. Regis",
  "Mandarin Oriental",
  "Other/no preference",
];

const BARRIERS = [
  "Pricing",
  "Location/access",
  "Brand/operator",
  "Rental pool terms",
  "Approvals/delivery confidence",
  "Golf readiness",
  "Limited buyer demand",
  "Maintenance costs",
  "Resale liquidity",
  "Other",
  "None",
];

const PHASES = [
  "Senior living",
  "Mall Road / dining / retail",
  "AI and skills campus",
  "Healthcare",
  "Farm-to-table living",
  "Culture / theatre",
];

function RadioRow({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="ss-opts">
      {options.map((o) => (
        <label key={o} className={`ss-chip ${value === o ? "on" : ""}`}>
          <input
            type="radio"
            name={name}
            checked={value === o}
            onChange={() => onChange(o)}
          />
          <span>{o}</span>
        </label>
      ))}
    </div>
  );
}

function CheckGroup({
  options,
  values,
  onToggle,
  max,
}: {
  options: string[];
  values: string[];
  onToggle: (v: string) => void;
  max?: number;
}) {
  return (
    <div className="ss-opts">
      {options.map((o) => {
        const on = values.includes(o);
        return (
          <label key={o} className={`ss-chip ${on ? "on" : ""}`}>
            <input
              type="checkbox"
              checked={on}
              onChange={() => {
                if (on) onToggle(o);
                else if (!max || values.length < max) onToggle(o);
              }}
            />
            <span>{o}</span>
          </label>
        );
      })}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="ss-field">
      <label>{label}</label>
      {children}
    </div>
  );
}

export default function SataraSurveyPage() {
  const [tab, setTab] = useState<"brief" | "survey">("brief");
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Answers>({});
  const [contact, setContact] = useState({
    contact_name: "",
    designation: "",
    company: "",
    email: "",
    phone: "",
    city: "",
    consent_contact: false,
  });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const setAns = (key: string, val: string | string[]) =>
    setA((prev) => ({ ...prev, [key]: val }));

  const toggleMulti = (key: string, val: string) => {
    const cur = (a[key] as string[]) || [];
    setAns(key, cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val]);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    if (!contact.contact_name && !contact.email && !contact.phone) {
      setErr("Please add your name, email or mobile.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(api("/api/surveys/satara-survey/submit"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...contact,
          answers: a,
          source: "satara-survey",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || data.message || "Submit failed");
      setDone(data.reference || "OK");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (ex: unknown) {
      setErr(ex instanceof Error ? ex.message : "Could not submit");
    } finally {
      setBusy(false);
    }
  };

  const steps = useMemo(() => ["Overview", "Product & pricing", "Demand", "Contact"], []);
  const progressPct = Math.round(((step + 1) / steps.length) * 100);

  if (done) {
    return (
      <div className="ss-root">
        <style>{SS_CSS}</style>
        <div className="ss-wrap ss-thanks">
          <p className="ss-eyebrow">WishNest · Private channel research</p>
          <h1>Thank you — response recorded</h1>
          <p className="ss-lede-dark">
            Your professional view is with the research team. Reference{" "}
            <strong className="ss-ref">{done}</strong>.
          </p>
          <div className="ss-value-card">
            <p>
              Insights from this survey help shape Phase 1 villa mix, pricing bands and partner
              outreach. Your name is not published with the aggregate findings.
            </p>
          </div>
          <p className="ss-disclaimer">
            Any underwriting or sales commitment requires separate due diligence and written
            agreement. Brand names in the questionnaire are illustrative preferences only.
          </p>
          <a className="ss-btn" href="https://www.wishnest.info/">
            Back to WishNest
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="ss-root">
      <style>{SS_CSS}</style>

      {/* Top bar */}
      <header className="ss-top">
        <div className="ss-wrap ss-top-inner">
          <Link href="/">
            <a className="ss-logo">
              <span className="ss-logo-mark">▲</span> Green Valley Satara
            </a>
          </Link>
          <div className="ss-tabs">
            <button
              type="button"
              className={tab === "brief" ? "on" : ""}
              onClick={() => setTab("brief")}
            >
              Project Brief
            </button>
            <button
              type="button"
              className={tab === "survey" ? "on" : ""}
              onClick={() => setTab("survey")}
            >
              Agent Questionnaire
            </button>
          </div>
          {tab === "survey" && (
            <div className="ss-top-progress">
              <span>
                {step + 1} of {steps.length}
              </span>
              <div className="ss-bar">
                <div style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Hero — full video only (no overlay) */}
      <section className="ss-hero-video" aria-label="Green Valley Satara film">
        <div className="ss-video-shell">
          <iframe
            title="Green Valley Satara"
            src="https://www.youtube.com/embed/VAsHP_9Su3I?autoplay=1&mute=1&loop=1&playlist=VAsHP_9Su3I&controls=1&playsinline=1&rel=0&modestbranding=1"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="eager"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      </section>

      {/* Title block under video */}
      <section className="ss-hero-intro">
        <div className="ss-wrap">
          <p className="ss-eyebrow">Project brief</p>
          <h1>Green Valley Satara</h1>
          <p className="ss-lede">
            One destination. A lifetime of possibilities. A proposed <strong>330-acre</strong> integrated
            hill township in Satara, Maharashtra — luxury, nature, spirituality, culture and intelligent
            living.
          </p>
          <div className="ss-badges">
            <span>Satara, Maharashtra</span>
            <span>330 Acres</span>
            <span>Live · Work · Play · Retire Actively · Pray</span>
          </div>
        </div>
      </section>

      {tab === "brief" && (
        <main className="ss-wrap ss-brief-main">
          <div className="ss-layout">
            <aside className="ss-side">
              <nav>
                <a href="#overview" className="on">
                  Overview
                </a>
                <a href="#phase1">Phase 1</a>
                <a href="#ownership">Ownership & ROI</a>
                <a href="#vision">Wider Vision</a>
                <a href="#notes">Key Notes</a>
              </nav>
            </aside>

            <div className="ss-main">
              <section id="overview" className="ss-card">
                <h2>The Central Vision</h2>
                <p>
                  Green Valley Satara is not simply a residential development, golf estate or resort.
                  It is a destination designed around an entire way of life — integrating luxury, nature,
                  spirituality, culture, healthcare, education, sustainability and emerging technologies.
                </p>
                <div className="ss-pillars">
                  <div className="ss-pillar">
                    <strong>Premium Lifestyle</strong>
                    <span>100-acre golf, luxury villas, signature resort & wellness</span>
                  </div>
                  <div className="ss-pillar">
                    <strong>Spiritual & Cultural</strong>
                    <span>Iconic folded-hands mandir, Mall Road, theatre & community spaces</span>
                  </div>
                  <div className="ss-pillar">
                    <strong>Intergenerational</strong>
                    <span>Active senior living, healthcare, learning & skills</span>
                  </div>
                  <div className="ss-pillar">
                    <strong>City of the Future</strong>
                    <span>Smart infrastructure, automated farming, integrated command centre</span>
                  </div>
                </div>
              </section>

              <section className="ss-gallery">
                <h2>The Vision in Images</h2>
                <div className="ss-gallery-grid">
                  <figure>
                    <img src="/surveys/greenvalley/golf-estate.png" alt="Golf estate with luxury villas" />
                    <figcaption>100-acre golf course & hillside villas</figcaption>
                  </figure>
                  <figure>
                    <img src="/surveys/greenvalley/resort.png" alt="Signature circular resort" />
                    <figcaption>Signature destination resort</figcaption>
                  </figure>
                  <figure>
                    <img src="/surveys/greenvalley/mandir-exterior.png" alt="Folded-hands mandir at sunset" />
                    <figcaption>Iconic folded-hands mandir</figcaption>
                  </figure>
                  <figure>
                    <img src="/surveys/greenvalley/mandir-interior.png" alt="Mandir interior with sacred light" />
                    <figcaption>Sacred interior — sunlight between the hands</figcaption>
                  </figure>
                  <figure>
                    <img src="/surveys/greenvalley/villa.png" alt="Luxury hillside villa with infinity pool" />
                    <figcaption>Luxury villa living</figcaption>
                  </figure>
                </div>
                <p className="ss-note">Conceptual visualisations. Final design subject to approvals.</p>
              </section>

              <section id="phase1" className="ss-card">
                <h2>Phase 1 — Anchor Development</h2>
                <div className="ss-metrics">
                  <div className="ss-metric">
                    <strong>186-acre</strong>
                    <span>golf estate with a 100-acre championship-standard course</span>
                  </div>
                  <div className="ss-metric">
                    <strong>65 acres</strong>
                    <span>of villas · 100 luxury villas intended for sale</span>
                  </div>
                  <div className="ss-metric">
                    <strong>18 acres</strong>
                    <span>resort & wellness · 120-key hotel (retained by the project)</span>
                  </div>
                  <div className="ss-metric">
                    <strong>International hospitality brand</strong>
                    <span>envisaged for resort, villas and golf operations</span>
                  </div>
                </div>
                <p className="ss-note">Heliport planned, subject to statutory permissions.</p>
              </section>

              <section id="ownership" className="ss-card">
                <h2>Ownership & ROI</h2>
                <ul className="ss-checks">
                  <li>Managed ownership.</li>
                  <li>
                    Villas intended for a branded rental pool, with about <strong>20</strong>{" "}
                    complimentary owner-use days and operator discounts.
                  </li>
                  <li>
                    Target annual ROI around <strong>6%</strong> after operating expenses — subject to
                    performance; <em>not guaranteed</em>.
                  </li>
                </ul>
              </section>

              <section id="vision" className="ss-card">
                <h2>Wider Vision</h2>
                <p>Beyond Phase 1, the township integrates:</p>
                <ul className="ss-list">
                  <li>Active senior living (6 acres) & community hospital</li>
                  <li>Spiritual precinct (14 acres) with the iconic mandir</li>
                  <li>Mall Road, theatre & amphitheatre (25 acres)</li>
                  <li>Industry & skills campus (12 acres)</li>
                  <li>High-tech farm-to-table (28 acres)</li>
                  <li>Aviation & future mobility (3 acres)</li>
                  <li>Integrated command centre for air, water, energy & safety</li>
                </ul>
                <p className="ss-note">Philosophy: Live. Work. Play. Retire actively. Pray.</p>
              </section>

              <section id="notes" className="ss-card ss-disclaimer-card">
                <p>
                  Concept-stage research only. Plans, operator appointments, events, trust
                  arrangements and delivery remain subject to approvals and agreements.
                </p>
              </section>

              <div className="ss-cta-bar">
                <div>
                  <strong>Agent Questionnaire</strong>
                  <span>Your professional view · Four sections · About 8–10 minutes</span>
                </div>
                <button type="button" className="ss-btn" onClick={() => setTab("survey")}>
                  Start Questionnaire →
                </button>
              </div>
            </div>
          </div>
        </main>
      )}

      {tab === "survey" && (
        <main className="ss-wrap ss-survey-main">
          <div className="ss-survey-head">
            <h2>Agent Questionnaire</h2>
            <p>Four sections · about 8–10 minutes · responses support market research only.</p>
          </div>

          <div className="ss-step-pills">
            {steps.map((label, i) => (
              <button
                key={label}
                type="button"
                className={`ss-pill ${i === step ? "on" : ""} ${i < step ? "done" : ""}`}
                onClick={() => setStep(i)}
              >
                {i + 1}. {label}
              </button>
            ))}
          </div>

          <form className="ss-form" onSubmit={submit}>
            {step === 0 && (
              <div className="ss-panel">
                <p>
                  This survey is for licensed realtors and channel partners. Responses support market
                  research only — not an offer to sell property.
                </p>
                <p className="ss-muted">
                  Tick one per row unless the question says otherwise. You can move between sections
                  before submitting on the Contact step.
                </p>
                <button type="button" className="ss-btn ss-btn-lg" onClick={() => setStep(1)}>
                  Continue to Product & pricing
                </button>
              </div>
            )}

            {step === 1 && (
              <div className="ss-panel">
                <Field label="1. How compelling is the destination?">
                  <RadioRow
                    name="compelling"
                    options={["Very compelling", "Compelling", "Moderate", "Weak"]}
                    value={(a.compelling as string) || ""}
                    onChange={(v) => setAns("compelling", v)}
                  />
                </Field>
                <Field label="2. Likely buyers (select all that apply)">
                  <CheckGroup
                    options={["HNIs/UHNIs", "Business families", "NRIs", "Golfers", "Lifestyle/retirement"]}
                    values={(a.buyers as string[]) || []}
                    onToggle={(v) => toggleMulti("buyers", v)}
                  />
                </Field>
                <Field label="2b. Markets (select all that apply)">
                  <CheckGroup
                    options={["Mumbai", "Pune", "Satara", "Other Maharashtra", "Other India", "Overseas"]}
                    values={(a.markets as string[]) || []}
                    onToggle={(v) => toggleMulti("markets", v)}
                  />
                </Field>
                <Field label="3. Ideal villa size (sq ft)">
                  <RadioRow
                    name="villa_size"
                    options={["Under 2,500", "2,500–3,000", "3,001–4,000", "4,001–5,000", "5,000+"]}
                    value={(a.villa_size as string) || ""}
                    onChange={(v) => setAns("villa_size", v)}
                  />
                </Field>
                <Field label="Bedrooms">
                  <RadioRow
                    name="bedrooms"
                    options={["2", "3", "4", "5+"]}
                    value={(a.bedrooms as string) || ""}
                    onChange={(v) => setAns("bedrooms", v)}
                  />
                </Field>
                <Field label="Area basis">
                  <RadioRow
                    name="area_basis"
                    options={["Carpet", "Built-up"]}
                    value={(a.area_basis as string) || ""}
                    onChange={(v) => setAns("area_basis", v)}
                  />
                </Field>
                <Field label="Plot (sq ft)">
                  <RadioRow
                    name="plot"
                    options={["Under 5,000", "5,000–10,000", "10,001–20,000", "20,000+"]}
                    value={(a.plot as string) || ""}
                    onChange={(v) => setAns("plot", v)}
                  />
                </Field>
                <Field label="4. Achievable price — 3,000 sq ft (₹ crore)">
                  <RadioRow
                    name="price_3k"
                    options={["Under 5", "5–<8", "8–<10", "10–<12", "12+"]}
                    value={(a.price_3k as string) || ""}
                    onChange={(v) => setAns("price_3k", v)}
                  />
                </Field>
                <Field label="4b. 4,000 sq ft (₹ crore)">
                  <RadioRow
                    name="price_4k"
                    options={["Under 8", "8–<11", "11–<14", "14–<17", "17+"]}
                    value={(a.price_4k as string) || ""}
                    onChange={(v) => setAns("price_4k", v)}
                  />
                </Field>
                <Field label="4c. 5,000 sq ft (₹ crore)">
                  <RadioRow
                    name="price_5k"
                    options={["Under 10", "10–<15", "15–<20", "20–<25", "25+"]}
                    value={(a.price_5k as string) || ""}
                    onChange={(v) => setAns("price_5k", v)}
                  />
                </Field>
                <Field label="Ideal entry price (₹ crore)">
                  <RadioRow
                    name="entry_price"
                    options={["Under 5", "5–<8", "8–<10", "10+", "Unsure"]}
                    value={(a.entry_price as string) || ""}
                    onChange={(v) => setAns("entry_price", v)}
                  />
                </Field>
                <Field label="5. Purchase drivers (up to four)">
                  <CheckGroup
                    options={DRIVERS}
                    values={(a.drivers as string[]) || []}
                    onToggle={(v) => toggleMulti("drivers", v)}
                    max={4}
                  />
                </Field>
                <Field label="6. Preferred operator (up to three)">
                  <CheckGroup
                    options={OPERATORS}
                    values={(a.operators as string[]) || []}
                    onToggle={(v) => toggleMulti("operators", v)}
                    max={3}
                  />
                </Field>
                <Field label="Brand premium">
                  <RadioRow
                    name="brand_premium"
                    options={["None", "1–10%", "11–20%", "Above 20%", "Unsure"]}
                    value={(a.brand_premium as string) || ""}
                    onChange={(v) => setAns("brand_premium", v)}
                  />
                </Field>
                <Field label="Combined golf + hospitality management improves demand?">
                  <RadioRow
                    name="combined_mgmt"
                    options={["Yes", "No", "Unsure"]}
                    value={(a.combined_mgmt as string) || ""}
                    onChange={(v) => setAns("combined_mgmt", v)}
                  />
                </Field>
                <Field label="7. Managed rental pool appeal">
                  <RadioRow
                    name="rental_appeal"
                    options={["Yes", "No", "Only if optional"]}
                    value={(a.rental_appeal as string) || ""}
                    onChange={(v) => setAns("rental_appeal", v)}
                  />
                </Field>
                <Field label="Owner-use days / year">
                  <RadioRow
                    name="owner_days"
                    options={["20", "30", "45", "60+"]}
                    value={(a.owner_days as string) || ""}
                    onChange={(v) => setAns("owner_days", v)}
                  />
                </Field>
                <Field label="Expected net annual yield">
                  <RadioRow
                    name="yield"
                    options={["Below 4%", "4–<6%", "6–8%", "Above 8%"]}
                    value={(a.yield as string) || ""}
                    onChange={(v) => setAns("yield", v)}
                  />
                </Field>
                <Field label="Annual charges">
                  <RadioRow
                    name="charges"
                    options={["Under ₹5 lakh", "₹5–10 lakh", "Above ₹10 lakh", "Unsure"]}
                    value={(a.charges as string) || ""}
                    onChange={(v) => setAns("charges", v)}
                  />
                </Field>
                <div className="ss-nav">
                  <button type="button" className="ss-btn ghost" onClick={() => setStep(0)}>
                    Back
                  </button>
                  <button type="button" className="ss-btn" onClick={() => setStep(2)}>
                    Next: Demand
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="ss-panel">
                <Field label="8. Demand for future phases">
                  <div className="ss-table">
                    {PHASES.map((p) => (
                      <div key={p} className="ss-tr">
                        <span>{p}</span>
                        <RadioRow
                          name={`phase_${p}`}
                          options={["High", "Medium", "Low", "Unsure"]}
                          value={(a[`phase_${p}`] as string) || ""}
                          onChange={(v) => setAns(`phase_${p}`, v)}
                        />
                      </div>
                    ))}
                  </div>
                </Field>
                <Field label="9. Barriers (select all that apply)">
                  <CheckGroup
                    options={BARRIERS}
                    values={(a.barriers as string[]) || []}
                    onToggle={(v) => toggleMulti("barriers", v)}
                  />
                </Field>
                <Field label="10. Anything else that would strengthen demand?">
                  <textarea
                    value={(a.open as string) || ""}
                    onChange={(e) => setAns("open", e.target.value)}
                    rows={4}
                    placeholder="Optional notes"
                  />
                </Field>
                <div className="ss-nav">
                  <button type="button" className="ss-btn ghost" onClick={() => setStep(1)}>
                    Back
                  </button>
                  <button type="button" className="ss-btn" onClick={() => setStep(3)}>
                    Next: Contact
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="ss-panel">
                <Field label="Your name">
                  <input
                    value={contact.contact_name}
                    onChange={(e) => setContact({ ...contact, contact_name: e.target.value })}
                    placeholder="Full name"
                  />
                </Field>
                <Field label="Designation">
                  <input
                    value={contact.designation}
                    onChange={(e) => setContact({ ...contact, designation: e.target.value })}
                    placeholder="Optional"
                  />
                </Field>
                <Field label="Company / firm">
                  <input
                    value={contact.company}
                    onChange={(e) => setContact({ ...contact, company: e.target.value })}
                    placeholder="Optional"
                  />
                </Field>
                <Field label="Email">
                  <input
                    type="email"
                    value={contact.email}
                    onChange={(e) => setContact({ ...contact, email: e.target.value })}
                    placeholder="you@email.com"
                  />
                </Field>
                <Field label="Mobile">
                  <input
                    value={contact.phone}
                    onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                    placeholder="+91 …"
                  />
                </Field>
                <Field label="City">
                  <input
                    value={contact.city}
                    onChange={(e) => setContact({ ...contact, city: e.target.value })}
                    placeholder="Optional"
                  />
                </Field>
                <label className="ss-consent">
                  <input
                    type="checkbox"
                    checked={contact.consent_contact}
                    onChange={(e) =>
                      setContact({ ...contact, consent_contact: e.target.checked })
                    }
                  />
                  <span>WishNest may contact me about this research (optional).</span>
                </label>
                {err && <p className="ss-err">{err}</p>}
                <div className="ss-nav">
                  <button type="button" className="ss-btn ghost" onClick={() => setStep(2)}>
                    Back
                  </button>
                  <button type="submit" className="ss-btn" disabled={busy}>
                    {busy ? "Submitting…" : "Submit questionnaire"}
                  </button>
                </div>
              </div>
            )}
          </form>
        </main>
      )}
    </div>
  );
}

const SS_CSS = `
.ss-root{--ink:#1a2420;--muted:#6a756f;--line:#e8e6e1;--paper:#faf9f6;--green:#16382d;--soft:#eef4f0;--gold:#b89a6a;margin:0;font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;color:var(--ink);background:var(--paper);min-height:100vh}
.ss-wrap{max-width:1100px;margin:0 auto;padding:0 24px}
.ss-top{background:#0e241c;color:#f8f6f1;position:sticky;top:0;z-index:40;box-shadow:0 1px 0 rgba(255,255,255,.06)}
.ss-top-inner{display:flex;align-items:center;justify-content:space-between;height:64px;gap:20px}
.ss-logo{color:#f8f6f1;text-decoration:none;font-weight:600;font-size:.95rem;display:flex;align-items:center;gap:8px;letter-spacing:-.01em}
.ss-logo-mark{color:var(--gold);font-size:1.1rem}
.ss-tabs{display:flex;gap:2px;background:rgba(255,255,255,.08);border-radius:10px;padding:3px}
.ss-tabs button{background:transparent;border:none;color:#f8f6f1;padding:8px 16px;border-radius:8px;font-size:.84rem;cursor:pointer;font-weight:500}
.ss-tabs button.on{background:#fff;color:var(--green);font-weight:600}
.ss-top-progress{display:flex;align-items:center;gap:10px;font-size:.75rem;opacity:.8;min-width:90px}
.ss-bar{width:64px;height:3px;background:rgba(255,255,255,.15);border-radius:99px;overflow:hidden}
.ss-bar div{height:100%;background:var(--gold)}
.ss-hero-video{background:#0a0c0b;width:100%;display:flex;justify-content:center;align-items:center}
.ss-video-shell{position:relative;width:100%;max-width:480px;aspect-ratio:9/16;max-height:min(88vh,900px);margin:0 auto;background:#000;overflow:hidden}
.ss-video-shell iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
.ss-hero-intro{background:var(--paper,#f6f4ef);padding:28px 0 8px;color:var(--ink,#1a2e24)}
.ss-hero-intro h1{font-family:Georgia,"Times New Roman",serif;font-weight:400;font-size:clamp(2rem,5vw,3rem);margin:0 0 .6rem;line-height:1.08;letter-spacing:-.02em}
@media(min-width:768px){
  .ss-hero-video{padding:12px 0 0}
  .ss-video-shell{max-width:420px;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.25)}
}
@media(min-width:1100px){
  .ss-video-shell{max-width:460px}
}
.ss-hero{position:relative;min-height:320px;display:flex;align-items:flex-end;color:#f8f6f1;overflow:hidden}
.ss-hero-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ss-hero-shade{position:absolute;inset:0;background:linear-gradient(to top,#0e241ce8 15%,#0e241c66 55%,transparent)}
.ss-hero-copy{position:relative;z-index:1;padding:48px 0 36px}
.ss-eyebrow{letter-spacing:.16em;text-transform:uppercase;font-size:.7rem;color:var(--gold);margin:0 0 .6rem;font-weight:600}
.ss-hero h1{font-family:Georgia,"Times New Roman",serif;font-weight:400;font-size:clamp(2.2rem,5.5vw,3.2rem);margin:0 0 .6rem;line-height:1.05;letter-spacing:-.02em}
.ss-lede{max-width:34rem;margin:0 0 16px;font-size:1.05rem;opacity:.92;line-height:1.45}
.ss-badges{display:flex;flex-wrap:wrap;gap:8px}
.ss-badges span{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);padding:7px 14px;border-radius:8px;font-size:.78rem;font-weight:500}
.ss-brief-main{padding:32px 0 56px}
.ss-layout{display:grid;gap:24px}
@media(min-width:920px){.ss-layout{grid-template-columns:210px 1fr;align-items:start;gap:32px}}
.ss-side{position:sticky;top:80px}
.ss-side nav{display:flex;flex-direction:column;gap:1px;background:#fff;border:1px solid var(--line);border-radius:12px;padding:6px;box-shadow:0 1px 3px rgba(0,0,0,.03)}
.ss-side a{padding:10px 14px;border-radius:8px;text-decoration:none;color:var(--ink);font-size:.86rem;font-weight:500}
.ss-side a.on,.ss-side a:hover{background:var(--soft);color:var(--green)}
.ss-main{display:flex;flex-direction:column;gap:16px}
.ss-card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:22px 20px;box-shadow:0 1px 4px rgba(0,0,0,.03)}
.ss-pillars{display:grid;gap:10px;margin-top:14px}
@media(min-width:640px){.ss-pillars{grid-template-columns:1fr 1fr}}
.ss-pillar{background:#f8f7f4;border-radius:10px;padding:12px 14px}
.ss-pillar strong{display:block;color:var(--green);font-size:.95rem;margin-bottom:3px}
.ss-pillar span{font-size:.82rem;color:var(--muted);line-height:1.4}
.ss-gallery{background:#fff;border:1px solid var(--line);border-radius:16px;padding:22px 20px;box-shadow:0 1px 4px rgba(0,0,0,.03)}
.ss-gallery h2{font-family:Georgia,serif;font-weight:400;font-size:1.25rem;margin:0 0 14px;color:var(--green)}
.ss-gallery-grid{display:grid;gap:12px}
@media(min-width:700px){.ss-gallery-grid{grid-template-columns:1fr 1fr}}
.ss-gallery-grid figure{margin:0}
.ss-gallery-grid img{width:100%;height:220px;object-fit:cover;border-radius:12px;display:block}
.ss-gallery-grid figcaption{font-size:.8rem;color:var(--muted);margin-top:6px;padding:0 2px}
.ss-card h2{font-family:Georgia,serif;font-weight:400;font-size:1.25rem;margin:0 0 12px;color:var(--green);letter-spacing:-.01em}
.ss-metrics{display:grid;gap:12px}
@media(min-width:640px){.ss-metrics{grid-template-columns:1fr 1fr}}
.ss-metric{background:#f8f7f4;border-radius:12px;padding:16px;border:1px solid transparent}
.ss-metric strong{display:block;font-size:1.1rem;color:var(--green);margin-bottom:4px;font-weight:650}
.ss-metric span{font-size:.82rem;color:var(--muted);line-height:1.4}
.ss-note{font-size:.82rem;color:var(--muted);margin:12px 0 0;line-height:1.4}
.ss-checks,.ss-list{margin:0;padding-left:1.15rem;font-size:.92rem}
.ss-checks li,.ss-list li{margin:7px 0}
.ss-disclaimer-card{background:#f6f4ef;font-size:.84rem;color:var(--muted);border-style:dashed}
.ss-cta-bar{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px 20px;margin-top:8px;box-shadow:0 1px 4px rgba(0,0,0,.03)}
.ss-cta-bar strong{display:block;font-size:1rem}
.ss-cta-bar span{font-size:.8rem;color:var(--muted)}
.ss-survey-main{padding:32px 0 56px}
.ss-survey-head h2{font-family:Georgia,serif;font-weight:400;font-size:1.6rem;margin:0 0 .4rem}
.ss-survey-head p{margin:0 0 16px;color:var(--muted);font-size:.9rem}
.ss-step-pills{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:18px}
.ss-pill{background:#fff;border:1px solid var(--line);border-radius:999px;padding:7px 14px;font-size:.78rem;cursor:pointer;font-weight:500}
.ss-pill.on{background:var(--green);color:#fff;border-color:var(--green)}
.ss-pill.done{background:var(--soft);color:var(--green)}
.ss-form{background:#fff;border:1px solid var(--line);border-radius:16px;padding:22px;box-shadow:0 1px 4px rgba(0,0,0,.03)}
.ss-panel{display:flex;flex-direction:column;gap:16px}
.ss-field label{display:block;font-weight:600;font-size:.88rem;margin-bottom:8px}
.ss-opts{display:flex;flex-wrap:wrap;gap:7px}
.ss-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:7px 12px;font-size:.82rem;cursor:pointer;background:#fafaf8;font-weight:500}
.ss-chip.on{background:var(--green);color:#fff;border-color:var(--green)}
.ss-chip input{accent-color:var(--green)}
.ss-table{display:flex;flex-direction:column;gap:6px}
.ss-tr{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--line)}
.ss-tr span{font-size:.88rem;min-width:150px;font-weight:500}
.ss-field input,.ss-field textarea{width:100%;box-sizing:border-box;font:inherit;padding:11px 13px;border:1px solid var(--line);border-radius:10px;background:#fafaf8}
.ss-consent{display:flex;gap:8px;align-items:flex-start;font-size:.85rem;color:var(--muted)}
.ss-nav{display:flex;justify-content:space-between;gap:12px;margin-top:10px}
.ss-btn{display:inline-flex;align-items:center;justify-content:center;background:var(--green);color:#fff;border:none;padding:11px 18px;border-radius:10px;font-weight:600;font-size:.9rem;cursor:pointer;text-decoration:none}
.ss-btn.ghost{background:#fff;color:var(--green);border:1px solid var(--line)}
.ss-btn:disabled{opacity:.55;cursor:not-allowed}
.ss-err{color:#b42318;font-size:.85rem;margin:0}
.ss-thanks{padding:72px 0;text-align:center}
.ss-thanks h1{font-family:Georgia,serif;font-weight:400}
.ss-value-card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px;margin:18px 0;text-align:left}
.ss-disclaimer{font-size:.8rem;color:var(--muted)}
.ss-muted{color:var(--muted);font-size:.88rem}
@media(max-width:720px){
  .ss-top-inner{height:auto;flex-wrap:wrap;padding:12px 0;gap:10px}
  .ss-tabs{order:3;width:100%;justify-content:center}
  .ss-hero{min-height:240px}
  .ss-video-shell{max-width:100%;max-height:min(92vh,820px);border-radius:0}
  .ss-hero-intro{padding:20px 0 4px}
  .ss-cta-bar{flex-direction:column;align-items:flex-start}
  .ss-wrap{padding:0 16px}
}
`
