"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { MorphIcon } from "@/components/ui/MorphIcon";
import { MorphLink } from "@/components/ui/MorphLink";
import { ButtonLight } from "@/components/ui/ButtonLight";
import { CHECK, DOWNLOAD } from "./resume-icons";

const SAVED_MS = 2200; // how long the ✓ stays before the arrow comes back

/**
 * The preview's actions: "Abrir em nova aba" with the arrow of "Ver online" (↗ stretches into →
 * on hover or keyboard focus) and "Baixar", whose arrow turns into ✓ once clicked.
 */
export function ResumeActions({ url, download }: { url: string; download: string }) {
  const t = useTranslations("resume");
  const [saved, setSaved] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const markSaved = () => {
    setSaved(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaved(false), SAVED_MS);
  };
  return (
    <div className="resume-actions">
      <MorphLink href={url} morph="arrow" iconFirst iconSize={16} iconStroke={2} className="btn btn-ghost resume-action">
        <ButtonLight border />
        {t("openNewTab")}
      </MorphLink>
      <a href={download} download onClick={markSaved} className="btn btn-solid resume-action resume-action-solid">
        <ButtonLight border />
        <MorphIcon from={DOWNLOAD} to={CHECK} active={saved} size={16} strokeWidth={2} />
        {t("download")}
      </a>
    </div>
  );
}
