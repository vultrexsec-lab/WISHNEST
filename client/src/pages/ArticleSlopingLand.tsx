import { Link } from "wouter";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export default function ArticleSlopingLand() {
  return (
    <div className="min-h-screen bg-[#F4F1E9] text-[#20211e]">
      <SiteNav />
      <article className="max-w-3xl mx-auto px-6 py-16 font-serif text-lg leading-relaxed">
        <p className="font-sans text-xs tracking-[0.25em] uppercase text-[#53604b] mb-4">
          Architecture & Development Intelligence
        </p>
        <h1 className="font-serif text-4xl md:text-6xl leading-tight font-normal mb-6">
          The Economics of Building on Sloping Land
        </h1>
        <p className="text-xl text-[#62645d] mb-6">
          Why understanding the terrain is perhaps the most important financial decision a developer can make in the hills.
        </p>
        <p className="text-sm text-[#62645d] mb-10">WishNest Editorial</p>

        <figure className="my-8">
          <img
            src="/arrowx-hill-home.jpg"
            alt="Contour-responsive contemporary architecture in the Himalayas"
            className="w-full aspect-video object-cover rounded-sm"
          />
          <figcaption className="text-sm italic text-[#62645d] mt-2">
            Architecture that responds to the terrain rather than attempting to reshape it.
          </figcaption>
        </figure>

        <p>Land in the mountains is often purchased for its views, natural surroundings, accessibility and development potential. Yet one of the most significant determinants of its commercial viability remains largely overlooked: its topography.</p>
        <p>A sloping site is not necessarily expensive to develop. It becomes expensive when architecture is conceived without understanding the terrain.</p>

        <h2 className="text-2xl md:text-3xl font-normal mt-12 mb-4">The Hidden Cost of Creating Flat Land</h2>
        <p>One of the most common mistakes in hill development is attempting to replicate construction practices followed in the plains.</p>
        <p>Flattening a hillside to accommodate a conventional building introduces several additional costs:</p>
        <ul className="list-disc pl-6 space-y-2 my-4">
          <li>Excavation and earth removal</li>
          <li>Retaining walls</li>
          <li>Transportation and disposal of debris</li>
          <li>Soil stabilisation</li>
          <li>Stormwater management</li>
          <li>Complex foundations</li>
          <li>Construction of access roads</li>
          <li>Long-term maintenance of retaining structures</li>
        </ul>
        <p>These expenditures consume capital without necessarily creating additional saleable or revenue-generating space.</p>

        <blockquote className="my-10 border-l-4 border-[#53604b] bg-[#e9e8de] p-6 text-2xl leading-snug">
          The fundamental question is not how to flatten the land, but how to build without having to flatten it unnecessarily.
        </blockquote>

        <h2 className="text-2xl md:text-3xl font-normal mt-12 mb-4">Designing with Contours Rather Than Against Them</h2>
        <p>Contour-responsive architecture allows buildings to occupy different elevations while preserving much of the natural terrain.</p>
        <ul className="list-disc pl-6 space-y-2 my-4">
          <li>Stepped building configurations</li>
          <li>Elevated structures and engineered foundations</li>
          <li>Lightweight structural systems</li>
          <li>Cantilevered living spaces</li>
          <li>Split-level planning</li>
          <li>Contour-aligned pedestrian circulation</li>
          <li>Strategically positioned access roads</li>
        </ul>
        <p>These approaches can reduce unnecessary earthwork while creating architectural experiences unavailable on flat land.</p>

        <h2 className="text-2xl md:text-3xl font-normal mt-12 mb-4">Understanding the Real Cost of Development</h2>
        <p>In hill architecture, conventional construction cost per square foot tells only part of the story. A comprehensive development budget must account for building construction, land development, infrastructure, construction logistics, environmental management and lifecycle expenditure.</p>
        <p>A building with a marginally higher structural cost may ultimately be more economical if it significantly reduces land development expenditure.</p>

        <div className="my-8 overflow-x-auto">
          <table className="w-full text-base border-collapse">
            <tbody>
              <tr className="border-b border-[#d4d1c8]"><td className="py-3">Earthwork and retaining expenditure avoided</td><td className="py-3">₹75 lakh</td></tr>
              <tr className="border-b border-[#d4d1c8]"><td className="py-3">Additional specialised structural expenditure</td><td className="py-3">₹30 lakh</td></tr>
              <tr className="border-b border-[#d4d1c8]"><td className="py-3"><strong>Potential net capital saving</strong></td><td className="py-3"><strong>₹45 lakh</strong></td></tr>
            </tbody>
          </table>
          <p className="text-sm text-[#62645d] mt-2">Illustrative figures only. Actual savings depend on terrain, geology and logistics.</p>
        </div>

        <h2 className="text-2xl md:text-3xl font-normal mt-12 mb-4">Turning a Slope into a Commercial Advantage</h2>
        <ul className="list-disc pl-6 space-y-2 my-4">
          <li>Uninterrupted panoramic views</li>
          <li>Greater privacy between villas</li>
          <li>Individual viewing decks and infinity pools</li>
          <li>Multiple architectural levels</li>
          <li>Natural integration with forests and landscapes</li>
          <li>Differentiation between accommodation categories</li>
        </ul>
        <p>The slope, when intelligently utilised, becomes part of the product rather than a problem to be solved.</p>

        <figure className="my-8">
          <img src="/project-satara.jpg" alt="Hillside hospitality with panoramic views" className="w-full aspect-video object-cover rounded-sm" />
          <figcaption className="text-sm italic text-[#62645d] mt-2">The natural topography can become an integral part of the premium hospitality experience.</figcaption>
        </figure>

        <h2 className="text-2xl md:text-3xl font-normal mt-12 mb-4">The Importance of Preliminary Investigations</h2>
        <ul className="list-disc pl-6 space-y-2 my-4">
          <li>Detailed contour survey</li>
          <li>Geological and geotechnical investigations</li>
          <li>Slope stability assessment</li>
          <li>Natural drainage and hydrological studies</li>
          <li>Access and infrastructure feasibility</li>
          <li>Applicable building regulation assessments</li>
          <li>Preliminary architectural massing</li>
          <li>Commercial feasibility analysis</li>
        </ul>

        <div className="mt-12 p-8 bg-[#e9e8df]">
          <p className="font-sans text-xs tracking-[0.25em] uppercase text-[#53604b] mb-3">The WishNest Perspective</p>
          <h2 className="text-2xl font-normal mb-4">Build Less Against Nature. Build More Value.</h2>
          <p>The most economical way to develop a mountain is not necessarily to build more on it, but to disturb it less.</p>
          <p className="mt-4"><strong>Good hill architecture does not fight the mountain. It derives its value from it.</strong></p>
        </div>

        <footer className="mt-12 pt-6 border-t border-[#d4d1c8] text-sm">
          <p className="font-sans tracking-wider">WISHNEST</p>
          <p className="mt-1">Architecture · Hospitality Research · Development Feasibility</p>
          <p className="italic mt-2">Before you build, know what to build.</p>
          <Link href="/architecture" className="text-[#53604b] mt-4 inline-block">← Back to Architecture</Link>
        </footer>
      </article>
      <SiteFooter />
    </div>
  );
}
