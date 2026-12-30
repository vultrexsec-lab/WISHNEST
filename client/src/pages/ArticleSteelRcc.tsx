import { Link } from "wouter";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export default function ArticleSteelRcc() {
  return (
    <div className="min-h-screen bg-[#F4F1E9] text-[#222520]">
      <SiteNav />
      <article className="max-w-3xl mx-auto px-6 py-16 font-serif text-lg leading-relaxed">
        <p className="font-sans text-xs tracking-[0.25em] uppercase text-[#56634c] mb-4">
          Architecture / Construction Intelligence
        </p>
        <h1 className="font-serif text-4xl md:text-6xl leading-tight font-normal mb-6">
          Steel Versus RCC in Hill Construction
        </h1>
        <p className="text-xl text-[#65675d] mb-6">
          Should buildings in the mountains be constructed the same way as buildings in the plains?
        </p>
        <p className="text-sm italic text-[#65675d] mb-10">By WishNest Editorial</p>

        <figure className="my-8">
          <img src="/arrowx-hill-home.jpg" alt="Structural steel architecture in the Himalayas" className="w-full aspect-video object-cover rounded-sm" />
          <figcaption className="text-sm italic text-[#65675d] mt-2">Lightweight structural systems can enable architecture to respond more sensitively to mountain terrain.</figcaption>
        </figure>

        <p>For decades, reinforced cement concrete (RCC) has remained the preferred construction system across much of India. Its availability, established practices and contractor familiarity have made it the natural choice.</p>
        <p>However, the geographical and environmental conditions of the Himalayas demand a different conversation. Steep slopes, challenging accessibility, seasonal rainfall, seismic exposure and sensitive ecosystems require architects and developers to reconsider conventional methods.</p>
        <p>Structural steel, pre-engineered steel buildings and hybrid systems deserve serious consideration.</p>

        <h2 className="text-2xl md:text-3xl font-normal mt-12 mb-4">Why the Weight of a Building Matters</h2>
        <p>In mountain construction, the weight of a building influences foundation requirements and structural engineering decisions. A well-designed structural steel building can often achieve a lighter superstructure for an equivalent architectural requirement.</p>
        <ul className="list-disc pl-6 space-y-2 my-4">
          <li>Foundation loading</li>
          <li>Material transportation</li>
          <li>Construction logistics</li>
          <li>Structural spans</li>
          <li>Architectural flexibility</li>
          <li>Potential reduction in seismic inertial forces</li>
        </ul>

        <blockquote className="my-10 border-l-4 border-[#56634c] bg-[#e8e7de] p-6 text-2xl leading-snug">
          In the mountains, the objective should not simply be to construct a strong building, but to construct an appropriately engineered building with minimum unnecessary structural and environmental load.
        </blockquote>

        <h2 className="text-2xl md:text-3xl font-normal mt-12 mb-4">Earthquake Resistance in the Himalayas</h2>
        <p>Seismic design is essential across the Himalayan region. Structural steel has capacity for considerable ductility when connections and lateral systems are properly engineered. Well-detailed RCC can also achieve ductile behaviour.</p>
        <p>No construction system should be described as earthquake-proof. Both steel and RCC require site-specific structural design in accordance with applicable Indian standards.</p>

        <h2 className="text-2xl md:text-3xl font-normal mt-12 mb-4">Construction Speed and the Mountain Climate</h2>
        <p>Factory-fabricated steel structures allow significant portions of the building to be manufactured off-site while foundation works proceed. Once components arrive, structural assembly can proceed relatively quickly.</p>
        <p>For hospitality developments, earlier completion can mean earlier operational revenue and a shorter period of construction risk exposure.</p>

        <h2 className="text-2xl md:text-3xl font-normal mt-12 mb-4">The Real Economics: Beyond Cost Per Square Foot</h2>
        <p>Comparing steel and RCC purely on a per-square-foot basis can be misleading. A comprehensive analysis should include structural and foundation expenditure, excavation, material transportation, on-site labour, equipment, fire and corrosion protection, construction duration, financing costs and long-term maintenance.</p>

        <div className="my-8 overflow-x-auto">
          <table className="w-full text-base border-collapse">
            <tbody>
              <tr className="border-b"><td className="py-3">Total hotel rooms (illustrative)</td><td className="py-3">50</td></tr>
              <tr className="border-b"><td className="py-3">Assumed average room tariff</td><td className="py-3">₹10,000</td></tr>
              <tr className="border-b"><td className="py-3">Assumed occupancy</td><td className="py-3">50%</td></tr>
              <tr className="border-b"><td className="py-3">Average daily gross room revenue</td><td className="py-3">₹2.5 lakh</td></tr>
              <tr className="border-b"><td className="py-3">90 days of gross room revenue</td><td className="py-3">₹2.25 crore</td></tr>
            </tbody>
          </table>
          <p className="text-sm text-[#65675d] mt-2">Illustrative only. Gross revenue is not profit. Faster construction is not guaranteed.</p>
        </div>

        <h2 className="text-2xl md:text-3xl font-normal mt-12 mb-4">The Hybrid Approach</h2>
        <p>The future of hill construction may not be a choice between steel and concrete, but an intelligent combination of both: engineered foundations where required, steel-framed superstructures, composite floor systems, natural stone and timber finishes, and high-performance glazing.</p>

        <figure className="my-8">
          <img src="/project-evaya.jpg" alt="Hybrid structural system contemporary Himalayan villa" className="w-full aspect-video object-cover rounded-sm" />
          <figcaption className="text-sm italic text-[#65675d] mt-2">Steel superstructures and reinforced concrete foundations can be combined to respond to mountain site requirements.</figcaption>
        </figure>

        <div className="mt-12 p-8 bg-[#e8e7de]">
          <p className="font-sans text-xs tracking-[0.25em] uppercase text-[#56634c] mb-3">The WishNest Perspective</p>
          <h2 className="text-2xl font-normal mb-4">The Mountains Deserve a Different Construction Philosophy.</h2>
          <p>There is no single construction technology appropriate for every mountain development. The question is which methodology delivers the most appropriate balance of structural safety, architectural quality, commercial viability and sensitivity to the terrain.</p>
          <p className="mt-4"><strong>In the Himalayas, buildings should be engineered for the mountains, not simply transported from the construction philosophy of the plains.</strong></p>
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
