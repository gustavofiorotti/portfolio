"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/locales";
import { isSmoothScrolling, JUMP_END, jumpTarget, lerpPath, smoothScrollTo } from "@/lib/motion-utils";
import { useTween } from "@/lib/use-tween";
import { ButtonLight } from "@/components/ui/ButtonLight";
import { BrandLogo } from "./BrandLogo";
import { BrtClock } from "./BrtClock";
import { headerBox } from "./header-box";
import { CommandMenu } from "./CommandMenu";
import { LocaleSwitch } from "./LocaleSwitch";
import { MobileNav } from "./MobileNav";
import { SoundToggle } from "./SoundToggle";
import { activeSection, isSection, SECTION_IDS, type SectionId } from "./sections";

const ARROW_HIDDEN = "M12 12 L12 12 M12 12 L12 12 L12 12";
const ARROW_UP = "M12 19 L12 5 M6 11 L12 5 L18 11";

type Pill = { left: number; width: number; shown: boolean; snap: boolean };

/** After the page moves by itself or by hand, the mouse resting on the menu waits this long (ms) to count. */
const SETTLE_MS = 150;

export function Header() {
  const t = useTranslations("nav");
  const locale = useLocale() as Locale;
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<SectionId>("topo");
  const [hover, setHover] = useState<SectionId | null>(null);
  const [clicks, setClicks] = useState(0);
  const [pill, setPill] = useState<Pill>({ left: 0, width: 0, shown: false, snap: true });
  const snap = useRef(false); // the last thing that moved the pill was a click: it does not travel
  const movedAt = useRef(-Infinity); // when the page last scrolled
  const mouse = useRef(""); // where the mouse was last seen
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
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
      snap.current = false;
      const tops: Record<string, number> = {};
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el) tops[id] = el.getBoundingClientRect().top;
      }
      const atBottom = y + window.innerHeight >= document.documentElement.scrollHeight - 8;
      setActive(activeSection(tops, atBottom && y > 0));
    };
    const onScroll = () => {
      // the page moves: the pill goes with it, even with the mouse resting on a topic
      movedAt.current = performance.now();
      setHover(null);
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

  // the glass pill: on the topic under the mouse, otherwise on the current section. Placed before the
  // paint, or for one frame the bold was already on the clicked topic and the pill was not
  const at = hover ?? active;
  useLayoutEffect(() => {
    const place = () => {
      const el = navRef.current?.querySelector<HTMLElement>(`[data-nav="${at}"]`);
      // hidden (at the top) it fades where it was, and shows up right on the next topic
      setPill((was) => (el ? { left: el.offsetLeft, width: el.offsetWidth, shown: true, snap: snap.current || !was.shown } : { ...was, shown: false }));
    };
    place();
    // fonts and resizes change the menu widths, so the pill is placed again
    document.fonts?.ready.then(place);
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [at, active, scrolled, clicks]);

  const onTopicMove = (id: SectionId) => (e: React.MouseEvent) => {
    // the light is inside the pill and rides with it: its spot is where the mouse is on the topic
    const topic = e.currentTarget.getBoundingClientRect();
    pillRef.current?.style.setProperty("--light-x", `${e.clientX - topic.left}px`);
    pillRef.current?.style.setProperty("--light-y", `${e.clientY - topic.top}px`);
    // the header changes size on the way and slides topics under a mouse that did not move
    const spot = `${e.screenX},${e.screenY}`;
    if (spot === mouse.current) return;
    mouse.current = spot;
    // after a click the pill stays there until the page arrives, whatever the mouse passes over
    if (isSmoothScrolling() || performance.now() - movedAt.current < SETTLE_MS || hover === id) return;
    if (id !== at) snap.current = false;
    setHover(id);
  };

  const go = (id: SectionId) => (e: React.MouseEvent) => {
    e.preventDefault();
    smoothScrollTo(id, 72);
    snap.current = true;
    setActive(id);
    setHover(null);
    setClicks((n) => n + 1); // the pill may still be on its way here, with nothing else to change
    history.replaceState(null, "", id === "topo" ? location.pathname : `#${id}`);
  };

  return (
    <div className={`site-header pointer-events-none sticky z-20 flex justify-center px-4 transition-[top] duration-300 sm:px-6 ${scrolled ? "top-2.5" : "top-5"}`}>
      <header
        className={`glass pointer-events-auto grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1.5 rounded-full max-[360px]:gap-1 lg:gap-0 transition-[max-width,padding,margin] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] lg:grid-cols-[1fr_auto_1fr] ${headerBox(scrolled)}`}
      >
        <div className="flex items-center gap-1.5 justify-self-start">
          <a
            href="#topo"
            onClick={go("topo")}
            className={`brand flex size-11 items-center justify-center rounded-full border sm:size-auto sm:justify-start sm:gap-2.5 sm:py-[3px] sm:pr-3 sm:pl-[3px] font-display text-base font-semibold tracking-[-0.02em] whitespace-nowrap transition-colors duration-300 ${
              active === "topo" ? "border-transparent bg-transparent" : "border-[var(--pill-border)] bg-[var(--pill)]"
            }`}
          >
            {/* only while it is a pill, with the arrow: at the top it is just the logo */}
            <ButtonLight border off={active === "topo"} />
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
          {/* below 900 px its room goes to the topics, so all four fit on a phone lying down */}
          <span className="hidden min-[900px]:inline">
            <BrtClock label={t("brasiliaTime")} />
          </span>
        </div>

        <MobileNav label={t("sections")} active={active} names={{ projetos: t("projetos"), experiencia: t("experiencia"), sobre: t("sobre"), contato: t("contato") }} onGo={go} />

        <nav ref={navRef} aria-label={t("sections")} onMouseLeave={() => setHover(null)} className="relative hidden gap-0.5 text-sm lg:flex">
          <span
            ref={pillRef}
            aria-hidden="true"
            className="nav-pill absolute inset-y-0 rounded-full"
            data-snap={pill.snap || undefined}
            style={{ left: pill.left, width: pill.width, opacity: pill.shown ? 1 : 0 }}
          >
            {/* the hover light of the topics (button-light.css); each topic keeps only its click wave */}
            <span className="btn-light" data-border>
              <span className="btn-light-spot" />
            </span>
          </span>
          {SECTION_IDS.map((id) => (
            <a
              key={id}
              href={`#${id}`}
              data-nav={id}
              onClick={go(id)}
              onMouseMove={onTopicMove(id)}
              aria-current={active === id ? "location" : undefined}
              className={`relative z-[1] rounded-full px-4 py-2 transition-colors duration-200 ${active === id ? "font-semibold text-fg" : "font-medium text-muted hover:text-fg"}`}
            >
              <ButtonLight away={at !== id} />
              {t(id)}
            </a>
          ))}
        </nav>

        {/* below 1024 px only the menu stays: sounds and language are inside it (CommandMenu) */}
        <div className="flex items-center gap-1.5 justify-self-end max-[360px]:gap-1 sm:gap-2">
          <SoundToggle />
          <CommandMenu />
          <LocaleSwitch locale={locale} label={t("switchLanguage")} />
        </div>
      </header>
    </div>
  );
}
