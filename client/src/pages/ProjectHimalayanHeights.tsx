import { Link } from "wouter";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export default function ProjectHimalayanHeights() {
  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#171A18]">
      <SiteNav />
      <article className="max-w-5xl mx-auto px-4 py-16">
        <p className="text-xs tracking-[0.3em] text-[#C5A47B] mb-3">RESIDENTIAL · RAMGARH</p>
        <h1 className="font-serif text-4xl md:text-6xl leading-tight mb-4">Himalayan Heights</h1>
        <p className="text-lg text-[#535952] max-w-2xl mb-10">
          A contemporary stone and timber residence designed to sit lightly on the slope, with panoramic mountain views and minimal ground disturbance.
        </p>
        <img src="/arrowx-hill-home.jpg" alt="Himalayan Heights — Ramgarh" className="w-full aspect-[16/9] object-cover rounded-sm mb-10" />
        <div className="grid md:grid-cols-3 gap-8 text-sm mb-12">
          <div><p className="text-[#C5A47B] tracking-widest text-xs mb-1">LOCATION</p><p>Ramgarh, Uttarakhand</p></div>
          <div><p className="text-[#C5A47B] tracking-widest text-xs mb-1">TYPE</p><p>Residential / Hill Home</p></div>
          <div><p className="text-[#C5A47B] tracking-widest text-xs mb-1">APPROACH</p><p>Contour-responsive, local stone</p></div>
        </div>
        <div className="prose max-w-3xl font-serif text-lg leading-relaxed space-y-4">
          <p>The house is organised around the natural fall of the land. Living spaces open toward the valley while service zones sit against the slope. Stone chimneys, deep eaves and large glazing frame the landscape without dominating it.</p>
          <p>Materials are kept close to the site — local stone, timber and restrained metalwork — so the building ages with the hillside rather than against it.</p>
        </div>
        <div className="mt-12 flex gap-4">
          <Link href="/project" className="bg-[#171A18] text-[#F5F2EB] px-6 py-3 text-sm tracking-widest">Discuss a similar project</Link>
          <Link href="/architecture" className="border border-[#171A18] px-6 py-3 text-sm tracking-widest">← Back</Link>
        </div>
      </article>
      <SiteFooter />
    </div>
  );
}
