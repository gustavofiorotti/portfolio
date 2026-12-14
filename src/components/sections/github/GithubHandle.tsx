import type { CSSProperties } from "react";
import "./github-handle.css";

const HOST = "github.com/";

/**
 * The profile link, "@user ↗". On hover or keyboard focus the handle morphs into the address it
 * opens: the "@" blurs away, "github.com/" writes itself in letter by letter and the user name,
 * which both share, slides over to make room instead of being redrawn. Pure CSS (the font is
 * monospace, so both prefixes have exact widths in ch); screen readers keep reading "@user".
 */
export function GithubHandle({ href, user }: { href: string; user: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      // the whole morphed text ("github.com/user ↗"), reserved so hovering never rewraps the row
      style={{ "--gh-full": `${HOST.length + user.length + 2}ch` } as CSSProperties}
      className="gh-handle inline-block py-3 font-mono text-[13px] font-medium text-muted underline decoration-line underline-offset-[3px] transition-colors hover:text-fg"
    >
      <span className="gh-handle-prefix">
        <span className="gh-handle-at">@</span>
        <span className="gh-handle-host" aria-hidden="true">
          {[...HOST].map((c, i) => (
            <span key={i} style={{ "--i": i } as CSSProperties}>
              {c}
            </span>
          ))}
        </span>
      </span>
      {user} ↗
    </a>
  );
}
