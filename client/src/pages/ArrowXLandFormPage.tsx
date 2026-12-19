/**
 * ARROWX — Unlock the true potential of your land
 * URL: /unlock-land
 */
import { FormEvent, useState } from "react";
import { Link } from "wouter";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "").replace(
  /\/$/,
  "",
);
function apiUrl(path: string) {
  return API_BASE ? `${API_BASE}${path}` : path;
}

/** n8n production + test URLs (test works only while "Listen for test event" is on) */
const N8N_URLS = [
  "https://breezy-peony-968547.hostingersite.com/webhook/arrowx-form",
  "https://breezy-peony-968547.hostingersite.com/webhook-test/arrowx-form",
];

async function postN8n(payload: object) {
  const body = JSON.stringify(payload);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    const results = await Promise.allSettled(
      N8N_URLS.map(async (url) => {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body,
          signal: ctrl.signal,
          mode: "cors",
        });
        const text = await res.text().catch(() => "");
        console.log("[n8n]", url.includes("webhook-test") ? "TEST" : "PROD", res.status, text.slice(0, 180));
        return res;
      }),
    );
    // Any non-network response means n8n received the POST (even validation errors)
    return results.some((r) => r.status === "fulfilled" && (r.value as Response).status > 0);
  } catch (e) {
    console.warn("[n8n] failed", e);
    return false;
  } finally {
    clearTimeout(timer);
  }
}


const LAND_UNITS = ["Acres", "Square Yards", "Square Feet", "Square Metres", "Hectares", "Bigha (local)"];

const SPECIAL = [
  "Mountain / Valley views",
  "River / Lake frontage",
  "Forest surroundings",
  "Sea views",
  "Tourist destination",
  "Agricultural / Orchard land",
  "Other",
];

const DEVELOP = [
  "Luxury Private Villa",
  "Holiday Home / Farmhouse",
  "Luxury Villa Community",
  "Boutique Resort",
  "Wellness / Ayurveda Retreat",
  "Hotel / Hospitality Project",
  "Glamping / Eco Resort",
  "Rental Income Property",
  "Open to Development Partnerships",
  "Not sure — I want ARROWX to suggest the best use of my land",
  "Other",
];

const STYLES = [
  "Modern Contemporary",
  "Minimalist Luxury",
  "Tropical / Bali Inspired",
  "European / Mediterranean",
  "Traditional / Local Architecture",
  "Rustic / Nature Inspired",
  "Sustainable / Eco-friendly",
  "Open to the Architect's Recommendations",
];

const OBJECTIVES = [
  "Personal use",
  "Generate recurring rental income",
  "Maximise land value",
  "Build generational wealth",
  "Commercial development",
  "Combination of personal use and investment",
  "Explore the best possible use of my land",
];

const BUDGETS = [
  "Below ₹1 Crore",
  "₹1 Crore – Below ₹3 Crore",
  "₹3 Crore – Below ₹5 Crore",
  "₹5 Crore – Below ₹10 Crore",
  "₹10 Crore – Below ₹25 Crore",
  "₹25 Crore and above",
  "Budget yet to be decided",
  "I own the land and am looking for a development partner without an immediate capital investment",
];

const TIMELINES = [
  "Immediately",
  "Within 3 months",
  "Within 6 months",
  "Within 12 months",
  "Currently exploring possibilities",
];

function checkedValues(form: HTMLFormElement, name: string): string[] {
  return Array.from(form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]:checked`)).map(
    (el) => el.value,
  );
}

export default function ArrowXLandFormPage() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const form = e.currentTarget;
    const fd = new FormData(form);

    const name = String(fd.get("name") || "").trim();
    const phone = String(fd.get("phone") || "").trim();
    const email = String(fd.get("email") || "").trim();
    const ownership = String(fd.get("ownership") || "").trim();
    const area = String(fd.get("area") || "").trim();
    const unit = String(fd.get("unit") || "").trim();
    const location = String(fd.get("location") || "").trim();
    const maps = String(fd.get("maps") || "").trim();
    const terrain = String(fd.get("terrain") || "").trim();
    const contour = String(fd.get("contour") || "").trim();
    const objective = String(fd.get("objective") || "").trim();
    const budget = String(fd.get("budget") || "").trim();
    const timeline = String(fd.get("timeline") || "").trim();
    const vision = String(fd.get("vision") || "").trim();
    const special = checkedValues(form, "special");
    const develop = checkedValues(form, "develop");
    const styles = checkedValues(form, "style");

    const naksha = form.querySelector<HTMLInputElement>('input[name="naksha"]');
    if (!naksha?.files?.length) {
      setErr("Please upload a dimensioned land map / naksha (mandatory).");
      setBusy(false);
      return;
    }

    const details = [
      `Ownership: ${ownership}`,
      `Area: ${area} ${unit}`,
      maps ? `Maps: ${maps}` : "",
      `Terrain: ${terrain}`,
      special.length ? `What makes it special: ${special.join("; ")}` : "",
      `Contour survey: ${contour}`,
      develop.length ? `Want to develop: ${develop.join("; ")}` : "",
      styles.length ? `Style: ${styles.join("; ")}` : "",
      `Objective: ${objective}`,
      `Budget (excl. land): ${budget}`,
      `Timeline: ${timeline}`,
      vision ? `Vision: ${vision}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    // n8n Validate requires: name, phone, service, ownership, location
    const service = develop[0] || objective || "land-strategy-review";
    const webhookPayload = {
      name,
      phone,
      email,
      service,
      ownership,
      location,
      source: "unlock-land",
      form: "arrowx-land",
      area,
      unit,
      maps,
      terrain,
      special,
      special_features: special.join(", "),
      contour,
      develop,
      development: develop.join(", "),
      styles,
      style: styles.join(", "),
      objective,
      budget,
      timeline,
      vision,
      details,
      message: details,
      files: {
        naksha: fileNames(form, "naksha"),
        contour: fileNames(form, "contour_file"),
        site_media: fileNames(form, "site_media"),
        references: fileNames(form, "references"),
      },
      submitted_at: new Date().toISOString(),
      page_url: typeof window !== "undefined" ? window.location.href : "https://wishnest.info/unlock-land",
    };

    // Files + CRM row on WishNest backend
    const body = new FormData();
    body.append("property_name", `ARROWX land — ${location || "Untitled site"}`.slice(0, 255));
    body.append("project_stage", "upcoming");
    body.append("property_type", develop[0] || "land-strategy");
    body.append("contact_name", name);
    body.append("email", email);
    body.append("phone", phone);
    body.append("whatsapp", phone);
    body.append("contact_role", ownership || "Landowner");
    body.append("location", location);
    body.append("website", maps);
    body.append("unit_count", `${area} ${unit}`.trim());
    body.append("project_details", details.slice(0, 12000));
    body.append("review_focus", "ARROWX land design & strategy review");
    body.append("consent_contact", "true");
    body.append("consent_materials", "true");
    body.append("source", "unlock-land");

    const fileInputs = ["naksha", "contour_file", "site_media", "references"] as const;
    for (const key of fileInputs) {
      const input = form.querySelector<HTMLInputElement>(`input[name="${key}"]`);
      if (!input?.files) continue;
      Array.from(input.files).forEach((f) => body.append("files", f));
    }

    try {
      // 1) WishNest CRM first (files + reference) — never wait on n8n
      const res = await fetch(apiUrl("/api/submissions"), { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          typeof data.detail === "string"
            ? data.detail
            : Array.isArray(data.detail)
              ? data.detail.map((d: { msg?: string }) => d.msg || "").join(", ")
              : data.message || "Could not submit. Please try again.";
        throw new Error(msg);
      }

      // 2) n8n: hit production + test URL (test only receives while Listen is on)
      // Max 8s — must not block the success screen
      const webhookOk = await postN8n(webhookPayload);
      if (!webhookOk) {
        console.warn("n8n webhook did not accept (check Publish + Listen / Hostinger)");
      }

      setDone(data.reference || "OK");
      form.reset();

      // Redirect to WhatsApp with form summary
      const waText = [
        "Hi ArrowX, I filled the land form.",
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Location: ${location}`,
        `Area: ${area} ${unit}`,
        `Want to develop: ${develop.join(", ") || "—"}`,
        `Budget: ${budget}`,
        `Timeline: ${timeline}`,
      ].join("\n");
      window.open(`https://wa.me/919406558643?text=${encodeURIComponent(waText)}`, "_blank", "noopener");
    } catch (ex: unknown) {
      setErr(ex instanceof Error ? ex.message : "Could not submit");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="axl">
      <style>{AXL_CSS}</style>
      <header className="axl-bar">
        <div>
          <strong>ARROWX</strong>
          <small>Architects · Land Strategists · Design &amp; Execution</small>
        </div>
        <Link href="/advisory/land">
          <a className="axl-link">ArrowX advisory</a>
        </Link>
      </header>

      <main>
        <section className="axl-hero">
          <p className="axl-kicker">Design · Strategy · Execution</p>
          <h1>Let&apos;s unlock the true potential of your land</h1>
          <p className="axl-lead">
            Tell us a little about your land and your vision. Our team will evaluate its potential and
            explore the right design and development possibilities for you.
          </p>
        </section>

        {done ? (
          <section className="axl-card axl-done">
            <h2>Submission received</h2>
            <p>
              Reference <strong>{done}</strong>. Our team will review your land details and documents
              and contact you shortly.
            </p>
            <button type="button" className="axl-btn" onClick={() => setDone(null)}>
              Submit another property
            </button>
          </section>
        ) : (
          <form className="axl-form" onSubmit={onSubmit}>
            <section className="axl-card">
              <h2>
                <span>01</span> Personal details
              </h2>
              <label>
                Full name *
                <input name="name" required autoComplete="name" placeholder="Enter your full name" />
              </label>
              <label>
                Mobile / WhatsApp number *
                <input name="phone" type="tel" required autoComplete="tel" placeholder="+91" />
              </label>
              <label>
                Email address *
                <input name="email" type="email" required autoComplete="email" placeholder="Enter your email address" />
              </label>
            </section>

            <section className="axl-card">
              <h2>
                <span>02</span> Land details
              </h2>
              <fieldset>
                <legend>Do you own the land? *</legend>
                {[
                  "Yes, sole owner",
                  "Joint / Family ownership",
                  "Authorised representative",
                  "Planning to purchase",
                ].map((o) => (
                  <label key={o} className="axl-radio">
                    <input type="radio" name="ownership" value={o} required /> {o}
                  </label>
                ))}
              </fieldset>
              <div className="axl-row">
                <label>
                  Total land area *
                  <input name="area" required placeholder="Enter land area" />
                </label>
                <label>
                  Unit *
                  <select name="unit" required defaultValue="">
                    <option value="" disabled>
                      Select unit
                    </option>
                    {LAND_UNITS.map((u) => (
                      <option key={u}>{u}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Location of land *
                <input name="location" required placeholder="Village / Town / District / State" />
              </label>
              <label>
                Google Maps location / pin
                <input name="maps" type="url" placeholder="Paste Google Maps link" />
              </label>
              <fieldset>
                <legend>Type of land *</legend>
                {["Flat land", "Gentle slope", "Steep hillside", "Mixed terrain", "Not sure"].map((o) => (
                  <label key={o} className="axl-radio">
                    <input type="radio" name="terrain" value={o} required /> {o}
                  </label>
                ))}
              </fieldset>
              <fieldset>
                <legend>What makes your land special? (select all that apply)</legend>
                {SPECIAL.map((o) => (
                  <label key={o} className="axl-check">
                    <input type="checkbox" name="special" value={o} /> {o}
                  </label>
                ))}
              </fieldset>
            </section>

            <section className="axl-card">
              <h2>
                <span>03</span> Land documents
              </h2>
              <label className="axl-file">
                Dimensioned land map / naksha * (mandatory)
                <input
                  name="naksha"
                  type="file"
                  required
                  accept=".pdf,.jpg,.jpeg,.png,.dwg,application/pdf,image/*"
                />
                <span className="axl-hint">
                  Clear map with plot boundaries, dimensions, side measurements and road access.
                  PDF, JPG, PNG or DWG.
                </span>
              </label>
              <fieldset>
                <legend>Do you have a contour survey? *</legend>
                {["Yes", "No", "Not sure"].map((o) => (
                  <label key={o} className="axl-radio">
                    <input type="radio" name="contour" value={o} required /> {o}
                  </label>
                ))}
              </fieldset>
              <label className="axl-file">
                Upload contour survey (optional)
                <input name="contour_file" type="file" accept=".pdf,.jpg,.jpeg,.png,.dwg,image/*,application/pdf" />
              </label>
              <label className="axl-file">
                Site photographs / videos (optional)
                <input name="site_media" type="file" multiple accept="image/*,video/*" />
                <span className="axl-hint">Views, surroundings, approach road, existing conditions.</span>
              </label>
            </section>

            <section className="axl-card">
              <h2>
                <span>04</span> Your development vision
              </h2>
              <fieldset>
                <legend>What would you like to develop? * (select all that apply)</legend>
                {DEVELOP.map((o) => (
                  <label key={o} className="axl-check">
                    <input type="checkbox" name="develop" value={o} /> {o}
                  </label>
                ))}
              </fieldset>
              <fieldset>
                <legend>Preferred architectural style (optional)</legend>
                {STYLES.map((o) => (
                  <label key={o} className="axl-check">
                    <input type="checkbox" name="style" value={o} /> {o}
                  </label>
                ))}
              </fieldset>
              <fieldset>
                <legend>What is your primary objective? *</legend>
                {OBJECTIVES.map((o) => (
                  <label key={o} className="axl-radio">
                    <input type="radio" name="objective" value={o} required /> {o}
                  </label>
                ))}
              </fieldset>
            </section>

            <section className="axl-card">
              <h2>
                <span>05</span> Investment &amp; timeline
              </h2>
              <fieldset>
                <legend>How much are you willing to invest in development? * (excluding land cost)</legend>
                {BUDGETS.map((o) => (
                  <label key={o} className="axl-radio">
                    <input type="radio" name="budget" value={o} required /> {o}
                  </label>
                ))}
              </fieldset>
              <fieldset>
                <legend>When would you like to start? *</legend>
                {TIMELINES.map((o) => (
                  <label key={o} className="axl-radio">
                    <input type="radio" name="timeline" value={o} required /> {o}
                  </label>
                ))}
              </fieldset>
            </section>

            <section className="axl-card">
              <h2>
                <span>06</span> Tell us about your vision (optional)
              </h2>
              <label>
                In a few words, describe what you would like to create
                <textarea
                  name="vision"
                  rows={5}
                  placeholder="Share your ideas, aspirations, or anything our architects should consider."
                />
              </label>
              <label className="axl-file">
                Upload reference images / inspirations (optional)
                <input name="references" type="file" multiple accept="image/*,.pdf" />
              </label>
            </section>

            <section className="axl-card axl-consent">
              <label className="axl-check">
                <input type="checkbox" name="accurate" required /> I confirm that the information
                provided is accurate and that I am authorised to share the uploaded land documents. *
              </label>
              <label className="axl-check">
                <input type="checkbox" name="privacy" required /> I consent to ARROWX reviewing my
                submitted information and contacting me regarding my project, in accordance with the
                Privacy Policy. *
              </label>
              {err && <p className="axl-err">{err}</p>}
              <button className="axl-btn" type="submit" disabled={busy}>
                {busy ? "Submitting…" : "Submit my land for design & strategy review →"}
              </button>
              <p className="axl-note">
                * Mandatory fields. Your information and documents will be used to evaluate your
                project and explore suitable design and development opportunities.
              </p>
            </section>
          </form>
        )}
      </main>

      <footer className="axl-foot">
        ARROWX · Design. Strategy. Execution. · <Link href="/privacy">Privacy</Link>
      </footer>
    </div>
  );
}

const AXL_CSS = `
.axl{--ink:#1c2e26;--muted:#5c6b63;--line:#d8ddd6;--paper:#f7f5ef;--green:#1e3d32;background:var(--paper);color:var(--ink);font:16px/1.55 system-ui,sans-serif;min-height:100vh}
.axl-bar{max-width:720px;margin:0 auto;padding:18px 20px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line)}
.axl-bar strong{letter-spacing:.12em;font-size:15px}
.axl-bar small{display:block;color:var(--muted);font-size:11px;letter-spacing:.06em;margin-top:2px}
.axl-link{font-size:13px;color:var(--green);text-decoration:none;font-weight:600}
.axl main{max-width:720px;margin:0 auto;padding:12px 20px 48px}
.axl-hero{padding:28px 0 8px}
.axl-kicker{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);margin:0 0 10px}
.axl h1{font-family:Georgia,serif;font-weight:400;font-size:clamp(28px,5vw,40px);line-height:1.15;margin:0 0 12px}
.axl-lead{color:var(--muted);max-width:40rem;margin:0}
.axl-card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:22px 20px;margin:18px 0}
.axl-card h2{font-family:Georgia,serif;font-weight:400;font-size:22px;margin:0 0 16px;display:flex;gap:10px;align-items:baseline}
.axl-card h2 span{font-size:13px;letter-spacing:.1em;color:var(--muted);font-family:system-ui,sans-serif}
.axl label{display:block;font-size:13px;font-weight:600;margin:0 0 14px}
.axl input[type=text],.axl input[type=email],.axl input[type=tel],.axl input[type=url],.axl select,.axl textarea{display:block;width:100%;margin-top:6px;padding:12px;border:1px solid #c5cdc4;border-radius:8px;font:inherit;background:#fff;box-sizing:border-box}
.axl fieldset{border:0;margin:0 0 16px;padding:0}
.axl legend{font-size:13px;font-weight:600;margin-bottom:8px}
.axl-radio,.axl-check{font-weight:400;display:flex;gap:8px;align-items:flex-start;margin:6px 0;font-size:14px}
.axl-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.axl-file input[type=file]{margin-top:8px;font-size:13px;font-weight:400}
.axl-hint{display:block;font-weight:400;color:var(--muted);font-size:12px;margin-top:6px;line-height:1.4}
.axl-btn{width:100%;border:0;background:var(--green);color:#fff;font:600 15px system-ui;padding:16px 18px;border-radius:8px;cursor:pointer;margin-top:8px}
.axl-btn:disabled{opacity:.65;cursor:wait}
.axl-err{color:#a32d2d;font-size:14px;margin:8px 0}
.axl-note{font-size:12px;color:var(--muted);margin:14px 0 0;font-weight:400}
.axl-done h2{font-family:Georgia,serif;font-weight:400}
.axl-foot{max-width:720px;margin:0 auto;padding:20px;border-top:1px solid var(--line);font-size:12px;color:var(--muted)}
.axl-foot a{color:var(--green)}
@media(max-width:560px){.axl-row{grid-template-columns:1fr}}
`;
