/**
 * ArrowX Design Packages
 * Three clear packages: ₹11,000 / ₹51,000 / ₹1,00,000
 * Deliverables aligned with client brief + sample project (Resort-Village Retreat style).
 * Route: /advisory/design-packages
 */
import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";

const WA_DIGITS = "919406558643";
const API_BASE = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "").replace(
  /\/$/,
  "",
);
function apiUrl(path: string) {
  return API_BASE ? `${API_BASE}${path}` : path;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve();
      return;
    }
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load Razorpay checkout"));
    document.body.appendChild(s);
  });
}

const ALLOWED_UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content"] as const;

function useAttribution() {
  return useMemo(() => {
    if (typeof window === "undefined") return {} as Record<string, string>;
    const params = new URLSearchParams(window.location.search);
    const out: Record<string, string> = {};
    for (const k of ALLOWED_UTM) {
      const v = (params.get(k) || "").replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 80);
      if (v) out[k] = v;
    }
    return out;
  }, []);
}

function waUrl(text: string) {
  return `https://wa.me/${WA_DIGITS}?text=${encodeURIComponent(text)}`;
}

const packages = [
  {
    id: "p1",
    name: "Concept & Vision",
    price: "₹11,000",
    tag: "Start here",
    ideal: "Ideal for owners exploring what their land can become.",
    items: [
      "Personalised architectural design concept for your site",
      "Exterior concept visualisation (1 key view)",
      "Interior & exterior design presentation (PDF)",
      "Basic area programming based on your land size & requirements",
      "High-level site logic and opportunity notes",
    ],
    note: "One-time paid entry. Fee can be adjusted against a higher package if you upgrade within 15 days.",
  },
  {
    id: "p2",
    name: "Advanced Concept Design",
    price: "₹51,000",
    tag: "Most chosen for planning",
    ideal: "For landowners ready to turn vision into a clear plan.",
    items: [
      "Everything in Package 1, refined",
      "Conceptual layouts (key levels / key spaces)",
      "Elevations & massing studies",
      "3–4 presentation renders (exterior, interior, and one special space such as club / dining / suite)",
      "Basic circulation and zoning diagram",
      "Area summary aligned to your brief",
    ],
    note: "Clear enough to discuss with partners, investors or family before full drawings.",
  },
  {
    id: "p3",
    name: "Premium Design Development",
    price: "₹1,00,000",
    tag: "Ready for next decisions",
    ideal: "For clients preparing to move toward detailed design and execution.",
    items: [
      "Everything in Package 2, developed further",
      "More developed plans and sections (conceptual)",
      "Additional renders covering public and private zones",
      "Material & character direction (stone, timber, roof, landscape pockets)",
      "Detailed area statement and key compliance notes (indicative)",
      "Design narrative suitable for early contractor / consultant discussions",
    ],
    note: "Does not include construction / working drawings, structural, MEP or statutory approvals — those are quoted separately.",
  },
];

export default function DesignPackagesPage() {
  const attribution = useAttribution();
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payErr, setPayErr] = useState("");
  const [payOk, setPayOk] = useState("");

  useEffect(() => {
    document.title = "ArrowX Design Packages | Concept from ₹11,000";
  }, []);

  const startPayment = async (pkg: (typeof packages)[number]) => {
    setPayErr("");
    setPayOk("");
    setPayingId(pkg.id);
    try {
      await loadRazorpayScript();
      const res = await fetch(apiUrl("/api/payments/razorpay/order"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          package_id: pkg.id,
          ...attribution,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          typeof data.detail === "string"
            ? data.detail
            : "Could not start payment. Please try again.";
        throw new Error(msg);
      }
      if (!window.Razorpay) throw new Error("Razorpay checkout not available");

      const rzp = new window.Razorpay({
        key: data.key_id,
        amount: data.amount,
        currency: data.currency || "INR",
        name: "ArrowX",
        description: `${data.package_name} (${pkg.price})`,
        order_id: data.order_id,
        theme: { color: "#1e3d32" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await fetch(apiUrl("/api/payments/razorpay/verify"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
          } catch {
            /* verification best-effort; payment already captured by Razorpay */
          }
          setPayOk(
            `Payment received for ${pkg.name}. Reference ${response.razorpay_payment_id}. We will contact you on WhatsApp / email shortly.`,
          );
          setPayingId(null);
        },
        modal: {
          ondismiss: () => setPayingId(null),
        },
      });
      rzp.open();
    } catch (e: unknown) {
      setPayErr(e instanceof Error ? e.message : "Payment could not start");
      setPayingId(null);
    }
  };

  const baseMsg = [
    "Hi ArrowX, I would like to know more about the design packages.",
    attribution.utm_source ? `Source: ${attribution.utm_source}` : "",
    attribution.utm_campaign ? `Campaign: ${attribution.utm_campaign}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const pkgMsg = (name: string, price: string) =>
    [
      `Hi ArrowX, I am interested in the ${name} package (${price}).`,
      "Please share the next steps and payment details.",
      attribution.utm_source ? `Source: ${attribution.utm_source}` : "",
    ]
      .filter(Boolean)
      .join("\n");

  return (
    <div className="pkg-root">
      <style>{PKG_CSS}</style>

      <header className="pkg-top">
        <div className="pkg-wrap pkg-top-inner">
          <Link href="/">
            <a className="pkg-brand">
              ArrowX
            </a>
          </Link>
          <a className="pkg-btn pkg-btn-sm" href={waUrl(baseMsg)} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
        </div>
      </header>

      <section className="pkg-hero">
        <img
          className="pkg-hero-bg"
          src="/figmaAssets/image--infinity-pool-overlooking-misty-mountain-valleys-at-a-lux.png"
          alt="Luxury infinity pool overlooking misty mountain valleys"
        />
        <div className="pkg-hero-shade" />
        <div className="pkg-wrap pkg-hero-copy">
          <p className="pkg-eyebrow">ArrowX Design Packages</p>
          <h1>See what your land or property can become — starting at ₹11,000.</h1>
          <p className="pkg-lede">
            Clear, paid design packages for hotels, resorts, villas and second homes.
            No obligation to proceed further. Deliverables are conceptual presentations
            (PDF + visuals), not construction drawings.
          </p>
          <div className="pkg-hero-actions">
            <a className="pkg-btn pkg-btn-lg" href="#packages">
              View packages
            </a>
            <a className="pkg-btn pkg-ghost" href={waUrl(baseMsg)} target="_blank" rel="noreferrer">
              Ask on WhatsApp
            </a>
          </div>
        </div>
      </section>

      <section className="pkg-wrap pkg-packages" id="packages">
        {payErr && <p className="pkg-pay-err" role="alert">{payErr}</p>}
        {payOk && <p className="pkg-pay-ok" role="status">{payOk}</p>}
        <div className="pkg-grid">
          {packages.map((p) => (
            <article key={p.id} className={`pkg-card ${p.id === "p2" ? "pkg-card-featured" : ""}`}>
              {p.tag && <span className="pkg-tag">{p.tag}</span>}
              <h2>{p.name}</h2>
              <p className="pkg-price">{p.price}</p>
              <p className="pkg-ideal">{p.ideal}</p>
              <ul>
                {p.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="pkg-note">{p.note}</p>
              <button
                type="button"
                className="pkg-btn"
                disabled={payingId === p.id}
                onClick={() => startPayment(p)}
              >
                {payingId === p.id ? "Opening payment…" : `Pay ${p.price}`}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="pkg-wrap pkg-sample">
        <h2>What a package looks like</h2>
        <p>
          Packages deliver a professional PDF presentation — site understanding, concept visuals,
          area logic and design direction — in the style of ArrowX hospitality and villa studies.
          The attached sample project (Resort-Village Retreat) shows the level of clarity and
          presentation quality. Your package is scaled to the selected tier and your brief.
        </p>
        <div className="pkg-sample-points">
          <div>Site & area logic</div>
          <div>Concept renders</div>
          <div>Zoning & circulation</div>
          <div>Character direction</div>
        </div>
      </section>

      <section className="pkg-wrap pkg-terms">
        <h2>Clear terms</h2>
        <ul>
          <li>All packages are conceptual design presentations. Working drawings, structural design, MEP, statutory approvals and site visits are quoted separately if required.</li>
          <li>Package 1 fee is adjustable against Package 2 or 3 if you upgrade within 15 days.</li>
          <li>Turnaround is confirmed after we receive your site details and brief (typically 3–5 days for Package 1, longer for higher packages).</li>
          <li>One minor revision round is included in Package 1; higher packages include more.</li>
          <li>Payment is upfront for Package 1 and 2; Package 3 is 50% to start.</li>
        </ul>
      </section>

      <section className="pkg-wrap pkg-cta">
        <h2>Ready to start?</h2>
        <p>Share your land size, location and what you are planning. We reply on WhatsApp with the exact next step and payment link.</p>
        <a className="pkg-btn pkg-btn-lg" href={waUrl(baseMsg)} target="_blank" rel="noreferrer">
          Message ArrowX on WhatsApp
        </a>
      </section>

      <footer className="pkg-foot">
        <div className="pkg-wrap">
          <p>ArrowX · Conceptual design packages · Not a construction or sales offer</p>
        </div>
      </footer>
    </div>
  );
}

const PKG_CSS = `
.pkg-root{--ink:#0f1f1a;--muted:#5a6b63;--line:#e4e0d8;--paper:#faf8f4;--green:#1a4a3a;--green-soft:#e8f0ec;--gold:#c9a96e;--gold-soft:#f8f3ea;margin:0;font:15.5px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;color:var(--ink);background:var(--paper);min-height:100vh}
.pkg-wrap{max-width:1120px;margin:0 auto;padding:0 20px}
.pkg-top{background:rgba(255,255,255,.92);backdrop-filter:blur(12px);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:30}
.pkg-top-inner{display:flex;align-items:center;justify-content:space-between;height:64px}
.pkg-brand{font-family:Georgia,serif;font-size:1.25rem;font-weight:500;color:var(--green);text-decoration:none;letter-spacing:-.01em}
.pkg-hero{position:relative;min-height:520px;display:flex;align-items:flex-end;color:#f7f5ef;padding:0;overflow:hidden;background:#0e241c}
.pkg-hero-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 40%}
.pkg-hero-shade{position:absolute;inset:0;background:linear-gradient(to top,#0a1a14f0 0%,#0a1a14c0 35%,#0a1a1480 60%,#0a1a1430 100%)}
.pkg-hero-copy{position:relative;z-index:1;padding:80px 0 52px;max-width:640px}
.pkg-hero-copy h1{max-width:16ch}
.pkg-eyebrow{letter-spacing:.18em;text-transform:uppercase;font-size:.72rem;font-weight:600;color:var(--gold);margin:0 0 .7rem}
.pkg-hero h1{font-family:Georgia,serif;font-weight:400;font-size:clamp(1.9rem,5vw,2.8rem);line-height:1.12;margin:0 0 1rem;max-width:18ch;letter-spacing:-.015em}
.pkg-lede{max-width:36rem;margin:0 0 1.4rem;opacity:.9;font-size:1.02rem;line-height:1.5}
.pkg-hero-actions{display:flex;flex-wrap:wrap;gap:12px}
.pkg-packages{padding:48px 0 24px}
.pkg-grid{display:grid;gap:18px}
@media(min-width:840px){.pkg-grid{grid-template-columns:1fr 1fr 1fr;align-items:stretch;gap:20px}}
.pkg-card{background:#fff;border:1px solid var(--line);border-radius:18px;padding:24px 20px 20px;display:flex;flex-direction:column;position:relative;box-shadow:0 2px 8px rgba(15,31,26,.04);transition:transform .2s,box-shadow .2s}
.pkg-card:hover{transform:translateY(-3px);box-shadow:0 12px 32px rgba(15,31,26,.08)}
.pkg-card-featured{border-color:var(--green);background:linear-gradient(180deg,#fff 0%,var(--green-soft) 100%);box-shadow:0 8px 28px rgba(26,74,58,.1)}
.pkg-tag{position:absolute;top:-11px;left:18px;background:var(--green);color:#f7f5ef;font-size:.68rem;font-weight:650;padding:4px 10px;border-radius:999px;letter-spacing:.03em}
.pkg-card h2{font-family:Georgia,serif;font-weight:400;font-size:1.35rem;margin:6px 0 6px;color:var(--green)}
.pkg-price{font-size:1.65rem;font-weight:700;color:var(--green);margin:0 0 10px;letter-spacing:-.02em}
.pkg-ideal{font-size:.88rem;color:var(--muted);margin:0 0 14px;line-height:1.4}
.pkg-card ul{margin:0 0 14px;padding-left:1.15rem;font-size:.88rem;flex:1}
.pkg-card li{margin:7px 0;line-height:1.4}
.pkg-note{font-size:.75rem;color:var(--muted);margin:0 0 16px;line-height:1.35;background:var(--gold-soft);padding:8px 10px;border-radius:8px}
.pkg-sample,.pkg-terms,.pkg-cta{padding:36px 0}
.pkg-sample h2,.pkg-terms h2,.pkg-cta h2{font-family:Georgia,serif;font-weight:400;font-size:1.5rem;margin:0 0 .8rem;color:var(--green)}
.pkg-sample-points{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.pkg-sample-points div{background:#fff;border:1px solid var(--line);border-radius:999px;padding:8px 14px;font-size:.82rem;font-weight:500;color:var(--green)}
.pkg-terms ul{margin:0;padding-left:1.15rem;font-size:.9rem}
.pkg-terms li{margin:9px 0;line-height:1.45}
.pkg-cta{text-align:center;background:linear-gradient(180deg,transparent,var(--green-soft));border-radius:20px;padding:40px 20px;margin:8px 0 32px}
.pkg-cta p{max-width:28rem;margin:0 auto 1.2rem;color:var(--muted)}
.pkg-foot{border-top:1px solid var(--line);padding:20px 0;font-size:.75rem;color:var(--muted);text-align:center}
.pkg-btn{display:inline-flex;align-items:center;justify-content:center;background:var(--green);color:#f7f5ef;text-decoration:none;padding:11px 18px;border-radius:10px;font-size:.9rem;font-weight:650;border:none;cursor:pointer;transition:background .15s}
.pkg-btn:hover{background:#14382c}
.pkg-btn-sm{padding:8px 14px;font-size:.8rem}
.pkg-btn-lg{padding:13px 22px;font-size:1rem}
.pkg-ghost{background:transparent;color:#f7f5ef;border:1.5px solid rgba(247,245,239,.45)}
.pkg-ghost:hover{background:rgba(255,255,255,.08)}
@media(max-width:720px){
  .pkg-hero{min-height:460px}
  .pkg-hero-copy{padding:60px 0 40px}
  .pkg-hero-copy h1{font-size:1.75rem}
  .pkg-card{padding:20px 16px}
  .pkg-cta{padding:28px 16px}
  .pkg-wrap{padding:0 16px}
}
`;
