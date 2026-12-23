"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/locales";
import { JUMP_END, jumpTarget, lerpPath, smoothScrollTo } from "@/lib/motion-utils";
import { useTween } from "@/lib/use-tween";
import { ButtonLight } from "@/components/ui/ButtonLight";
import { BrandLogo } from "./BrandLogo";
import { BrtClock } from "./BrtClock";
import { headerBox } from "./header-box";
import { CommandMenu } from "./CommandMenu";
import { LocaleSwitch } from "./LocaleSwitch";
import { MobileNav } from "./MobileNav";
import { activeSection, isSection, SECTION_IDS, type SectionId } from "./sections";

const ARROW_HIDDEN = "M12 12 L12 12 M12 12 L12 12 L12 12";
const ARROW_UP = "M12 19 L12 5 M6 11 L12 5 L18 11";

type Pill = { left: number; width: number } | null;

export function Header() {
  const t = useTranslations("nav");
  const locale = useLocale() as Locale;
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<SectionId>("topo");
  const [pill, setPill] = useState<Pill>(null);
  const navRef = useRef<HTMLElement>(null);
  const arrowK = useTween(active === "topo" ? 0 : 1);

  useEffect(() => {
    // measure once per frame at most: reading 4 section positions forces layout
    let frame = 0;
    const measure = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 40);
      // on the way to a topic it already points there, whatever sections go by; a visitor who takes
      // the page back ends the jump, and it follows the page again
      const target = jumpTarget();
      if (isSection(target)) return setActive(target);
      const tops: Record<string, number> = {};
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el) tops[id] = el.getBoundingClientRect().top;
      }
      const atBottom = y + window.innerHeight >= document.documentElement.scrollHeight - 8;
      setActive(activeSection(tops, atBottom && y > 0));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener(JUMP_END, onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener(JUMP_END, onScroll);
    };
  }, []);

  // the glass pill shows the current section and nothing else: the mouse only darkens a topic's text
  useEffect(() => {
    const place = () => {
      const el = navRef.current?.querySelector<HTMLElement>(`[data-nav="${active}"]`);
      setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
    };
    place();
    // fonts and resizes change the menu widths, so the pill is placed again
    document.fonts?.ready.then(place);
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [active, scrolled]);

  const go = (id: SectionId) => (e: React.MouseEvent) => {
    e.preventDefault();
    smoothScrollTo(id, 72);
    setActive(id);
    history.replaceState(null, "", id === "topo" ? location.pathname : `#${id}`);
  };

  return (
    <div className={`site-header pointer-events-none sticky z-20 flex justify-center px-4 transition-[top] duration-300 sm:px-6 ${scrolled ? "top-2.5" : "top-5"}`}>
      <header
        className={`glass pointer-events-auto grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1.5 rounded-full lg:gap-0 transition-[max-width,padding,margin] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] lg:grid-cols-[1fr_auto_1fr] ${headerBox(scrolled)}`}
      >
        <div className="flex items-center gap-1.5 justify-self-start">
          <a
            href="#topo"
            onClick={go("topo")}
            className={`brand flex size-11 items-center justify-center rounded-full border sm:size-auto sm:justify-start sm:gap-2.5 sm:py-[3px] sm:pr-3 sm:pl-[3px] font-display text-base font-semibold tracking-[-0.02em] whitespace-nowrap transition-colors duration-300 ${
              active === "topo" ? "border-transparent bg-transparent" : "border-[var(--pill-border)] bg-[var(--pill)]"
            }`}
          >
            {/* lit only while it is a pill: at the top it has no background, not even on hover. It stays
                mounted there so the wave of the click that scrolls up is not cut halfway */}
            <ButtonLight border click={active === "topo"} />
            <BrandLogo className="brand-logo" />
            {/* the name follows what is visible: "gus.poke.site, voltar ao início" from sm up (it
                contains the visible text), just "Voltar ao início" on phones, where only the logo shows */}
            <span className="hidden sm:inline" aria-hidden="true">
              gus.poke.site
            </span>
            <span className="sr-only max-sm:hidden">{t("backToTop")}</span>
            <span className="sr-only sm:hidden">{t("backToTopShort")}</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="-ml-1 hidden h-3.5 transition-[width,opacity] duration-300 sm:block"
              style={{ width: active === "topo" ? 0 : 14, opacity: active === "topo" ? 0 : 1 }}
            >
              <path d={lerpPath(ARROW_HIDDEN, ARROW_UP, arrowK)} />
            </svg>
          </a>
          <span className="hidden md:inline">
            <BrtClock label={t("brasiliaTime")} />
          </span>
        </div>

        <MobileNav label={t("sections")} active={active} names={{ projetos: t("projetos"), experiencia: t("experiencia"), sobre: t("sobre"), contato: t("contato") }} onGo={go} />

        <nav ref={navRef} aria-label={t("sections")} className="relative hidden gap-0.5 text-sm lg:flex">
          <span
            aria-hidden="true"
            className="nav-pill absolute inset-y-0 rounded-full"
            style={{ left: pill?.left ?? 0, width: pill?.width ?? 0, opacity: pill ? 1 : 0 }}
          />
          {SECTION_IDS.map((id) => (
            <a
              key={id}
              href={`#${id}`}
              data-nav={id}
              onClick={go(id)}
              aria-current={active === id ? "location" : undefined}
              className={`relative z-[1] rounded-full px-4 py-2 transition-colors duration-200 ${active === id ? "font-semibold text-fg" : "font-medium text-muted hover:text-fg"}`}
            >
              {t(id)}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 justify-self-end sm:gap-2">
          <CommandMenu />
          <LocaleSwitch locale={locale} label={t("switchLanguage")} />
        </div>
      </header>
    </div>
  );
}
