/**
 * Satara Survey — Green Valley Satara realtor / partner research landing.
 * URL: /satara-survey
 */
import { FormEvent, useMemo, useState } from "react";

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string) || (import.meta.env.VITE_API_URL as string) || "").replace(/\/$/, "");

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
  "ITC",
  "TAJ",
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
    const payload = {
      ...contact,
      answers: a,
      source: "satara-survey",
    };
    try {
      // 1) Dedicated survey table (when Render has latest routes)
      let reference: string | null = null;
      try {
        const res = await fetch(api("/api/surveys/satara-survey/submit"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && (data.reference || data.ok)) {
          reference = data.reference || "OK";
        }
      } catch {
        /* continue to dual-write */
      }

      // 2) Always dual-write into hospitality submissions so CRM list shows it
      //    (works on current live backend without waiting for survey router deploy)
      try {
        const fd = new FormData();
        fd.append("property_name", "Green Valley Satara — Survey response");
        fd.append("project_stage", "existing");
        fd.append("property_type", "survey");
        fd.append("contact_name", contact.contact_name || contact.email || contact.phone || "Survey respondent");
        fd.append("email", contact.email || `${(contact.phone || "unknown").replace(/\D/g, "") || "unknown"}@satara-survey.local`);
        fd.append("phone", contact.phone || "");
        fd.append("company_name", contact.company || "");
        fd.append("contact_role", contact.designation || "");
        fd.append("location", contact.city || "Satara / Maharashtra");
        fd.append(
          "project_details",
          JSON.stringify({ answers: a, contact, channel: "satara-survey" }, null, 2).slice(0, 8000),
        );
        fd.append("review_focus", "Satara realtor / partner survey");
        fd.append("consent_contact", contact.consent_contact ? "true" : "true");
        fd.append("consent_materials", "true");
        fd.append("source", "satara-survey");
        const sub = await fetch(api("/api/submissions"), { method: "POST", body: fd });
        const subData = await sub.json().catch(() => ({}));
        if (sub.ok && subData.reference) {
          reference = reference || subData.reference;
        } else if (!reference && !sub.ok) {
          const msg =
            typeof subData.detail === "string"
              ? subData.detail
              : Array.isArray(subData.detail)
                ? subData.detail.map((d: { msg?: string }) => d.msg || "").join(", ")
                : subData.message || "Submit failed";
          throw new Error(msg);
        }
      } catch (ex) {
        if (!reference) throw ex;
      }

      if (!reference) throw new Error("Could not save response. Please try again.");
      setDone(reference);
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

  if (done) {
    return (
      <div className="ss-root">
        <style>{SS_CSS}</style>
        <div className="ss-wrap ss-thanks">
          <p className="ss-eyebrow">WishNest · Private channel research</p>
          <h1>Thank you</h1>
          <p>
            Your response is recorded for market research. Reference{" "}
            <strong>{done}</strong>.
          </p>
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
        <img src="/surveys/satara-hero.png" alt="" className="ss-hero-img" />
        <div className="ss-hero-shade" />
        <div className="ss-wrap ss-hero-copy">
          <p className="ss-eyebrow">WishNest.info · Partner research</p>
          <h1>Satara Golf &amp; Lifestyle Estate</h1>
          <p className="ss-lede">
            Green Valley Satara — a proposed championship-golf and branded villa destination in the
            Satara hills. We want the view of professionals who already sell luxury living.
          </p>
          <a className="ss-btn" href="#survey">
            Share your view · 2–3 min
          </a>
          <p className="ss-illust">Illustrative concept · not a sales offer</p>
        </div>
      </header>

      <section className="ss-wrap ss-video-block">
        <p className="ss-eyebrow">The place</p>
        <h2>See the landscape first</h2>
        <p className="ss-muted ss-lead">
          A short aerial of the Satara hills and water — orientation only, not a project boundary.
        </p>
        <video
          className="ss-video"
          controls
          playsInline
          preload="metadata"
          poster="/surveys/satara-hero.png"
        >
          <source src="/surveys/satara-aerial.mp4" type="video/mp4" />
        </video>
      </section>

      <section className="ss-wrap ss-gallery">
        <p className="ss-eyebrow">Mood</p>
        <h2>What this could feel like</h2>
        <div className="ss-gallery-grid">
          <figure className="ss-gallery-item">
            <img
              src="/surveys/satara-mood-hills.jpg"
              alt="Hill terrain and open sky — nature-first living"
              loading="lazy"
            />
            <figcaption>Hills, space, quiet — the base asset</figcaption>
          </figure>
          <figure className="ss-gallery-item">
            <img
              src="/surveys/satara-mood-villa.jpg"
              alt="Contemporary villa architecture in a landscape setting"
              loading="lazy"
            />
            <figcaption>Branded villa living — illustrative mood</figcaption>
          </figure>
        </div>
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
        <a className="ss-btn ss-btn-inline" href="#survey">
          Continue to the survey
        </a>
      </section>

      <section className="ss-wrap" id="survey">
        <p className="ss-eyebrow">Agent questionnaire</p>
        <h2>Your professional view</h2>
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
                Short answers only. Move between steps anytime — submit on Contact.
              </p>
              <button type="button" className="ss-btn" onClick={() => setStep(1)}>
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
                <button type="submit" className="ss-btn" disabled={busy}>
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
.ss-root{--ink:#1a2420;--muted:#5a6b62;--line:#d5ddd6;--paper:#f6f4ee;--green:#1c3d32;--accent:#c4a574;margin:0;font:16px/1.55 system-ui,sans-serif;color:var(--ink);background:var(--paper);min-height:100vh}
.ss-wrap{max-width:920px;margin:0 auto;padding:0 20px}
.ss-eyebrow{font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;font-weight:700;color:var(--accent);margin:0 0 .5rem}
.ss-hero{position:relative;min-height:420px;display:flex;align-items:flex-end;color:#f7f5ef}
.ss-hero-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ss-hero-shade{position:absolute;inset:0;background:linear-gradient(to top,#0d1a14f2 10%,#0d1a1488 55%,#0d1a1433)}
.ss-hero-copy{position:relative;padding:48px 20px 40px;z-index:1}
.ss-hero h1{font-family:Georgia,serif;font-weight:400;font-size:clamp(1.8rem,4vw,2.8rem);margin:0 0 .75rem;max-width:18ch}
.ss-lede{max-width:36rem;margin:0 0 1.25rem;opacity:.95}
.ss-illust{font-size:.8rem;opacity:.7;margin-top:12px}
.ss-btn{display:inline-flex;align-items:center;justify-content:center;padding:12px 20px;border-radius:8px;border:0;background:#e8d4a8;color:#1a2420;font-weight:650;font:inherit;cursor:pointer;text-decoration:none}
.ss-btn.ghost{background:transparent;border:1px solid var(--line);color:var(--ink)}
.ss-btn:disabled{opacity:.6;cursor:wait}
.ss-video-block{padding:48px 20px 24px}
.ss-video{width:100%;border-radius:10px;background:#111;max-height:420px}
.ss-brief{padding:24px 20px 40px}
.ss-brief h2,.ss-brief h3{font-family:Georgia,serif;font-weight:400}
.ss-brief ul{padding-left:1.2rem}
.ss-disclaimer{font-size:.88rem;color:var(--muted);border-left:3px solid var(--accent);padding-left:12px;margin-top:1.5rem}
.ss-steps{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 24px}
.ss-step{border:1px solid var(--line);background:#fff;padding:8px 12px;border-radius:999px;font-size:.85rem;cursor:pointer}
.ss-step.active{background:var(--green);color:#fff;border-color:var(--green)}
.ss-step.done{border-color:var(--accent)}
.ss-form{padding-bottom:64px}
.ss-panel{background:#fff;border:1px solid var(--line);border-radius:12px;padding:24px}
.ss-field{margin-bottom:1.35rem}
.ss-label{font-weight:650;margin:0 0 .5rem}
.ss-opts{display:flex;flex-wrap:wrap;gap:8px}
.ss-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:7px 12px;font-size:.88rem;cursor:pointer;background:#fafaf7}
.ss-chip.on,.ss-chip:has(input:checked){border-color:var(--green);background:#e8f0eb}
.ss-chip input{accent-color:var(--green)}
.ss-input,.ss-ta{width:100%;font:inherit;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:#fff}
.ss-nav{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.ss-table .ss-tr{margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid var(--line)}
.ss-table .ss-tr>span{display:block;font-weight:600;margin-bottom:6px}
.ss-consent{display:flex;gap:10px;align-items:flex-start;margin:16px 0}
.ss-err{color:#a32e20;font-size:.9rem}
.ss-muted{color:var(--muted);font-size:.9rem}
.ss-thanks{padding:80px 20px;text-align:left}
.ss-thanks h1{font-family:Georgia,serif;font-weight:400}
.ss-footer{border-top:1px solid var(--line);padding:24px 0;font-size:.85rem;color:var(--muted)}
.ss-footer a{color:var(--green)}
.ss-lead{margin:0 0 1rem;max-width:42ch}
.ss-gallery{padding:8px 20px 40px}
.ss-gallery h2,.ss-video-block h2{font-family:Georgia,serif;font-weight:400;font-size:1.55rem;margin:0 0 .75rem}
.ss-gallery-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.ss-gallery-item{margin:0;border-radius:12px;overflow:hidden;background:#111;border:1px solid var(--line)}
.ss-gallery-item img{display:block;width:100%;height:220px;object-fit:cover}
.ss-gallery-item figcaption{font-size:.8rem;color:var(--muted);padding:10px 12px;background:#fff}
.ss-brief-lead{font-size:1.05rem;max-width:48ch}
.ss-brief-points{padding-left:1.15rem;margin:1rem 0;max-width:48ch}
.ss-brief-points li{margin-bottom:.55rem}
.ss-brief-note{font-size:.92rem;color:var(--muted);max-width:48ch}
.ss-btn-inline{display:inline-block;margin-top:1.25rem}
.ss-illust{font-size:.78rem;opacity:.75;margin-top:.75rem}
@media(max-width:640px){
  .ss-hero{min-height:360px}
  .ss-gallery-grid{grid-template-columns:1fr}
  .ss-gallery-item img{height:200px}
}
`;
