"use client";
import { useEffect, useState } from "react";
import { useMorphPath } from "@/components/ui/MorphIcon";

// ≡ (the header button that opened the menu) folds into ×; the middle bar shrinks to a dot
export const MENU = "M4 7 L20 7 M4 12 L20 12 M4 17 L14 17";
export const CLOSE = "M6 6 L18 18 M12 12 L12 12 M18 6 L6 18";
const OPEN_DELAY_MS = 90; // let the panel start to appear before the icon turns

/**
 * The menu panel's close button (touch only, see .cmd-close): it is born as the ≡ that opened
 * the menu and turns into ×, then back into ≡ while the panel fades out.
 */
export function MenuCloseButton({ open, label, onClose }: { open: boolean; label: string; onClose: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setArmed(true), OPEN_DELAY_MS);
    return () => clearTimeout(id);
  }, []);
  const active = armed && open;
  const d = useMorphPath(MENU, CLOSE, active, active ? 420 : 260);
  return (
    // first in the DOM so the dialog focuses it on open, not the search (the keyboard covered the
    // list and the locked page could not scroll to the last items); shown at the end of the row
    <button type="button" onClick={onClose} aria-label={label} className="cmd-close order-last -my-1.5 -mr-2 grid size-11 place-items-center rounded-full text-muted">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
      </svg>
    </button>
  );
}
