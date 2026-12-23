"use client";

import { useRef, useState, type PointerEvent } from "react";
import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { projectName, type Project } from "@/lib/projects";
import { MorphLink } from "@/components/ui/MorphLink";
import { ButtonLight } from "@/components/ui/ButtonLight";
import { ProjectMedia } from "./ProjectMedia";
import { useTouchTilt } from "./useTouchTilt";

// back-to-rest spring with a little overshoot, like the mockup's cubic-bezier(.34,1.56,.64,1)
const SPRING = { stiffness: 260, damping: 20, mass: 0.6 };
const HOVER_SHADOW = "0 34px 70px -34px var(--shadow-lift)";

/** Large project card: 3D tilt following the mouse, scale 1.025, image parallax and a one-shot sheen. */
export function ProjectCard({ project }: { project: Project }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const reduce = useReducedMotion();
  const [hover, setHover] = useState(false);
  const rotateX = useSpring(0, SPRING);
  const rotateY = useSpring(0, SPRING);
  const scale = useSpring(1, SPRING);
  const imgX = useTransform(rotateY, (v) => -v * 1.2);
  const imgY = useTransform(rotateX, (v) => v * 1.2);
  const card = useRef<HTMLElement>(null);
  const featured = useTouchTilt(card, { rotateX, rotateY, scale }, reduce);

  const key = `items.${project.id}` as const;
  const href = project.online ?? project.code;
  const note = t.has(`${key}.note`) ? t(`${key}.note`) : null;
  // an empty field is left out, so it never leaves a gap behind
  const period = t.has(`${key}.period`) ? t(`${key}.period`).trim() : "";
  const desc = t.has(`${key}.desc`) ? t(`${key}.desc`).trim() : "";
  const name = projectName(project, locale);

  function onMove(e: PointerEvent<HTMLElement>) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    rotateX.set(-py * 8);
    rotateY.set(px * 10);
    scale.set(1.025);
    setHover(true);
  }

  function onLeave() {
    rotateX.set(0);
    rotateY.set(0);
    scale.set(1);
    setHover(false);
  }

  return (
    <motion.article
      ref={card}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ rotateX, rotateY, scale, transformPerspective: 1100, boxShadow: hover || featured ? HOVER_SHADOW : "0 0 0 transparent" }}
      data-bobby-block
      className={`project-card ${featured ? "is-featured" : ""} relative isolate h-full cursor-pointer rounded-[28px] border border-line bg-surface transition-[box-shadow] duration-[450ms] will-change-transform has-[.project-stretch:focus-visible]:outline-2 has-[.project-stretch:focus-visible]:outline-offset-4 has-[.project-stretch:focus-visible]:outline-fg`}
    >
      <span className="project-sheen" aria-hidden="true" />
      <div className="flex h-full flex-col overflow-hidden rounded-[27px]">
        <div className="relative aspect-video overflow-hidden bg-card">
          <motion.div className="absolute -inset-3" style={{ x: imgX, y: imgY }}>
            <ProjectMedia project={project} alt={t(`${key}.alt`)} name={name} />
          </motion.div>
          {project.image.kind === "self" && (
            <span className="absolute top-4 left-4 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-on-accent">
              {t("youAreHere")}
            </span>
          )}
        </div>
        <div className="flex flex-col gap-3 px-[26px] pt-6 pb-[26px]">
          {/* the period sits beside the title while both fit and wraps below it otherwise: it is
              never cut. The title stops at 2 lines; the description at 4 when the grid has 2
              columns (one long text would stretch its neighbor in the row) and at 8 in a single
              column, where the approved texts must not be cut (Gustavo, 16/12); long words and URLs break instead of
              overflowing (wrap-anywhere, since break-words does not shrink a flex item) */}
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="m-0 line-clamp-2 min-w-0 font-display text-[26px] font-semibold tracking-[-0.03em] wrap-anywhere">
              <a
                href={href}
                target="_blank"
                rel="noopener"
                className="project-stretch outline-none"
                aria-label={t(project.online ? "ariaOnline" : "ariaCode", { name })}
              >
                {name}
              </a>
            </h3>
            {period && <span className="max-w-full font-mono text-xs text-muted wrap-anywhere">{period}</span>}
          </div>
          {desc && <p className="m-0 line-clamp-8 text-[15px] @min-[984px]/projects:line-clamp-4 leading-relaxed text-muted wrap-anywhere">{desc}</p>}
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label={t("stack")}>
            {project.tags.map((tag) => (
              <li key={tag} className="rounded-full border border-line px-2.5 py-1 text-xs text-muted">
                {tag}
              </li>
            ))}
          </ul>
          <div className="relative z-[4] mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold">
            {project.online && (
              <MorphLink href={project.online} morph="arrow" className="soft-btn flex h-11 items-center gap-1.5 rounded-full bg-fg px-3.5 text-bg sm:h-9">
                <ButtonLight />
                {t("seeOnline")}
              </MorphLink>
            )}
            {project.code && (
              <MorphLink href={project.code} morph="code" iconFirst className="soft-btn flex h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 sm:h-9">
                <ButtonLight border />
                {t("code")}
              </MorphLink>
            )}
            {note && <span className="ml-1 font-normal text-muted">{note}</span>}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
