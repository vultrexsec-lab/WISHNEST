/**
 * Satara Survey — Green Valley Satara realtor / partner research landing.
 * URL: /satara-survey
 */
import { FormEvent, useMemo, useState } from "react";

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
        <label key={o} className="ss-chip">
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

export default function SataraSurveyPage() {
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

  const steps = useMemo(
    () => ["Brief", "Product & pricing", "Demand", "Contact"],
    [],
  );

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
          <p className="ss-muted">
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

      <header className="ss-hero">
        <video
          className="ss-hero-video"
          autoPlay
          muted
          loop
          playsInline
          poster="/surveys/satara-hero.png"
          controlsList="nodownload noplaybackrate noremoteplayback"
          disablePictureInPicture
          onContextMenu={(e) => e.preventDefault()}
          aria-hidden
        >
          <source src="/surveys/satara-aerial.mp4" type="video/mp4" />
        </video>
        <img src="/surveys/satara-hero.png" alt="" className="ss-hero-img" />
        <div className="ss-hero-shade" />
        <div className="ss-wrap ss-hero-copy">
          <p className="ss-eyebrow">WishNest.info · Exclusive realtor survey</p>
          <h1>Satara Golf &amp; Lifestyle Estate</h1>
          <p className="ss-lede">
            Green Valley Satara — championship golf and branded villa destination. Concept-stage
            research for professional partners.
          </p>
          <div className="ss-meta">
            <span>~8–10 minutes</span>
            <span>Confidential</span>
            <span>Shapes Phase 1 pricing &amp; mix</span>
          </div>
          <a className="ss-btn ss-btn-lg" href="#survey">
            Participate in the survey
          </a>
          <p className="ss-illust">Illustrative concept — not a sales offer</p>
        </div>
      </header>

      <section className="ss-value-strip">
        <div className="ss-wrap ss-value-grid">
          <div>
            <h3>Why this survey</h3>
            <p>
              Your view on price, brand preference and rental-pool terms is summarised for the
              development team — not published with your name.
            </p>
          </div>
          <div>
            <h3>Who should respond</h3>
            <p>
              Licensed realtors and channel partners active in luxury, second-home or hospitality
              inventory in Maharashtra and beyond.
            </p>
          </div>
          <div>
            <h3>What happens next</h3>
            <p>
              Complete four short sections. On submit you receive a reference code. WishNest may
              follow up only if you consent.
            </p>
          </div>
        </div>
      </section>

      <section className="ss-wrap ss-video-block">
        <p className="ss-eyebrow">Site context</p>
        <h2>The landscape</h2>
        <video
          className="ss-video"
          controls
          playsInline
          preload="metadata"
          poster="/surveys/satara-hero.png"
          controlsList="nodownload noplaybackrate noremoteplayback"
          disablePictureInPicture
          onContextMenu={(e) => e.preventDefault()}
        >
          <source src="/surveys/satara-aerial.mp4" type="video/mp4" />
        </video>
        <p className="ss-muted">
          Aerial context of the Satara hills and water — for orientation only; not a project
          boundary claim.
        </p>
      </section>

      <section className="ss-wrap ss-brief">
        <p className="ss-eyebrow">Project brief</p>
        <h2>Green Valley Satara</h2>
        <p>
          A proposed <strong>330-acre</strong> hill township in Satara, Maharashtra, for clients
          seeking nature, sport, wellness, privacy and community.
        </p>
        <h3>Phase 1 — anchor development</h3>
        <ul>
          <li>
            <strong>186-acre</strong> golf estate with a <strong>100-acre</strong> championship-standard
            course
          </li>
          <li>
            <strong>65 acres</strong> of villas · <strong>100</strong> luxury villas intended for sale
          </li>
          <li>
            <strong>18 acres</strong> resort &amp; wellness · <strong>120-key</strong> hotel retained by
            the project
          </li>
          <li>International hospitality brand envisaged for resort, villas and golf operations</li>
          <li>Heliport planned, subject to statutory permissions</li>
        </ul>
        <h3>Managed ownership</h3>
        <p>
          Villas intended for a branded rental pool, with about <strong>20</strong> complimentary
          owner-use days and operator discounts. Target annual ROI around <strong>6%</strong> after
          operating expenses — subject to performance; <strong>not guaranteed</strong>.
        </p>
        <h3>Wider vision</h3>
        <p>
          Future phases may include senior living, Mall Road (dining / retail / culture), an AI and
          skills campus, healthcare and farm-to-table living — refined with market demand, including
          this survey.
        </p>
        <p className="ss-disclaimer">
          Concept-stage research only. Plans, operator appointments, events, trust arrangements and
          delivery remain subject to approvals and agreements.
        </p>
      </section>

      <section className="ss-wrap ss-survey-sec" id="survey">
        <p className="ss-eyebrow">Agent questionnaire</p>
        <h2>Your professional view</h2>
        <p className="ss-survey-intro">
          Four sections · about 8–10 minutes · you can move back before final submit.
        </p>
        <div className="ss-progress" aria-hidden>
          <div className="ss-progress-bar" style={{ width: `${progressPct}%` }} />
        </div>
        <p className="ss-progress-label">
          Step {step + 1} of {steps.length} · {steps[step]}
        </p>
        <div className="ss-steps">
          {steps.map((label, i) => (
            <button
              key={label}
              type="button"
              className={`ss-step ${i === step ? "active" : ""} ${i < step ? "done" : ""}`}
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
                Start questionnaire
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
              <Field label="9. Saleability at indicative planning prices (3k ₹10cr · 4k ₹14cr · 5k ₹20cr — not final)">
                <RadioRow
                  name="saleability"
                  options={["Very saleable", "Saleable", "Requires repricing", "Not saleable"]}
                  value={(a.saleability as string) || ""}
                  onChange={(v) => setAns("saleability", v)}
                />
              </Field>
              <Field label="Preferred mix">
                <RadioRow
                  name="mix"
                  options={["More smaller villas", "Current mix", "More larger villas"]}
                  value={(a.mix as string) || ""}
                  onChange={(v) => setAns("mix", v)}
                />
              </Field>
              <Field label="10. Launch participation via WishNest.info">
                <RadioRow
                  name="launch"
                  options={["Definitely", "Probably", "Conditional", "Not interested"]}
                  value={(a.launch as string) || ""}
                  onChange={(v) => setAns("launch", v)}
                />
              </Field>
              <Field label="Brokerage">
                <RadioRow
                  name="brokerage"
                  options={["Under 2%", "2–3%", "Above 3–5%", "Above 5%"]}
                  value={(a.brokerage as string) || ""}
                  onChange={(v) => setAns("brokerage", v)}
                />
              </Field>
              <Field label="Territory">
                <CheckGroup
                  options={["Mumbai", "Pune", "Satara", "Pan-India", "International"]}
                  values={(a.territory as string[]) || []}
                  onToggle={(v) => toggleMulti("territory", v)}
                />
              </Field>
              <Field label="11. Qualified buyers in 60 days">
                <RadioRow
                  name="buyers_60"
                  options={["0", "1–5", "6–10", "11–20", "21+"]}
                  value={(a.buyers_60 as string) || ""}
                  onChange={(v) => setAns("buyers_60", v)}
                />
              </Field>
              <Field label="Buyer LOIs in 60 days">
                <RadioRow
                  name="lois_60"
                  options={["0", "1–5", "6–10", "11+"]}
                  value={(a.lois_60 as string) || ""}
                  onChange={(v) => setAns("lois_60", v)}
                />
              </Field>
              <Field label="Sales in 6 months">
                <RadioRow
                  name="sales_6m"
                  options={["0", "1–2", "3–5", "6–10", "11+"]}
                  value={(a.sales_6m as string) || ""}
                  onChange={(v) => setAns("sales_6m", v)}
                />
              </Field>
              <Field label="Sales in 12 months">
                <RadioRow
                  name="sales_12m"
                  options={["0", "1–2", "3–5", "6–10", "11+"]}
                  value={(a.sales_12m as string) || ""}
                  onChange={(v) => setAns("sales_12m", v)}
                />
              </Field>
              <Field label="12. Underwriting / sales commitment">
                <RadioRow
                  name="commitment"
                  options={[
                    "Referral only",
                    "Non-binding target",
                    "Exclusive mandate with target",
                    "Firm minimum purchase commitment",
                    "Not interested",
                  ]}
                  value={(a.commitment as string) || ""}
                  onChange={(v) => setAns("commitment", v)}
                />
              </Field>
              <Field label="Units">
                <RadioRow
                  name="units"
                  options={["1–2", "3–5", "6–10", "11+", "Not applicable"]}
                  value={(a.units as string) || ""}
                  onChange={(v) => setAns("units", v)}
                />
              </Field>
              <Field label="Period">
                <RadioRow
                  name="period"
                  options={["3 months", "6 months", "12 months", "Other / N.A."]}
                  value={(a.period as string) || ""}
                  onChange={(v) => setAns("period", v)}
                />
              </Field>
              <Field label="Security">
                <RadioRow
                  name="security"
                  options={["Deposit", "Bank guarantee", "None", "To be negotiated / N.A."]}
                  value={(a.security as string) || ""}
                  onChange={(v) => setAns("security", v)}
                />
              </Field>
              <Field label="Required discount">
                <RadioRow
                  name="discount"
                  options={["None", "Up to 5%", "Above 5–10%", "Above 10%", "N.A."]}
                  value={(a.discount as string) || ""}
                  onChange={(v) => setAns("discount", v)}
                />
              </Field>
              <Field label="13. Main barriers (select all that apply)">
                <CheckGroup
                  options={BARRIERS}
                  values={(a.barriers as string[]) || []}
                  onToggle={(v) => toggleMulti("barriers", v)}
                />
              </Field>
              <Field label="Anything further (optional)">
                <textarea
                  className="ss-ta"
                  rows={4}
                  value={(a.notes as string) || ""}
                  onChange={(e) => setAns("notes", e.target.value)}
                  placeholder="Optional comments"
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
              <Field label="Key contact person">
                <input
                  className="ss-input"
                  value={contact.contact_name}
                  onChange={(e) => setContact({ ...contact, contact_name: e.target.value })}
                />
              </Field>
              <Field label="Designation">
                <input
                  className="ss-input"
                  value={contact.designation}
                  onChange={(e) => setContact({ ...contact, designation: e.target.value })}
                />
              </Field>
              <Field label="Agency / company">
                <input
                  className="ss-input"
                  value={contact.company}
                  onChange={(e) => setContact({ ...contact, company: e.target.value })}
                />
              </Field>
              <Field label="Mobile / WhatsApp">
                <input
                  className="ss-input"
                  value={contact.phone}
                  onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                />
              </Field>
              <Field label="Email">
                <input
                  className="ss-input"
                  type="email"
                  value={contact.email}
                  onChange={(e) => setContact({ ...contact, email: e.target.value })}
                />
              </Field>
              <Field label="City / market">
                <input
                  className="ss-input"
                  value={contact.city}
                  onChange={(e) => setContact({ ...contact, city: e.target.value })}
                />
              </Field>
              <Field label="Luxury property sales in last 12 months">
                <RadioRow
                  name="lux_sales"
                  options={["0", "1–5", "6–10", "11+"]}
                  value={(a.lux_sales as string) || ""}
                  onChange={(v) => setAns("lux_sales", v)}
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
                <span>WishNest.info may contact me to discuss the project</span>
              </label>
              {err && <p className="ss-err">{err}</p>}
              <div className="ss-nav">
                <button type="button" className="ss-btn ghost" onClick={() => setStep(2)}>
                  Back
                </button>
                <button type="submit" className="ss-btn ss-btn-lg" disabled={busy}>
                  {busy ? "Submitting…" : "Submit survey"}
                </button>
              </div>
              <p className="ss-muted" style={{ marginTop: 16 }}>
                Responses are for market research. Brand names are illustrative preferences only, not
                confirmed appointments.
              </p>
            </div>
          )}
        </form>
      </section>

      <footer className="ss-footer">
        <div className="ss-wrap">
          <p>WishNest.info · Confidential market research</p>
          <a href="https://www.wishnest.info/">wishnest.info</a>
        </div>
      </footer>

      {step > 0 && step < 3 && (
        <div className="ss-sticky">
          <button
            type="button"
            className="ss-btn"
            onClick={() => setStep((s) => Math.min(3, s + 1))}
          >
            Continue · Step {step + 2} of 4
          </button>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="ss-field">
      <p className="ss-label">{label}</p>
      {children}
    </div>
  );
}

const SS_CSS = `
.ss-root{--ink:#1a2420;--muted:#5a6b62;--line:#d5ddd6;--paper:#f6f4ee;--green:#1c3d32;--accent:#c4a574;margin:0;font:16px/1.55 system-ui,-apple-system,sans-serif;color:var(--ink);background:var(--paper);min-height:100vh}
.ss-wrap{max-width:920px;margin:0 auto;padding:0 20px}
.ss-eyebrow{font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;font-weight:700;color:var(--accent);margin:0 0 .5rem}
.ss-hero{position:relative;min-height:480px;display:flex;align-items:flex-end;color:#f7f5ef;overflow:hidden}
.ss-hero-video,.ss-hero-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ss-hero-video{z-index:0}
.ss-hero-img{z-index:0;opacity:0}
.ss-hero-shade{position:absolute;inset:0;z-index:1;background:linear-gradient(to top,#0d1a14f5 8%,#0d1a14aa 48%,#0d1a1444 100%)}
.ss-hero-copy{position:relative;padding:56px 20px 44px;z-index:2}
.ss-hero h1{font-family:Georgia,"Times New Roman",serif;font-weight:400;font-size:clamp(1.85rem,4.2vw,2.9rem);margin:0 0 .75rem;max-width:18ch;line-height:1.15}
.ss-lede{max-width:36rem;margin:0 0 1rem;opacity:.95;font-size:1.05rem}
.ss-lede-dark{max-width:36rem;margin:0 0 1.25rem;font-size:1.05rem}
.ss-meta{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 1.35rem}
.ss-meta span{font-size:.78rem;letter-spacing:.04em;padding:6px 12px;border-radius:999px;border:1px solid rgba(232,212,168,.45);background:rgba(13,26,20,.35);color:#f0e6d0}
.ss-illust{font-size:.8rem;opacity:.72;margin-top:14px}
.ss-btn{display:inline-flex;align-items:center;justify-content:center;padding:12px 20px;border-radius:8px;border:0;background:#e8d4a8;color:#1a2420;font-weight:650;font:inherit;cursor:pointer;text-decoration:none;transition:transform .15s ease,box-shadow .15s ease}
.ss-btn:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(0,0,0,.12)}
.ss-btn-lg{padding:14px 24px;font-size:1.02rem}
.ss-btn.ghost{background:transparent;border:1px solid var(--line);color:var(--ink);box-shadow:none}
.ss-btn:disabled{opacity:.6;cursor:wait;transform:none}
.ss-value-strip{background:#fff;border-bottom:1px solid var(--line);padding:36px 0}
.ss-value-grid{display:grid;gap:24px}
@media(min-width:720px){.ss-value-grid{grid-template-columns:repeat(3,1fr);gap:28px}}
.ss-value-grid h3{font-family:Georgia,serif;font-weight:400;font-size:1.15rem;margin:0 0 .4rem;color:var(--green)}
.ss-value-grid p{margin:0;font-size:.92rem;color:var(--muted);line-height:1.5}
.ss-value-card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px 20px;margin:0 0 1.25rem;max-width:36rem}
.ss-value-card p{margin:0;color:var(--muted)}
.ss-ref{font-family:ui-monospace,monospace;color:var(--green)}
.ss-video-block{padding:48px 20px 24px}
.ss-video-block h2{font-family:Georgia,serif;font-weight:400;margin:.25rem 0 1rem}
.ss-video{width:100%;border-radius:12px;background:#111;max-height:420px;box-shadow:0 12px 40px rgba(28,61,50,.12);user-select:none;-webkit-user-select:none}.ss-hero-video,.ss-video::-webkit-media-controls-download-button{display:none}.ss-hero-video,.ss-video::-webkit-media-controls-enclosure{overflow:hidden}
.ss-brief{padding:24px 20px 48px}
.ss-brief h2,.ss-brief h3{font-family:Georgia,serif;font-weight:400}
.ss-brief ul{padding-left:1.2rem}
.ss-disclaimer{font-size:.88rem;color:var(--muted);border-left:3px solid var(--accent);padding-left:12px;margin-top:1.5rem}
.ss-survey-sec{padding-bottom:100px}
.ss-survey-intro{color:var(--muted);margin:0 0 1rem;font-size:.95rem}
.ss-progress{height:4px;background:var(--line);border-radius:999px;overflow:hidden;margin:0 0 8px}
.ss-progress-bar{height:100%;background:linear-gradient(90deg,var(--green),var(--accent));border-radius:999px;transition:width .25s ease}
.ss-progress-label{font-size:.82rem;color:var(--muted);margin:0 0 12px;font-weight:600}
.ss-steps{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 20px}
.ss-step{border:1px solid var(--line);background:#fff;padding:8px 14px;border-radius:999px;font-size:.85rem;cursor:pointer;transition:background .15s,border-color .15s}
.ss-step.active{background:var(--green);color:#fff;border-color:var(--green)}
.ss-step.done{border-color:var(--accent);background:#faf6ee}
.ss-form{padding-bottom:32px}
.ss-panel{background:#fff;border:1px solid var(--line);border-radius:14px;padding:28px 24px;box-shadow:0 8px 28px rgba(26,36,32,.04)}
.ss-field{margin-bottom:1.4rem}
.ss-label{font-weight:650;margin:0 0 .55rem}
.ss-opts{display:flex;flex-wrap:wrap;gap:8px}
.ss-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:9px 14px;font-size:.88rem;cursor:pointer;background:#fafaf7;min-height:40px;transition:border-color .15s,background .15s}
.ss-chip.on,.ss-chip:has(input:checked){border-color:var(--green);background:#e8f0eb}
.ss-chip input{accent-color:var(--green)}
.ss-input,.ss-ta{width:100%;font:inherit;padding:12px 14px;border:1px solid var(--line);border-radius:8px;background:#fff;box-sizing:border-box}
.ss-input:focus,.ss-ta:focus{outline:2px solid rgba(28,61,50,.25);border-color:var(--green)}
.ss-nav{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}
.ss-table .ss-tr{margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid var(--line)}
.ss-table .ss-tr>span{display:block;font-weight:600;margin-bottom:6px}
.ss-consent{display:flex;gap:10px;align-items:flex-start;margin:16px 0}
.ss-err{color:#a32e20;font-size:.9rem}
.ss-muted{color:var(--muted);font-size:.9rem}
.ss-thanks{padding:88px 20px 64px;text-align:left}
.ss-thanks h1{font-family:Georgia,serif;font-weight:400;font-size:clamp(1.6rem,3vw,2.2rem);margin:0 0 .75rem}
.ss-footer{border-top:1px solid var(--line);padding:28px 0;font-size:.85rem;color:var(--muted)}
.ss-footer a{color:var(--green)}
.ss-sticky{display:none;position:fixed;bottom:0;left:0;right:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:rgba(246,244,238,.94);backdrop-filter:blur(8px);border-top:1px solid var(--line);z-index:40;justify-content:center}
@media(max-width:720px){
  .ss-hero{min-height:420px}
  .ss-sticky{display:flex}
  .ss-survey-sec{padding-bottom:120px}
}
@media(prefers-reduced-motion:reduce){
  .ss-hero-video{display:none}
  .ss-hero-img{opacity:1}
  .ss-btn{transition:none}
}
`;
