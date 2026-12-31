import { Link } from "wouter";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export default function ProjectSatara() {
  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#171A18]">
      <SiteNav />
      <article className="max-w-5xl mx-auto px-4 py-16">
        <p className="text-xs tracking-[0.3em] text-[#C5A47B] mb-3">DEVELOPMENT · MAHARASHTRA</p>
        <h1 className="font-serif text-4xl md:text-6xl leading-tight mb-4">Satara Destination</h1>
        <p className="text-lg text-[#535952] max-w-2xl mb-10">
          A landscape-led destination development that uses natural terrain, water and vernacular forms to create a cohesive hospitality experience.
        </p>
        <img src="/project-satara.jpg" alt="Satara Destination — Maharashtra" className="w-full aspect-[16/9] object-cover rounded-sm mb-10" />
        <div className="grid md:grid-cols-3 gap-8 text-sm mb-12">
          <div><p className="text-[#C5A47B] tracking-widest text-xs mb-1">LOCATION</p><p>Satara, Maharashtra</p></div>
          <div><p className="text-[#C5A47B] tracking-widest text-xs mb-1">TYPE</p><p>Destination Development</p></div>
          <div><p className="text-[#C5A47B] tracking-widest text-xs mb-1">APPROACH</p><p>Terrain + water + vernacular</p></div>
        </div>
        <div className="prose max-w-3xl font-serif text-lg leading-relaxed space-y-4">
          <p>The masterplan places built volumes within the existing landscape rather than clearing it. Thatched and open structures sit beside water and mountain views, keeping the development low-density and experiential.</p>
          <p>For the full site survey and inquiry flow, continue to the Satara survey page.</p>
        </div>
        <div className="mt-12 flex gap-4">
          <Link href="/satara-survey" className="bg-[#171A18] text-[#F5F2EB] px-6 py-3 text-sm tracking-widest">Open Satara Survey</Link>
          <Link href="/architecture" className="border border-[#171A18] px-6 py-3 text-sm tracking-widest">← Back</Link>
        </div>
      </article>
      <SiteFooter />
    </div>
  );
}
