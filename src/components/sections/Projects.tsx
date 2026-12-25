"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { filterProjects, projects, techs, toggleTech } from "@/lib/projects";
import { play } from "@/lib/sound";
import { ButtonLight } from "@/components/ui/ButtonLight";
import { ClearFiltersButton } from "./ClearFiltersButton";
import { ProjectCard } from "./ProjectCard";
import { ProjectCounter } from "./ProjectCounter";
import "./sections.css";

const ENTER = { opacity: 0, y: 18, scale: 0.97, filter: "blur(6px)" };
// drop the filter once shown so it does not keep a compositing layer on every card
const SHOWN = { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } };
const EASE = [0.2, 0.8, 0.2, 1] as const;

/** Projects: tech filters (multi-select, ALL logic), counter and the card grid. */
export function Projects() {
  const t = useTranslations("projects");
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState<string[]>([]);
  // bumps on every filter change so the cards remount and replay the staggered entry
  const [version, setVersion] = useState(0);
  const firstChip = useRef<HTMLButtonElement>(null);

  const shown = filterProjects(projects, selected);
  const filtering = selected.length > 0;

  function update(next: string[]) {
    // one notch per project in or out; one alone when the counter does not roll
    play("tick", reduce ? 1 : Math.abs(filterProjects(projects, next).length - shown.length));
    setSelected(next);
    setVersion((v) => v + 1);
  }

  // the clear buttons disappear once clicked: move focus to the first chip instead of <body>
  function clear() {
    update([]);
    firstChip.current?.focus();
  }

  const animateEntry = version > 0 && !reduce;

  return (
    <section id="projetos" className="mx-auto max-w-[1120px] px-6 pt-12 pb-24">
      <div className="reveal mb-6 flex flex-wrap items-end justify-between gap-4">
        <h2 className="m-0 font-display text-[clamp(44px,8vw,56px)] leading-none font-semibold tracking-[-0.045em]">{t("title")}</h2>
        <ProjectCounter shown={shown.length} total={projects.length} filtering={filtering} />
      </div>

      <div className="reveal mb-8 flex flex-wrap items-center gap-2" role="group" aria-label={t("filterLabel")}>
        {techs.map((tech, i) => {
          const on = selected.includes(tech);
          return (
            <button
              key={tech}
              ref={i === 0 ? firstChip : undefined}
              type="button"
              aria-pressed={on}
              onClick={() => update(toggleTech(selected, tech))}
              className={`soft-btn h-11 cursor-pointer rounded-full border-0 px-[15px] sm:h-9 text-sm font-medium ${on ? "bg-fg text-bg" : "bg-chip text-fg"}`}
            >
              <ButtonLight />
              {tech}
            </button>
          );
        })}
        {/* the empty state has its own button, so this one hides there (no duplicate) */}
        {filtering && shown.length > 0 && <ClearFiltersButton label={t("clearFilters")} onClear={clear} />}
      </div>

      {/* the grid is a named container: the cards clamp their description by its width, i.e. by
          how many columns it has (2 from 2 × 480 + 24 = 984px; see ProjectCard).
          It rises as one block, not card by card */}
      {shown.length > 0 ? (
        <div className="reveal @container/projects grid grid-cols-[repeat(auto-fill,minmax(min(100%,480px),1fr))] gap-6">
          {shown.map((project, i) => (
            // the entry animation lives on this wrapper, never on the card that tilts
            <motion.div
              key={`${version}-${project.id}`}
              initial={animateEntry ? ENTER : false}
              animate={SHOWN}
              transition={{ duration: 0.55, ease: EASE, delay: i * 0.06 }}
            >
              <ProjectCard project={project} />
            </motion.div>
          ))}
        </div>
      ) : (
        <motion.div
          key={`empty-${version}`}
          initial={reduce ? false : ENTER}
          animate={SHOWN}
          transition={{ duration: 0.55, ease: EASE }}
          className="rounded-[28px] border border-dashed border-line px-6 py-14 text-center text-muted"
        >
          <p className="m-0 mb-1.5 font-display text-xl font-semibold text-fg">{t("emptyTitle")}</p>
          <p className="m-0 mb-[18px] text-[15px]">{t("emptyText")}</p>
          <button
            type="button"
            onClick={clear}
            className="soft-btn h-11 cursor-pointer rounded-full border-0 bg-fg px-4 text-sm font-medium text-bg"
          >
            <ButtonLight />
            {t("clearFilters")}
          </button>
        </motion.div>
      )}
    </section>
  );
}
