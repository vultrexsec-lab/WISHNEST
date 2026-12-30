import { useEffect, useState } from "react";
import { Link } from "wouter";

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
  }
}

const GTM_ID = "GTM-WXW28NKX";

function useGtm() {
  useEffect(() => {
    if (document.getElementById("gtm-script")) return;
    const script = document.createElement("script");
    script.id = "gtm-script";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    document.head.appendChild(script);
    window.dataLayer = window.dataLayer || [];
    function gtag(...args: unknown[]) {
      window.dataLayer.push(args);
    }
    window.gtag = gtag;
    gtag("js", new Date());
  }, []);
}

export default function ArrowXSitePage() {
  useGtm();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#171A18] font-sans">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#F5F2EB]/90 backdrop-blur border-b border-[#171A18]/10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/architecture" className="text-xl tracking-[0.2em] font-serif">
            ARCHITECTURE
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm tracking-wide">
            <a href="#studio" className="hover:text-[#C5A47B]">Studio</a>
            <a href="#expertise" className="hover:text-[#C5A47B]">Expertise</a>
            <a href="#projects" className="hover:text-[#C5A47B]">Projects</a>
            <a href="#intelligence" className="hover:text-[#C5A47B]">Intelligence</a>
            <Link href="/project" className="bg-[#171A18] text-[#F5F2EB] px-4 py-2 text-xs tracking-widest">
              DISCUSS YOUR PROJECT
            </Link>
          </nav>
          <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            <span className="block w-6 h-px bg-[#171A18] mb-1.5" />
            <span className="block w-6 h-px bg-[#171A18] mb-1.5" />
            <span className="block w-4 h-px bg-[#171A18]" />
          </button>
        </div>
        {open && (
          <div className="md:hidden bg-[#F5F2EB] border-t border-[#171A18]/10 px-4 py-4 space-y-3 text-sm">
            <a href="#studio" onClick={() => setOpen(false)} className="block">Studio</a>
            <a href="#expertise" onClick={() => setOpen(false)} className="block">Expertise</a>
            <a href="#projects" onClick={() => setOpen(false)} className="block">Projects</a>
            <a href="#intelligence" onClick={() => setOpen(false)} className="block">Intelligence</a>
            <Link href="/project" className="block bg-[#171A18] text-[#F5F2EB] text-center py-2 text-xs tracking-widest">
              DISCUSS YOUR PROJECT
            </Link>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4 max-w-6xl mx-auto">
        <p className="text-xs tracking-[0.3em] text-[#535952] mb-4">ARCHITECTURE & LAND INTELLIGENCE</p>
        <h1 className="font-serif text-4xl md:text-6xl leading-tight mb-6">
          WE DESIGN FOR LIFE.<br />ALL OF IT.
        </h1>
        <p className="text-lg md:text-xl text-[#202923] max-w-xl mb-8">
          Hill Architecture, Luxury Living & Intelligent Development.
        </p>
        <p className="text-[#535952] max-w-lg mb-10">
          Extraordinary architecture. Intelligent development. Meaningful experiences.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link href="/project" className="bg-[#171A18] text-[#F5F2EB] px-6 py-3 text-sm tracking-widest">
            DISCUSS YOUR PROJECT
          </Link>
          <a href="#projects" className="border border-[#171A18] px-6 py-3 text-sm tracking-widest">
            EXPLORE OUR WORK
          </a>
        </div>
      </section>

      {/* Philosophy */}
      <section id="studio" className="py-20 px-4 bg-[#202923] text-[#F5F2EB]">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-xs tracking-[0.3em] text-[#C5A47B] mb-4">STUDIO</p>
            <h2 className="font-serif text-3xl md:text-4xl mb-6">
              THE EXTRAORDINARY BEGINS WITH THINKING DIFFERENTLY.
            </h2>
            <p className="text-[#F5F2EB]/80 leading-relaxed">
              ArrowX is an architecture and land strategy practice specialising in hill architecture,
              luxury residences, experiential hospitality and intelligent real estate development.
              We explore architecture that responds to people, places and possibilities.
            </p>
          </div>
          <div className="aspect-[4/3] rounded-sm overflow-hidden">
            <img
              src="/arrowx-hill-home.jpg"
              alt="Hill architecture — modern stone residence overlooking mountains"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Expertise */}
      <section id="expertise" className="py-20 px-4 max-w-6xl mx-auto">
        <p className="text-xs tracking-[0.3em] text-[#535952] mb-4">EXPERTISE</p>
        <h2 className="font-serif text-3xl md:text-4xl mb-12">DESIGNED AROUND POSSIBILITIES.</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { t: "ARCHITECTURE", d: "Luxury villas, second homes and distinctive architectural experiences." },
            { t: "HOSPITALITY", d: "Hotels, resorts, wellness retreats and experience-led destinations." },
            { t: "LAND & DEVELOPMENT", d: "Land potential, master planning, development feasibility and value creation." },
            { t: "DESIGN INTELLIGENCE", d: "Architectural technology, engineering coordination and informed construction." },
          ].map((c) => (
            <div key={c.t} className="border border-[#171A18]/15 p-6 hover:border-[#C5A47B] transition">
              <h3 className="font-serif text-xl mb-3">{c.t}</h3>
              <p className="text-sm text-[#535952]">{c.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Differentiation */}
      <section className="py-20 px-4 bg-[#171A18] text-[#F5F2EB]">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-serif text-3xl md:text-4xl mb-6">WHY FLATTEN A HILL TO BUILD A HOUSE?</h2>
          <p className="max-w-2xl text-[#F5F2EB]/80 mb-10">
            We explore architectural solutions that respond to the terrain rather than forcing
            the terrain to respond to architecture.
          </p>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              "Minimum unnecessary disturbance.",
              "Intelligent construction.",
              "Maximum experience.",
            ].map((p) => (
              <div key={p} className="border-t border-[#C5A47B] pt-4">
                <p className="font-serif text-lg">{p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Projects */}
      <section id="projects" className="py-20 px-4 max-w-6xl mx-auto">
        <p className="text-xs tracking-[0.3em] text-[#535952] mb-4">SELECTED PROJECTS</p>
        <h2 className="font-serif text-3xl md:text-4xl mb-12">ARCHITECTURE WITH A POINT OF VIEW.</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { n: "Himalayan Heights", l: "Ramgarh", s: "Residential", img: "/arrowx-hill-home.jpg", href: "/architecture/economics-of-building-on-sloping-land" },
            { n: "Evaya", l: "Kasauli", s: "Retreat", img: "/project-evaya.jpg", href: "/architecture/steel-versus-rcc-in-hill-construction" },
            { n: "Satara Destination", l: "Maharashtra", s: "Development", img: "/project-satara.jpg", href: "/satara-survey" },
          ].map((p) => (
            <Link key={p.n} href={p.href} className="group block">
              <div className="aspect-[3/2] mb-4 relative overflow-hidden rounded-sm">
                <img
                  src={p.img}
                  alt={`${p.n} — ${p.l}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-4 text-[#C5A47B] text-xs tracking-widest">{p.s.toUpperCase()}</span>
              </div>
              <h3 className="font-serif text-xl group-hover:text-[#C5A47B] transition">{p.n}</h3>
              <p className="text-sm text-[#535952]">{p.l}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Intelligence */}
      <section id="intelligence" className="py-20 px-4 bg-[#F5F2EB] border-t border-[#171A18]/10">
        <div className="max-w-6xl mx-auto">
          <p className="text-xs tracking-[0.3em] text-[#535952] mb-4">ARROW X INTELLIGENCE</p>
          <h2 className="font-serif text-3xl md:text-4xl mb-6">BEFORE YOU BUILD, KNOW WHAT TO BUILD.</h2>
          <p className="max-w-2xl text-[#535952] mb-10">
            Architecture, hospitality research, development feasibility and perspectives on the future of living.
          </p>
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            {[
              { t: "The economics of building on sloping land.", href: "/architecture/economics-of-building-on-sloping-land" },
              { t: "Steel versus RCC in hill construction.", href: "/architecture/steel-versus-rcc-in-hill-construction" },
              { t: "What can you develop on three acres?", href: "/architecture/what-can-you-develop-on-three-acres" },
              { t: "What makes a resort commercially viable?", href: "/architecture/what-can-you-develop-on-three-acres" },
            ].map((item) => (
              <Link key={item.t} href={item.href} className="border border-[#171A18]/15 p-4 hover:bg-[#202923] hover:text-[#F5F2EB] transition block">
                {item.t}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Client Journey */}
      <section className="py-20 px-4 max-w-6xl mx-auto">
        <h2 className="font-serif text-3xl md:text-4xl mb-10">WHAT ARE YOU IMAGINING?</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            "I own land.",
            "I want to build a luxury home.",
            "I am developing a hotel or resort.",
            "I am a developer or investor.",
          ].map((c) => (
            <Link key={c} href="/project" className="border border-[#171A18]/20 p-6 hover:border-[#C5A47B] transition block">
              <p className="font-serif text-lg">{c}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 px-4 bg-[#202923] text-[#F5F2EB] text-center">
        <h2 className="font-serif text-3xl md:text-5xl mb-4">LET'S CREATE SOMETHING EXTRAORDINARY.</h2>
        <p className="text-[#F5F2EB]/70 mb-8">A home. A destination. An extraordinary opportunity.</p>
        <Link href="/project" className="inline-block bg-[#C5A47B] text-[#171A18] px-8 py-3 text-sm tracking-widest font-medium">
          DISCUSS YOUR PROJECT
        </Link>
      </section>

      {/* Footer */}
      <footer className="bg-[#171A18] text-[#F5F2EB]/70 py-12 px-4 text-sm">
        <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-8">
          <div>
            <p className="text-[#F5F2EB] tracking-[0.2em] mb-2">ARCHITECTURE</p>
            <p>ArrowX · Land Intelligence</p>
            <p className="mt-2">Delhi · Dehradun · Mumbai</p>
          </div>
          <div>
            <p className="text-[#F5F2EB] mb-2">Navigate</p>
            <a href="#studio" className="block hover:text-[#C5A47B]">Studio</a>
            <a href="#expertise" className="block hover:text-[#C5A47B]">Expertise</a>
            <a href="#projects" className="block hover:text-[#C5A47B]">Projects</a>
            <a href="#intelligence" className="block hover:text-[#C5A47B]">Intelligence</a>
          </div>
          <div>
            <p className="text-[#F5F2EB] mb-2">Contact</p>
            <Link href="/project" className="hover:text-[#C5A47B]">Discuss Your Project</Link>
            <p className="mt-4 text-xs">© {new Date().getFullYear()} ArrowX. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
