"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import { BrandLogo } from "@/components/header/BrandLogo";
import type { Project } from "@/lib/projects";

/** An image that failed before hydration never fires React's onError: check it on mount too. */
export const isBroken = (img: HTMLImageElement | null) => !!img && img.complete && img.naturalWidth === 0;

/** What a missing file (a renamed asset, a 404) shows instead of an empty block: the project's name. */
function Fallback({ label, name, className = "" }: { label: string; name: string; className?: string }) {
  // the outer box takes the theme class (it sets display), the inner one centers the name
  return (
    <div role="img" aria-label={label} className={`h-full w-full ${className}`}>
      <div className="flex h-full w-full items-center justify-center p-10">
        <span className="line-clamp-2 text-center font-display text-[clamp(26px,5vw,40px)] font-semibold tracking-[-0.04em] text-muted wrap-anywhere">{name}</span>
      </div>
    </div>
  );
}

/** The card's picture: the site's own logo, one image, or one per theme; the name if one fails. */
export function ProjectMedia({ project, alt, name }: { project: Project; alt: string; name: string }) {
  // failures are kept per file: the hidden theme's image only loads (and can fail) once it shows
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const fail = useCallback((src: string) => setFailed((f) => (f.has(src) ? f : new Set(f).add(src))), []);
  const { image } = project;

  if (image.kind === "self") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4">
        {/* its own clock (8.6 s, started half a cycle in), so it never mirrors the header logo */}
        <BrandLogo size={76} cycle={8.6} phase={4.3} />
        <span className="flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 font-mono text-[15px] font-medium text-fg">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          gus.poke.site
        </span>
      </div>
    );
  }

  const fit = image.fit === "cover" ? "object-cover" : "object-contain";
  const label = alt || name;
  // the file's own size goes on the <img>; the box (aspect-video) still decides how it is drawn
  const picture = (src: string, theme = "") =>
    failed.has(src) ? (
      <Fallback key={src} label={label} name={name} className={theme} />
    ) : (
      <Image
        key={src}
        src={src}
        alt={alt}
        width={image.width}
        height={image.height}
        sizes="(max-width: 560px) 100vw, 560px"
        onError={() => fail(src)}
        ref={(img) => {
          if (isBroken(img)) fail(src);
        }}
        className={`${theme} absolute inset-0 h-full w-full ${fit}`}
      />
    );

  if (image.kind === "themed") return <>{[picture(image.light, "theme-light-only"), picture(image.dark, "theme-dark-only")]}</>;
  return picture(image.src);
}
