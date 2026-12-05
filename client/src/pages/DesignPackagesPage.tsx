/**
 * ArrowX Design Packages
 * Three clear packages: ₹11,000 / ₹51,000 / ₹1,00,000
 * Deliverables aligned with client brief + sample project (Resort-Village Retreat style).
 * Route: /advisory/design-packages
 */
import { useEffect, useMemo } from "react";
import { Link } from "wouter";

const WA_DIGITS = "919406558643";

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

  useEffect(() => {
    document.title = "ArrowX Design Packages | Concept from ₹11,000";
  }, []);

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
              WishNest <span>× ArrowX</span>
            </a>
          </Link>
          <a className="pkg-btn pkg-btn-sm" href={waUrl(baseMsg)} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
        </div>
      </header>

      <section className="pkg-hero">
        <div className="pkg-wrap">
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
              <a
                className="pkg-btn"
                href={waUrl(pkgMsg(p.name, p.price))}
                target="_blank"
                rel="noreferrer"
              >
                Enquire for {p.price}
              </a>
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
          <p>WishNest × ArrowX · Conceptual design packages · Not a construction or sales offer</p>
        </div>
      </footer>
    </div>
  );
}

const PKG_CSS = `
.pkg-root{--ink:#14201c;--muted:#5c6b64;--line:#d7ddd8;--paper:#f5f3ee;--green:#1c3d32;--gold:#c4a574;margin:0;font:16px/1.5 system-ui,-apple-system,sans-serif;color:var(--ink);background:var(--paper);min-height:100vh}
.pkg-wrap{max-width:1080px;margin:0 auto;padding:0 20px}
.pkg-top{background:#fff;border-bottom:1px solid var(--line);position:sticky;top:0;z-index:20}
.pkg-top-inner{display:flex;align-items:center;justify-content:space-between;height:60px}
.pkg-brand{font-family:Georgia,serif;font-size:1.1rem;color:var(--green);text-decoration:none}
.pkg-brand span{color:var(--gold)}
.pkg-hero{background:linear-gradient(135deg,#1c3d32 0%,#0d1a14 100%);color:#f7f5ef;padding:48px 0 40px}
.pkg-eyebrow{letter-spacing:.12em;text-transform:uppercase;font-size:.75rem;color:var(--gold);margin:0 0 .6rem}
.pkg-hero h1{font-family:Georgia,serif;font-weight:400;font-size:clamp(1.6rem,4vw,2.4rem);line-height:1.2;margin:0 0 1rem;max-width:22ch}
.pkg-lede{max-width:38rem;margin:0 0 1.25rem;opacity:.92}
.pkg-hero-actions{display:flex;flex-wrap:wrap;gap:10px}
.pkg-packages{padding:40px 0 20px}
.pkg-grid{display:grid;gap:16px}
@media(min-width:800px){.pkg-grid{grid-template-columns:1fr 1fr 1fr;align-items:stretch}}
.pkg-card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:20px 18px;display:flex;flex-direction:column;position:relative}
.pkg-card-featured{border-color:var(--green);box-shadow:0 8px 28px rgba(28,61,50,.08)}
.pkg-tag{position:absolute;top:-10px;left:16px;background:var(--green);color:#f7f5ef;font-size:.7rem;padding:3px 8px;border-radius:999px;letter-spacing:.04em}
.pkg-card h2{font-family:Georgia,serif;font-weight:400;font-size:1.25rem;margin:8px 0 4px}
.pkg-price{font-size:1.4rem;font-weight:650;color:var(--green);margin:0 0 8px}
.pkg-ideal{font-size:.88rem;color:var(--muted);margin:0 0 12px}
.pkg-card ul{margin:0 0 12px;padding-left:1.1rem;font-size:.88rem;flex:1}
.pkg-card li{margin:6px 0}
.pkg-note{font-size:.75rem;color:var(--muted);margin:0 0 14px;line-height:1.35}
.pkg-sample,.pkg-terms,.pkg-cta{padding:28px 0}
.pkg-sample h2,.pkg-terms h2,.pkg-cta h2{font-family:Georgia,serif;font-weight:400;margin:0 0 .75rem}
.pkg-sample-points{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.pkg-sample-points div{background:#fff;border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-size:.8rem}
.pkg-terms ul{margin:0;padding-left:1.1rem;font-size:.9rem}
.pkg-terms li{margin:8px 0}
.pkg-cta{text-align:center}
.pkg-foot{border-top:1px solid var(--line);padding:18px 0;font-size:.75rem;color:var(--muted);text-align:center}
.pkg-btn{display:inline-flex;align-items:center;justify-content:center;background:var(--green);color:#f7f5ef;text-decoration:none;padding:10px 16px;border-radius:8px;font-size:.9rem;font-weight:600;border:none;cursor:pointer}
.pkg-btn-sm{padding:7px 12px;font-size:.8rem}
.pkg-btn-lg{padding:12px 20px;font-size:1rem}
.pkg-ghost{background:transparent;color:#f7f5ef;border:1px solid rgba(247,245,239,.4)}
@media(max-width:700px){
  .pkg-hero{padding:32px 0 28px}
  .pkg-card{padding:18px 14px}
}
`;
