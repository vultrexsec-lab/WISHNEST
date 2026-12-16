import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Menu, X, Search, ChevronDown } from "lucide-react";
import { SearchModal } from "@/components/SearchModal";
import { NewsletterModal } from "@/components/NewsletterModal";

/** Primary navigation groups: editorial reading vs services */
const readLinks = [
  { label: "Reviews", href: "/reviews" },
  { label: "Destinations", href: "/destinations" },
  { label: "Best Of", href: "/best-of" },
  {
    label: "Intelligence",
    href: "/intelligence",
    children: [
      { label: "Overview", href: "/intelligence" },
      { label: "Hospitality Intelligence", href: "/intelligence/hospitality" },
      { label: "Villa Intelligence", href: "/intelligence/villa" },
    ],
  },
  { label: "Contributors", href: "/contributors" },
];

const workLinks = [
  { label: "Reimagined™", href: "/reimagined" },
  {
    label: "ArrowX",
    href: "/advisory/land",
    children: [
      { label: "Land potential", href: "/advisory/land" },
      { label: "Hospitality", href: "/advisory/hospitality" },
      { label: "Reimagined™", href: "/advisory/reimagined" },
      { label: "Second homes", href: "/advisory/second-homes" },
      { label: "Architecture", href: "/advisory/architecture" },
      { label: "Design value", href: "/advisory/design-value" },
      { label: "Design packages", href: "/advisory/design-packages" },
      { label: "Land strategy", href: "/advisory/land-strategy" },
      { label: "Unlock land", href: "/unlock-land" },
      { label: "Second home", href: "/hill-home" },
      { label: "Satara survey", href: "/satara-survey" },
      { label: "Start a project", href: "/project" },
    ],
  },
  { label: "Get Reviewed", href: "/get-reviewed" },
];

export const SiteNav = () => {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [newsletterOpen, setNewsletterOpen] = useState(false);
  const [intelOpen, setIntelOpen] = useState(false);
  const [arrowxOpen, setArrowxOpen] = useState(false);

  const isActive = (href: string) =>
    location === href || (href !== "/" && location.startsWith(href + "/"));

  const linkClass = (href: string) =>
    `whitespace-nowrap [font-family:'Inter',Helvetica] text-[10px] font-medium leading-none tracking-[1px] transition-opacity hover:opacity-70 xl:text-[11px] xl:tracking-[1.1px] ${
      isActive(href) ? "text-[#2e4a3f]" : "text-[#1e1e1e]"
    }`;

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:text-[#2e4a3f] focus:outline focus:outline-2"
      >
        Skip to content
      </a>
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <NewsletterModal open={newsletterOpen} onClose={() => setNewsletterOpen(false)} />

      <header className="sticky top-0 z-50 border-b border-[#1e1e1e14] bg-[#f8f7f4]/95 backdrop-blur">
        <div className="mx-auto flex h-[64px] w-full max-w-[1280px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <Link href="/">
            <div className="flex min-w-0 shrink-0 cursor-pointer flex-col justify-center pr-2">
              <div className="[font-family:'Playfair_Display',Helvetica] text-[20px] font-bold leading-none tracking-[2.5px] text-[#1e1e1e] sm:text-[22px] sm:tracking-[3px]">
                WishNest
              </div>
              <div className="hidden pt-0.5 [font-family:'Inter',Helvetica] text-[7px] font-normal leading-[1.3] tracking-[1.2px] text-[#6b6b6b] xl:block">
                HOSPITALITY · ARCHITECTURE · SECOND HOME
              </div>
            </div>
          </Link>

          {/* Desktop: single clean row — divider separates Read vs Work */}
          <nav
            className="hidden min-w-0 flex-1 items-center justify-center gap-x-3 lg:flex xl:gap-x-4"
            aria-label="Primary"
          >
            <div className="flex items-center gap-x-3 xl:gap-x-4" role="group" aria-label="Read">
              {readLinks.map((item) =>
                item.children ? (
                  <div
                    key={item.label}
                    className="relative"
                    onMouseEnter={() => setIntelOpen(true)}
                    onMouseLeave={() => setIntelOpen(false)}
                  >
                    <button
                      type="button"
                      className={`inline-flex items-center gap-1 ${linkClass(item.href)}`}
                      aria-expanded={intelOpen}
                      aria-haspopup="true"
                      onClick={() => setIntelOpen((o) => !o)}
                    >
                      {item.label}
                      <ChevronDown className="h-3 w-3 opacity-60" aria-hidden />
                    </button>
                    {intelOpen && (
                      <div
                        className="absolute left-0 top-full z-50 min-w-[220px] border border-[#1e1e1e14] bg-[#f8f7f4] py-2 shadow-lg"
                        role="menu"
                      >
                        {item.children.map((c) => (
                          <Link key={c.href} href={c.href}>
                            <span
                              role="menuitem"
                              className="block cursor-pointer px-4 py-2.5 text-[12px] text-[#1e1e1e] hover:bg-[#1e1e1e08]"
                              onClick={() => setIntelOpen(false)}
                            >
                              {c.label}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <Link key={item.href} href={item.href}>
                    <span className={`cursor-pointer ${linkClass(item.href)}`}>{item.label}</span>
                  </Link>
                ),
              )}
            </div>

            <span
              className="mx-1 h-3.5 w-px shrink-0 bg-[#1e1e1e22]"
              aria-hidden
            />

            <div className="flex items-center gap-x-3 xl:gap-x-4" role="group" aria-label="Work with us">
              {workLinks.map((item) =>
                item.children ? (
                  <div
                    key={item.label}
                    className="relative"
                    onMouseEnter={() => setArrowxOpen(true)}
                    onMouseLeave={() => setArrowxOpen(false)}
                  >
                    <Link href={item.href}>
                      <span className={`cursor-pointer inline-flex items-center gap-0.5 ${linkClass(item.href)}`}>
                        {item.label}
                        <ChevronDown className="h-3 w-3 opacity-60" />
                      </span>
                    </Link>
                    {arrowxOpen && (
                      <div className="absolute left-0 top-full z-50 min-w-[180px] pt-2">
                        <div className="rounded-lg border border-[#1e1e1e14] bg-[#f8f7f4] py-2 shadow-lg">
                          {item.children.map((c) => (
                            <Link key={c.href} href={c.href}>
                              <span className="block cursor-pointer px-4 py-2 text-[12px] text-[#1e1e1e] hover:bg-[#2e4a3f10]">
                                {c.label}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <Link key={item.href} href={item.href}>
                    <span className={`cursor-pointer ${linkClass(item.href)}`}>{item.label}</span>
                  </Link>
                ),
              )}
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 w-9 items-center justify-center text-[#1e1e1e] transition-opacity hover:opacity-70"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setNewsletterOpen(true)}
              className="hidden h-9 rounded-none border-[0.8px] border-[#2e4a3f] bg-transparent px-4 [font-family:'Inter',Helvetica] text-[11px] font-medium tracking-[1.2px] text-[#2e4a3f] hover:bg-[#2e4a3f] hover:text-white sm:inline-flex"
            >
              Newsletter
            </Button>
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center text-[#1e1e1e] lg:hidden"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((o) => !o)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            className="border-t border-[#1e1e1e14] bg-[#f8f7f4] px-4 py-4 lg:hidden"
            role="dialog"
            aria-label="Mobile navigation"
          >
            <p className="mb-2 text-[9px] font-medium tracking-[2px] text-[#6b6b6b]">READ</p>
            {readLinks.map((item) => (
              <div key={item.label}>
                <Link href={item.href}>
                  <span
                    onClick={() => setMobileOpen(false)}
                    className="block cursor-pointer border-b border-[#1e1e1e0a] py-3.5 text-[13px] font-medium tracking-[1.1px] text-[#1e1e1e]"
                  >
                    {item.label}
                  </span>
                </Link>
                {item.children?.map((c) => (
                  <Link key={c.href} href={c.href}>
                    <span
                      onClick={() => setMobileOpen(false)}
                      className="block cursor-pointer border-b border-[#1e1e1e0a] py-2.5 pl-4 text-[12px] text-[#6b6b6b]"
                    >
                      {c.label}
                    </span>
                  </Link>
                ))}
              </div>
            ))}
            <p className="mb-2 mt-4 text-[9px] font-medium tracking-[2px] text-[#6b6b6b]">
              WORK WITH US
            </p>
            {workLinks.map((item) => (
              <div key={item.label}>
                <Link href={item.href}>
                  <span
                    onClick={() => setMobileOpen(false)}
                    className="block cursor-pointer border-b border-[#1e1e1e0a] py-3.5 text-[13px] font-medium tracking-[1.1px] text-[#1e1e1e]"
                  >
                    {item.label}
                  </span>
                </Link>
                {item.children?.map((c) => (
                  <Link key={c.href} href={c.href}>
                    <span
                      onClick={() => setMobileOpen(false)}
                      className="block cursor-pointer border-b border-[#1e1e1e0a] py-2.5 pl-4 text-[12px] text-[#6b6b6b]"
                    >
                      {c.label}
                    </span>
                  </Link>
                ))}
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setNewsletterOpen(true);
              }}
              className="mt-4 w-full border border-[#2e4a3f] py-3 text-[11px] tracking-[1.3px] text-[#2e4a3f]"
            >
              Newsletter
            </button>
          </div>
        )}
      </header>
    </>
  );
};
