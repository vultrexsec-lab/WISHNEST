import { Link } from "wouter";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export default function ProjectEvaya() {
  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#171A18]">
      <SiteNav />
      <article className="max-w-5xl mx-auto px-4 py-16">
        <p className="text-xs tracking-[0.3em] text-[#C5A47B] mb-3">RETREAT · KASAULI</p>
        <h1 className="font-serif text-4xl md:text-6xl leading-tight mb-4">Evaya</h1>
        <p className="text-lg text-[#535952] max-w-2xl mb-10">
          A hillside retreat of clustered villas set among pine and deodar, designed for privacy, views and a slower pace of living.
        </p>
        <img src="/project-evaya.jpg" alt="Evaya — Kasauli retreat" className="w-full aspect-[16/9] object-cover rounded-sm mb-10" />
        <div className="grid md:grid-cols-3 gap-8 text-sm mb-12">
          <div><p className="text-[#C5A47B] tracking-widest text-xs mb-1">LOCATION</p><p>Kasauli, Himachal Pradesh</p></div>
          <div><p className="text-[#C5A47B] tracking-widest text-xs mb-1">TYPE</p><p>Retreat / Hospitality</p></div>
          <div><p className="text-[#C5A47B] tracking-widest text-xs mb-1">APPROACH</p><p>Clustered villas on slope</p></div>
        </div>
        <div className="prose max-w-3xl font-serif text-lg leading-relaxed space-y-4">
          <p>Evaya is planned as a series of elevated volumes that step with the terrain. Each villa has its own orientation toward the valley while shared pathways and landscape keep the development compact.</p>
          <p>The evening lighting and layered roofs emphasise the relationship between built form and forested hillside.</p>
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
