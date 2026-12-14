/**
 * Second Home Design — architecture for a different kind of home
 * URL: /hill-home
 * Form-first landing for Meta ads. Submissions → /api/submissions
 */
import { FormEvent, useState } from "react";
import { Link } from "wouter";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
function apiUrl(path: string) {
  return API_BASE ? `${API_BASE}${path}` : path;
}

const WA = "919406558643";

const LOCATIONS = [
  "Mussoorie",
  "Dehradun / Mussoorie hills",
  "Nainital / Mukteshwar",
  "Rishikesh / Tehri",
  "Shimla / Mashobra",
  "Kasauli / Solan",
  "Manali / Kullu",
  "Other (Uttarakhand or Himachal)",
];

const LAND_STATUS = [
  "I already own land",
  "I own an existing house / cottage",
  "Looking to buy land",
  "Not sure yet",
];

const PROJECT_TYPES = [
  "New villa / home on plot",
  "Redesign or renovate existing property",
  "Weekend home / second home",
  "Small hospitality (homestay / retreat)",
];

const PLOT_SIZES = [
  "Under 500 sq yd",
  "500–1000 sq yd",
  "1000–2000 sq yd",
  "More than 1 acre",
  "Not sure yet",
];

const BUDGETS = [
  "Under ₹1 Crore",
  "₹1–2 Crore",
  "₹2–4 Crore",
  "₹4 Crore+",
  "Prefer to discuss",
];

const TIMELINES = [
  "Ready to start in 1–3 months",
  "3–6 months",
  "Exploring for later",
];

export default function HillHomePage() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const fd = new FormData(e.currentTarget);
    const payload = {
      property_name: `Second home — ${fd.get("location") || "Uttarakhand / Himachal"}`,
      project_stage: String(fd.get("land_status") || "exploring"),
      property_type: String(fd.get("project_type") || "villa"),
      company_name: "",
      contact_name: String(fd.get("name") || ""),
      contact_role: "Homeowner / Investor",
      email: String(fd.get("email") || ""),
      phone: String(fd.get("phone") || ""),
      whatsapp: String(fd.get("phone") || ""),
      location: String(fd.get("location") || ""),
      website: "",
      social_links: "",
      unit_count: String(fd.get("plot_size") || ""),
      project_details: [
        `Plot / property: ${fd.get("plot_size")}`,
        `Budget: ${fd.get("budget")}`,
        `Timeline: ${fd.get("timeline")}`,
        `Note: ${fd.get("note") || "—"}`,
      ].join(" | "),
      review_focus: "Architecture design / redesign for second home",
      consent_contact: true,
      consent_materials: true,
      source: "meta-ad-hill-home",
    };

    try {
      const res = await fetch(apiUrl("/api/submissions"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("submit failed");
      setDone(true);
      // After successful submit, open WhatsApp with pre-filled message
      const text = [
        "Hi, I filled the form for second home design.",
        `Name: ${fd.get("name")}`,
        `Phone: ${fd.get("phone")}`,
        `Location: ${fd.get("location")}`,
        `Type: ${fd.get("project_type")}`,
        `Budget: ${fd.get("budget")}`,
      ].join("\n");
      window.open(`https://wa.me/${WA}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    } catch {
      const text = [
        "Hi, I want to design / redesign a home in the hills.",
        `Name: ${fd.get("name")}`,
        `Phone: ${fd.get("phone")}`,
        `Location: ${fd.get("location")}`,
        `Type: ${fd.get("project_type")}`,
        `Budget: ${fd.get("budget")}`,
      ].join("\n");
      window.open(`https://wa.me/${WA}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
      setErr("Form could not save. We opened WhatsApp so you can still reach us.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="hh">
      <style>{HH_CSS}</style>
      <header className="hh-bar">
        <div>
          <strong>SECOND HOME DESIGN</strong>
          <small>Architecture for a place that feels different</small>
        </div>
        <a className="hh-wa" href="#form" onClick={(e) => { e.preventDefault(); document.getElementById("form")?.scrollIntoView({ behavior: "smooth" }); }}>
          WhatsApp
        </a>
      </header>

      <main>
        <section className="hh-hero">
          <p className="hh-kicker">Second home · Not a generic house</p>
          <h1>Design a second home worth living in — before you build the wrong thing.</h1>
          <p className="hh-lead">
            For someone with a dream to experience something different. Not a generic house.
            Tell us about your land or property. We will help you decide what to build — and what to avoid.
          </p>
        </section>

        <section className="hh-form-wrap" id="form">
          <h2>Tell us about your plot or property</h2>
          <p className="hh-sub">Takes about 2 minutes. We reply on WhatsApp or phone.</p>

          {done ? (
            <div className="hh-done">
              <h3>Received. We will contact you shortly.</h3>
              <p>If you prefer to message now:</p>
              <a className="hh-btn" href={`https://wa.me/${WA}`} target="_blank" rel="noopener">
                Open WhatsApp
              </a>
            </div>
          ) : (
            <form onSubmit={onSubmit}>
              <label>
                Full name *
                <input name="name" required autoComplete="name" />
              </label>
              <label>
                WhatsApp / mobile *
                <input name="phone" type="tel" required placeholder="+91" autoComplete="tel" />
              </label>
              <label>
                Email *
                <input name="email" type="email" required autoComplete="email" />
              </label>
              <label>
                Where do you want to build? *
                <select name="location" required defaultValue="">
                  <option value="">Select location</option>
                  {LOCATIONS.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                What do you have today? *
                <select name="land_status" required defaultValue="">
                  <option value="">Select</option>
                  {LAND_STATUS.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                What do you want us to do? *
                <select name="project_type" required defaultValue="">
                  <option value="">Select</option>
                  {PROJECT_TYPES.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Plot / property size
                <select name="plot_size" defaultValue="">
                  <option value="">Select (optional)</option>
                  {PLOT_SIZES.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Approximate budget *
                <select name="budget" required defaultValue="">
                  <option value="">Select budget</option>
                  {BUDGETS.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Timeline *
                <select name="timeline" required defaultValue="">
                  <option value="">Select timeline</option>
                  {TIMELINES.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Anything else? (optional)
                <textarea name="note" rows={3} placeholder="Plot number, existing structure, views you want..." />
              </label>
              <label className="hh-check">
                <input type="checkbox" required /> I agree you may contact me about this project.
              </label>
              {err && <p className="hh-err">{err}</p>}
              <button className="hh-btn" type="submit" disabled={busy}>
                {busy ? "Sending…" : "Get a design conversation →"}
              </button>
            </form>
          )}
        </section>

        <section className="hh-why">
          <h2>Who this is for</h2>
          <div className="hh-cards">
            <article>
              <h3>A different kind of home</h3>
              <p>
                For someone with a dream to experience something different — not a generic house.
              </p>
            </article>
            <article>
              <h3>Plot owners</h3>
              <p>You already own land. We help you decide what to build, and what to avoid.</p>
            </article>
            <article>
              <h3>Existing homes</h3>
              <p>You have a cottage or house. We redesign layout, view and experience.</p>
            </article>
          </div>
        </section>
      </main>

      <footer className="hh-foot">
        Second Home Design · Architecture that feels different ·{" "}
        <Link href="/advisory/land">ArrowX</Link>
      </footer>
    </div>
  );
}

const HH_CSS = `
.hh{background:#f6f4ef;color:#24352c;font:16px/1.55 Arial,sans-serif;min-height:100vh}
.hh-bar{max-width:720px;margin:0 auto;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e0ddd4}
.hh-bar strong{letter-spacing:.08em;font-size:14px}
.hh-bar small{display:block;color:#667068;font-size:11px;letter-spacing:.12em;text-transform:uppercase}
.hh-wa{color:#24352c;font-size:13px;font-weight:600;text-decoration:none;border:1px solid #24352c;padding:8px 12px;border-radius:4px}
.hh main{max-width:720px;margin:0 auto;padding:20px}
.hh-kicker{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#6a756c;margin:8px 0}
.hh h1{font-family:Georgia,serif;font-weight:400;font-size:clamp(28px,5vw,42px);line-height:1.15;margin:8px 0 12px}
.hh-lead{color:#4d5a53;margin:0 0 8px}
.hh-form-wrap{background:#fff;border:1px solid #e4e0d6;border-radius:10px;padding:22px 20px;margin:22px 0;box-shadow:0 8px 24px #1e1e1e0a}
.hh-form-wrap h2{font-family:Georgia,serif;font-weight:400;font-size:26px;margin:0 0 6px}
.hh-sub{color:#667068;margin:0 0 16px;font-size:14px}
.hh label{display:block;font-size:13px;margin:12px 0;font-weight:600}
.hh input,.hh select,.hh textarea{display:block;width:100%;margin-top:6px;padding:12px;border:1px solid #cfd5cc;border-radius:6px;font:16px Arial,sans-serif;background:#fff;box-sizing:border-box}
.hh-check{font-weight:400;display:flex;gap:8px;align-items:flex-start}
.hh-check input{width:auto;margin-top:3px}
.hh-btn{display:inline-block;width:100%;margin-top:8px;padding:14px 16px;background:#24352c;color:#fff;border:0;border-radius:6px;font:600 15px Arial;cursor:pointer;text-align:center;text-decoration:none}
.hh-btn:disabled{opacity:.7}
.hh-err{color:#a32d2d;font-size:13px}
.hh-done{text-align:center;padding:12px 0}
.hh-why{margin:28px 0 40px}
.hh-why h2{font-family:Georgia,serif;font-weight:400;font-size:28px}
.hh-cards{display:grid;gap:12px}
.hh-cards article{border-top:2px solid #a2a58d;padding-top:10px}
.hh-cards h3{margin:0 0 6px;font-size:18px;font-family:Georgia,serif;font-weight:400}
.hh-cards p{margin:0;color:#4d5a53;font-size:15px}
.hh-foot{max-width:720px;margin:0 auto;padding:16px 20px 28px;font-size:12px;color:#6a756c;border-top:1px solid #e0ddd4}
.hh-foot a{color:#24352c}
@media(min-width:700px){.hh-cards{grid-template-columns:1fr 1fr 1fr}}
`;

