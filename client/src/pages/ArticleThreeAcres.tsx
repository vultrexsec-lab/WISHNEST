import { Link } from "wouter";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export default function ArticleThreeAcres() {
  return (
    <div className="min-h-screen bg-[#F4F1E9] text-[#222520]">
      <SiteNav />
      <article className="max-w-3xl mx-auto px-6 py-16 font-serif text-lg leading-relaxed">
        <p className="font-sans text-xs tracking-[0.25em] uppercase text-[#56634c] mb-4">
          Architecture / Land & Development Strategy
        </p>
        <h1 className="font-serif text-4xl md:text-6xl leading-tight font-normal mb-6">
          What Can You Develop on Three Acres?
        </h1>
        <p className="text-xl text-[#65675d] mb-6">
          Three acres in the mountains can become much more than a collection of buildings. With the right development strategy, it can become a destination.
        </p>
        <p className="text-sm italic text-[#65675d] mb-10">By WishNest Editorial</p>

        <figure className="my-8">
          <img src="/project-satara.jpg" alt="A three-acre Himalayan development concept" className="w-full aspect-video object-cover rounded-sm" />
          <figcaption className="text-sm italic text-[#65675d] mt-2">The value of land is determined not only by its area, but by the intelligence with which it is developed.</figcaption>
        </figure>

        <p>One of the most frequently asked questions by landowners in Uttarakhand and other Himalayan destinations is: What can I develop on my land?</p>
        <p>Three acres may offer opportunities ranging from exclusive private residences and luxury villa communities to boutique resorts, wellness destinations and integrated hospitality developments. Identifying the right path requires understanding terrain, market, regulations, infrastructure and long-term commercial objectives.</p>

        <h2 className="text-2xl md:text-3xl font-normal mt-12 mb-4">Understanding the Scale of Three Acres</h2>
        <div className="my-6 overflow-x-auto">
          <table className="w-full text-base border-collapse">
            <tbody>
              <tr className="border-b"><td className="py-3">Land area</td><td className="py-3">3 acres</td></tr>
              <tr className="border-b"><td className="py-3">Area in square feet</td><td className="py-3">130,680 sq. ft.</td></tr>
              <tr className="border-b"><td className="py-3">Area in square metres</td><td className="py-3">Approximately 12,141 sq. m.</td></tr>
              <tr className="border-b"><td className="py-3">Area in square yards</td><td className="py-3">14,520 sq. yd.</td></tr>
            </tbody>
          </table>
        </div>
        <p>Steep gradients, natural water channels, existing trees, setbacks, geological conditions and access may restrict or influence development. Total area is not the same as buildable area.</p>

        <blockquote className="my-10 border-l-4 border-[#56634c] bg-[#e8e7de] p-6 text-2xl leading-snug">
          The right question is not how much can be constructed, but what should be constructed to create the greatest long-term value.
        </blockquote>

        <h2 className="text-2xl md:text-3xl font-normal mt-12 mb-4">Development Options</h2>

        <h3 className="text-xl font-normal mt-8 mb-2">01 — Exclusive Villa Community</h3>
        <p>Low-density private villas with shared amenities. Illustrative: 12 villas (~2,000 sq. ft. each) + clubhouse. Focus on views, privacy and desirability of each residence rather than maximising count.</p>

        <h3 className="text-xl font-normal mt-8 mb-2">02 — Boutique Destination Resort</h3>
        <p>Around 30 keys with restaurant, infinity pool, nature trails and wellness. Primarily operational revenue. Success depends on tariffs, occupancy, experience and accessibility.</p>

        <h3 className="text-xl font-normal mt-8 mb-2">03 — Wellness Retreat</h3>
        <p>Fewer suites (illustrative 16) with greater emphasis on open space, therapy facilities, gardens and restorative programmes. Revenue can extend beyond room tariffs.</p>

        <h3 className="text-xl font-normal mt-8 mb-2">04 — Hybrid Hospitality Community</h3>
        <p>Private villas + boutique rooms + shared facilities. Combines one-time sales with recurring hospitality income. Requires careful ownership, operating and regulatory structuring.</p>

        <div className="my-8 overflow-x-auto">
          <table className="w-full text-base border-collapse">
            <thead><tr className="border-b bg-[#e2e2d8]"><th className="py-3 text-left">Model</th><th className="py-3 text-left">Illustrative capacity</th><th className="py-3 text-left">Primary revenue</th></tr></thead>
            <tbody>
              <tr className="border-b"><td className="py-3">Luxury Villa Community</td><td className="py-3">12 villas</td><td className="py-3">Property sales + management</td></tr>
              <tr className="border-b"><td className="py-3">Boutique Resort</td><td className="py-3">30 keys</td><td className="py-3">Hospitality operations</td></tr>
              <tr className="border-b"><td className="py-3">Wellness Retreat</td><td className="py-3">16 suites</td><td className="py-3">Wellness packages</td></tr>
              <tr className="border-b"><td className="py-3">Hybrid Hospitality</td><td className="py-3">10 villas + 12 keys</td><td className="py-3">Sales + recurring operations</td></tr>
            </tbody>
          </table>
          <p className="text-sm text-[#65675d] mt-2">Conceptual illustrations only — not approved capacities or statutory rights.</p>
        </div>

        <h2 className="text-2xl md:text-3xl font-normal mt-12 mb-4">Why More Construction Does Not Always Mean More Profit</h2>
        <p>Greater density can compromise privacy, views and guest experience while increasing pressure on water, sewage and operations. In premium hospitality and second-home developments, the value of unbuilt space can be as important as constructed space.</p>

        <div className="mt-12 p-8 bg-[#e8e7de]">
          <p className="font-sans text-xs tracking-[0.25em] uppercase text-[#56634c] mb-3">The WishNest Perspective</p>
          <h2 className="text-2xl font-normal mb-4">Land Is an Asset. Development Is a Strategy.</h2>
          <p>Three acres in the mountains should be viewed as an opportunity to create a distinctive residential, hospitality or wellness destination.</p>
          <p className="mt-4"><strong>Before you build, know what to build.</strong></p>
        </div>

        <footer className="mt-12 pt-6 border-t text-sm">
          <p className="font-sans tracking-wider">WISHNEST</p>
          <p className="mt-1">Architecture | Hospitality Research | Development Feasibility</p>
          <p className="italic mt-2">Before you build, know what to build.</p>
          <Link href="/architecture" className="text-[#56634c] mt-4 inline-block">← Back to Architecture</Link>
        </footer>
      </article>
      <SiteFooter />
    </div>
  );
}
