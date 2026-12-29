"use client";
import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { homePath, type Locale } from "@/i18n/locales";
import { CONTACT, SOCIAL_LINKS, type SocialId } from "@/lib/contact";
import { categoryKeywords, plain, searchScore } from "./command-search";
import { copyText } from "@/lib/copy";
import { smoothScrollTo } from "@/lib/motion-utils";
import { toggleSound, useSound } from "@/lib/sound";
import { toggleTheme, useTheme } from "@/lib/theme-client";
import { celebrate } from "@/components/mascot/gufi-happy";
import { showToast } from "@/components/ui/Toast";
import { RESUME_URLS, resumeDownload } from "@/lib/resume";
import { openResume } from "@/components/resume/use-resume-dialog";
import { projectLinks } from "@/lib/command-items";
import { projectName, projects } from "@/lib/projects";
import { siteUrl } from "@/lib/site";
import { clientShortcutLabel } from "@/lib/shortcut";
import { giveFocusBack, lastModality, type Modality } from "@/lib/quiet-focus";
import { ButtonLight } from "@/components/ui/ButtonLight";
import { SECTION_IDS } from "./sections";
import { LocaleSwitch } from "./LocaleSwitch";
import { MenuCloseButton } from "./MenuCloseButton";
import { SoundToggle } from "./SoundToggle";
import "./menu-tile.css";

// the portfolio's "live" link (gufi.vercel.app) is this very site, so only its code is listed
const PROJECT_LINKS = projectLinks(projects).filter((l) => l.key !== "portfolio-online");
// the networks come from the dock's list; only their labels live here
const SOCIAL_LABEL = { linkedin: "openLinkedin", x: "openX", github: "openGithub", instagram: "openInstagram" } as const satisfies Record<SocialId, string>;
/** Other names the sounds are searched by, in both languages. */
const SOUND_WORDS = ["som", "audio", "mudo", "sound", "mute"];
const openTab = (href: string) => window.open(href, "_blank", "noopener");

/** Where the header keeps only the menu button (Tailwind's `max-lg`). */
const NARROW = "(max-width: 1023.98px)";

/**
 * ⌘K / Ctrl+K menu: sections, project links, e-mail and site link, résumé, theme, sounds, socials and
 * language. Below 1024 px the last two of the header, sounds and language, are its first two buttons
 * and not items of the list.
 */
export function CommandMenu() {
  const t = useTranslations("cmd");
  const nav = useTranslations("nav");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [open, setOpenState] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const openedBy = useRef<Modality>("pointer");
  // set when the chosen action takes the focus itself (a dialog): the closing menu leaves it alone
  const keepFocus = useRef(false);
  // mirrors `open` synchronously, so the side effects below run outside the state updater
  // (React may call an updater more than once, e.g. twice in Strict Mode)
  const isOpen = useRef(false);
  // remember who opened the menu and give focus back to it when it closes (Esc included)
  const setOpen = useCallback((next: boolean | ((o: boolean) => boolean)) => {
    const o = isOpen.current;
    const value = typeof next === "function" ? next(o) : next;
    if (value && !o) {
      opener.current = document.activeElement as HTMLElement | null;
      openedBy.current = lastModality();
    }
    // back the way it was opened: no ring after a click or a tap, even when closed with Esc
    if (!value && o && !keepFocus.current)
      requestAnimationFrame(() => opener.current instanceof HTMLElement && opener.current !== document.body && giveFocusBack(opener.current, openedBy.current));
    if (!value) keepFocus.current = false;
    isOpen.current = value;
    setOpenState(value);
  }, []);
  // read live from html[data-theme], so the label is right however the menu was opened
  const dark = useTheme() === "dark";
  const sound = useSound();
  // ⌘K on Apple devices, Ctrl K elsewhere, nothing on phones (no keyboard to talk about)
  // undefined until hydrated: the static HTML cannot know the visitor's OS, and a "⌘K" baked
  // into it blinked on Windows before turning into "Ctrl K"
  const key = useSyncExternalStore<string | null | undefined>(noSubscribe, clientShortcutLabel, () => undefined);

  const narrow = useSyncExternalStore(onNarrowChange, isNarrow, () => false);

  // back from the other language with the browser's button: the page returns as it was, menu open
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setOpen(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [setOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  const run = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };
  // for actions that open a modal: wait until the menu is gone (its 150 ms exit keeps Radix's focus
  // trap and body pointer-events:none alive), then open it, so it gets the focus and the clicks
  const runAfterClose = (fn: () => void) => {
    keepFocus.current = true;
    setOpen(false);
    const start = performance.now();
    const wait = () => {
      const closing = document.querySelector(".cmd-content") || document.body.style.pointerEvents === "none";
      if (closing && performance.now() - start < 1000) requestAnimationFrame(wait);
      else fn();
    };
    requestAnimationFrame(wait);
  };
  const other: Locale = locale === "pt" ? "en" : "pt";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={key ? t("openKey", { key }) : t("open")}
        title={key ? t("openKey", { key }) : t("open")}
        className="btn btn-ghost flex h-11 min-w-11 items-center justify-center rounded-full border border-line px-2.5 font-mono text-xs font-medium text-muted sm:h-9 sm:min-w-0"
      >
        <ButtonLight border />
        {/* phones get a menu icon (sections live here on small screens); desktops see the shortcut */}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="lg:hidden">
          <path d="M4 7h16M4 12h16M4 17h10" />
        </svg>
        {/* the space is kept while hidden, so the button does not change width on hydration */}
        <span className={`hidden lg:inline ${key === undefined ? "invisible" : ""}`}>{key ?? "⌘K"}</span>
      </button>
      <Command.Dialog
        open={open}
        onOpenChange={setOpen}
        label={t("label")}
        filter={searchScore}
        overlayClassName="cmd-overlay"
        contentClassName="cmd-content"
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4 py-3.5">
          <MenuCloseButton open={open} label={t("close")} onClose={() => setOpen(false)} />
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="text-muted">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <Command.Input placeholder={t("placeholder")} className="flex-1 bg-transparent text-base outline-none placeholder:text-muted" />
        </div>
        {narrow && (
          // Enter here presses the button; left to bubble, cmdk took it for the highlighted item
          <div className="cmd-tools" onKeyDown={(e) => e.key === "Enter" && e.stopPropagation()}>
            <SoundToggle tile />
            <LocaleSwitch tile locale={locale} label={nav("switchLanguage")} note={nav("changeLanguage")} />
          </div>
        )}
        <Command.List className="cmd-list overflow-y-auto overscroll-contain p-2">
          <Command.Empty className="px-3 py-5 text-sm text-muted">{t("empty")}</Command.Empty>
          <Group id="navigate">
            {SECTION_IDS.map((id) => (
              <Item key={id} label={t("goTo", { section: nav(id) })} onSelect={run(() => smoothScrollTo(id, 72))} />
            ))}
          </Group>
          <Group id="project">
            {PROJECT_LINKS.map((p) => (
              <Item
                key={p.key}
                label={t(p.kind === "online" ? "projectOnline" : "projectCode", { name: projectName(p, locale) })}
                onSelect={run(() => openTab(p.href))}
              />
            ))}
          </Group>
          <Group id="action">
            <Item
              label={t("copyEmail")}
              onSelect={run(async () => {
                const ok = await copyText(CONTACT.email);
                showToast(ok ? t("emailCopied") : CONTACT.email);
                if (ok) celebrate();
              })}
            />
            <Item
              label={t("copySiteLink")}
              onSelect={run(async () => {
                const url = siteUrl(homePath(locale));
                showToast((await copyText(url)) ? t("siteLinkCopied") : url);
              })}
            />
            <Item label={t("viewResume")} onSelect={() => runAfterClose(openResume)} />
            <Item label={t("downloadResume")} onSelect={run(() => downloadFile(resumeDownload(RESUME_URLS[locale])))} />
            <Item label={dark ? t("lightOn") : t("lightOff")} onSelect={run(toggleTheme)} />
            {!narrow && (
              <Item
                label={sound ? t("soundOff") : t("soundOn")}
                keywords={SOUND_WORDS}
                onSelect={run(() => {
                  showToast(toggleSound() ? t("soundIsOn") : t("soundIsOff"));
                })}
              />
            )}
          </Group>
          <Group id="link">
            {SOCIAL_LINKS.map(({ id, href }) => (
              <Item key={id} label={t(SOCIAL_LABEL[id])} onSelect={run(() => openTab(href))} />
            ))}
          </Group>
          {!narrow && (
            <Group id="language">
              <Item label={t("otherLanguage")} onSelect={run(() => router.push(homePath(other)))} />
            </Group>
          )}
        </Command.List>
        <div className="cmd-keys flex gap-4 border-t border-line px-4 py-2.5 font-mono text-xs text-muted">
          <span>↑↓ {t("hintNavigate")}</span>
          <span>↵ {t("hintOpen")}</span>
          <span>esc {t("hintClose")}</span>
        </div>
      </Command.Dialog>
    </>
  );
}

const noSubscribe = () => () => {};
const isNarrow = () => window.matchMedia(NARROW).matches;
function onNarrowChange(changed: () => void) {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
}

/** Saves the file instead of opening it (download attribute, and the attachment header for iOS). */
function downloadFile(href: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = "";
  document.body.append(a);
  a.click();
  a.remove();
}

type GroupId = "navigate" | "project" | "action" | "link" | "language";
// each item knows its group's names (the shown one, its plural and the English id), to be found by them
const GroupContext = createContext<string[]>([]);

/** A titled block of the menu; typing its name ("projeto", "ação"...) lists only its items. */
function Group({ id, children }: { id: GroupId; children: ReactNode }) {
  const t = useTranslations("cmd");
  const name = t(`groups.${id}`);
  return (
    <Command.Group heading={name} className="cmd-group">
      <GroupContext value={categoryKeywords(name, t(`groupsPlural.${id}`), id)}>{children}</GroupContext>
    </Command.Group>
  );
}

function Item({ label, keywords = [], onSelect }: { label: string; keywords?: string[]; onSelect: () => void }) {
  const category = use(GroupContext);
  return (
    // keywords without accents, so "curriculo" or "codigo" still find "currículo" and "código"
    <Command.Item value={label} keywords={[plain(label), ...keywords, ...category]} onSelect={onSelect} className="cmd-item flex cursor-pointer items-center rounded-xl px-3 py-2.5 text-[15px]">
      {label}
    </Command.Item>
  );
}
