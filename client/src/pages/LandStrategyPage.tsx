/**
 * Land & Hospitality — Strategy before development
 * Route: /advisory/land-strategy
 */
import { FormEvent, useState } from "react";
import { Link } from "wouter";

const WA_DIGITS = "919199440961";

function waUrl(text: string) {
  return `https://wa.me/${WA_DIGITS}?text=${encodeURIComponent(text)}`;
}

const TOPICS = [
  { n: "01 / Opportunity", title: "What to build.", body: "Find the right concept for the land, location and market." },
  { n: "02 / Clarity", title: "What not to build.", body: "Avoid unsuitable concepts and unnecessary investment." },
  { n: "03 / Rationale", title: "Why it works.", body: "Understand demand, feasibility and commercial potential." },
  { n: "04 / Execution", title: "How to build.", body: "Plan development, positioning and operations." },
];

export default function LandStrategyPage() {
  const [modal, setModal] = useState<null | "booking" | "lead" | "privacy">(null);
  const [sent, setSent] = useState("");

  const submitBooking = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    const phone = String(fd.get("phone") || "").trim();
    const email = String(fd.get("email") || "").trim();
    const location = String(fd.get("location") || "").trim();
    const area = String(fd.get("area") || "").trim();
    const stage = String(fd.get("stage") || "").trim();
    const message = String(fd.get("message") || "").trim();
    const text = [
      "Hi ArrowX, I would like a strategy call about my land.",
      name && `Name: ${name}`,
      phone && `Phone: ${phone}`,
      email && `Email: ${email}`,
      location && `Location: ${location}`,
      area && `Area: ${area}`,
      stage && `Stage: ${stage}`,
      message && `Note: ${message}`,
    ]
      .filter(Boolean)
      .join("\n");
    window.open(waUrl(text), "_blank", "noopener");
    setSent("Opening WhatsApp to continue your strategy call request.");
    setModal(null);
  };

  const submitLead = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    const phone = String(fd.get("phone") || "").trim();
    const email = String(fd.get("email") || "").trim();
    const profile = String(fd.get("profile") || "").trim();
    const text = [
      "Hi ArrowX, please share the full land & hospitality strategy presentation.",
      name && `Name: ${name}`,
      phone && `Phone: ${phone}`,
      email && `Email: ${email}`,
      profile && `Profile: ${profile}`,
    ]
      .filter(Boolean)
      .join("\n");
    window.open(waUrl(text), "_blank", "noopener");
    setSent("Opening WhatsApp so we can share the full presentation.");
    setModal(null);
  };

  return (
    <div className="ls-root">
      <style>{LS_CSS}</style>

      <nav className="ls-nav">
        <div>
          <strong>LAND & HOSPITALITY</strong>
          <br />
          <small>Strategy · Advisory · Development</small>
        </div>
        <button type="button" className="ls-btn ls-btn-sec" onClick={() => setModal("booking")}>
          Book a call ↗
        </button>
      </nav>

      <main>
        <section className="ls-hero">
          <small>For landowners, investors & developers</small>
          <h1>
            Before you build,
            <br />
            <i>know what is worth building.</i>
          </h1>
          <p>Discover what to develop, what to avoid, and how to unlock the long-term value of your land.</p>
        </section>

        <section className="ls-film">
          <small>A message from our founder</small>
          <div className="ls-caption">What should you do with your land?</div>
          <p className="ls-film-note">Start with a short conversation. No registration required.</p>
        </section>

        {sent && <p className="ls-status">{sent}</p>}

        <section className="ls-choices">
          <article className="ls-choice">
            <small>Ready to discuss?</small>
            <h3>Let's talk about your land.</h3>
            <p>Explore your project, its potential and how we can work together.</p>
            <button type="button" onClick={() => setModal("booking")}>
              Book a Strategy Call ↗
            </button>
          </article>
          <article className="ls-choice">
            <small>Want to understand more?</small>
            <h3>Discover our complete approach.</h3>
            <p>Learn how we evaluate land, hospitality concepts and commercial feasibility.</p>
            <button type="button" className="ls-btn-sec" onClick={() => setModal("lead")}>
              Request the presentation
            </button>
            <small style={{ marginTop: 10, letterSpacing: 0 }}>Share your details and we will follow up on WhatsApp.</small>
          </article>
        </section>

        <small>Strategy before development</small>
        <h2>The right questions before the first investment.</h2>
        <section className="ls-topics">
          {TOPICS.map((t) => (
            <article key={t.n}>
              <small>{t.n}</small>
              <h3>{t.title}</h3>
              <p>{t.body}</p>
            </article>
          ))}
        </section>
      </main>

      <section className="ls-method">
        <div>
          <small>How we work</small>
          <h2>From land to a meaningful asset.</h2>
          <p>Land assessment → Opportunity analysis → Concept strategy → Feasibility → Execution roadmap → Collaboration</p>
        </div>
      </section>

      <main className="ls-final">
        <h2>Every piece of land is different.</h2>
        <p>Let's discover what's possible with yours.</p>
        <button type="button" onClick={() => setModal("booking")}>
          Book a Strategy Call ↗
        </button>{" "}
        <button type="button" className="ls-btn-sec" onClick={() => setModal("lead")}>
          Request presentation
        </button>
        <p className="ls-back">
          <Link href="/advisory/land">← Back to ArrowX</Link>
        </p>
      </main>

      <footer className="ls-foot">
        Land & Hospitality · Strategy before development{" "}
        <button type="button" className="ls-btn-sec" onClick={() => setModal("privacy")}>
          Privacy notice
        </button>
      </footer>

      {modal && (
        <div className="ls-modal" onClick={() => setModal(null)}>
          <dialog open onClick={(e) => e.stopPropagation()}>
            <button type="button" className="ls-close" onClick={() => setModal(null)} aria-label="Close">
              ×
            </button>
            {modal === "booking" && (
              <>
                <small>Personal consultation</small>
                <h2>Let's explore your land's potential.</h2>
                <form onSubmit={submitBooking}>
                  <label>Full name *<input name="name" required autoComplete="name" /></label>
                  <label>Mobile / WhatsApp *<input name="phone" type="tel" required autoComplete="tel" /></label>
                  <label>Email *<input name="email" type="email" required autoComplete="email" /></label>
                  <label>Land location<input name="location" /></label>
                  <label>Approximate land area<input name="area" placeholder="Acres / sq. ft." /></label>
                  <label>
                    Project stage
                    <select name="stage">
                      <option>Exploring possibilities</option>
                      <option>Own land</option>
                      <option>Considering acquisition</option>
                      <option>Planning development</option>
                      <option>Existing hospitality project</option>
                    </select>
                  </label>
                  <label>What would you like to discuss?<textarea name="message" /></label>
                  <label>
                    <input type="checkbox" name="privacyAccepted" required /> I accept the privacy notice for processing my enquiry.
                  </label>
                  <button className="ls-submit" type="submit">Continue on WhatsApp ↗</button>
                </form>
              </>
            )}
            {modal === "lead" && (
              <>
                <small>Complete strategy presentation</small>
                <h2>Request the full approach.</h2>
                <p>Share a few details and we will follow up on WhatsApp.</p>
                <form onSubmit={submitLead}>
                  <label>Full name *<input name="name" required autoComplete="name" /></label>
                  <label>Mobile / WhatsApp *<input name="phone" type="tel" required autoComplete="tel" /></label>
                  <label>Email *<input name="email" type="email" required autoComplete="email" /></label>
                  <label>
                    Your profile *
                    <select name="profile" required defaultValue="">
                      <option value="">Select profile</option>
                      <option>Landowner</option>
                      <option>Investor</option>
                      <option>Developer</option>
                      <option>Hospitality operator</option>
                      <option>Exploring an opportunity</option>
                      <option>Other</option>
                    </select>
                  </label>
                  <label>
                    <input type="checkbox" name="privacyAccepted" required /> I accept the privacy notice for processing my request.
                  </label>
                  <button className="ls-submit" type="submit">Continue on WhatsApp ▶</button>
                </form>
              </>
            )}
            {modal === "privacy" && (
              <>
                <h2>Privacy notice</h2>
                <p>
                  Contact details are used only to respond to your strategy-call or presentation request and for any follow-up you agree to.
                  We do not sell your information. You can ask us to stop contacting you at any time.
                </p>
              </>
            )}
          </dialog>
        </div>
      )}
    </div>
  );
}

const LS_CSS = `
.ls-root{--ink:#263e32;--paper:#f7f5ef;--line:#d8dcd2;margin:0;background:var(--paper);color:var(--ink);font:16px/1.6 Arial,sans-serif;min-height:100vh}
.ls-root main,.ls-nav,.ls-foot{max-width:1100px;margin:auto;padding:24px}
.ls-nav{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line)}
.ls-root h1,.ls-root h2,.ls-root h3{font-family:Georgia,serif;font-weight:400;line-height:1.15}
.ls-root h1{font-size:clamp(38px,6vw,72px);margin:18px 0}
.ls-root h2{font-size:34px}
.ls-root h3{font-size:25px;margin:12px 0}
.ls-root p{color:#626d64}
.ls-root small{font-size:11px;letter-spacing:2px;text-transform:uppercase}
.ls-root button{font:600 14px Arial;cursor:pointer;padding:15px 22px;border:1px solid var(--ink);background:var(--ink);color:white;border-radius:4px}
.ls-btn-sec{background:transparent;color:var(--ink)}
.ls-hero{text-align:center;padding:36px 0 24px}
.ls-hero p{max-width:650px;margin:auto}
.ls-film{aspect-ratio:16/9;background:linear-gradient(0deg,#172c22dd,transparent),#627b69;position:relative;border-radius:6px;overflow:hidden;color:white;display:flex;align-items:flex-end;padding:24px}
.ls-caption{font:clamp(20px,3vw,36px) Georgia}
.ls-film small{position:absolute;top:5%;left:4%}
.ls-film-note{position:absolute;bottom:18%;left:4%;right:4%;font-size:14px;opacity:.85}
.ls-choices,.ls-topics{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin:24px 0 48px}
.ls-choice{border:1px solid var(--line);padding:25px;display:flex;flex-direction:column}
.ls-choice p{flex:1}
.ls-choice button{width:100%}
.ls-topics{grid-template-columns:repeat(4,1fr)}
.ls-topics article{border-top:1px solid #a2a58d;padding-top:15px}
.ls-method{background:var(--ink);color:white;padding:40px 24px}
.ls-method div{max-width:1052px;margin:auto}
.ls-method p{color:#d2ded2}
.ls-final{text-align:center;padding:48px 0}
.ls-foot{border-top:1px solid var(--line);font-size:12px}
.ls-status{text-align:center;background:#e5e9df;padding:12px;border-radius:4px}
.ls-back{margin-top:18px;font-size:14px}
.ls-back a{color:var(--ink)}
.ls-modal{position:fixed;inset:0;background:#12251dcc;display:flex;align-items:center;justify-content:center;z-index:80;padding:16px}
.ls-modal dialog{border:1px solid var(--line);border-radius:8px;background:var(--paper);color:var(--ink);width:min(520px,94vw);max-height:90vh;padding:28px;overflow:auto;position:relative}
.ls-close{float:right;background:transparent;color:var(--ink);border:0;font-size:24px;padding:0 8px}
.ls-modal label{display:block;font-size:13px;margin:12px 0}
.ls-modal input:not([type=checkbox]),.ls-modal select,.ls-modal textarea{display:block;width:100%;padding:12px;margin-top:5px;border:1px solid #bac5b9;border-radius:3px;font:inherit;background:white;box-sizing:border-box}
.ls-submit{width:100%}
@media(max-width:650px){.ls-root main,.ls-nav{padding:16px}.ls-choices{grid-template-columns:1fr}.ls-topics{grid-template-columns:1fr 1fr}.ls-hero{padding-top:20px}.ls-choice{padding:18px}}
`;
file_path=""/workspace/artifacts/wishnest/client/src/pages/LandStrategyPage.tsx"