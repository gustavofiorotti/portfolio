"use client";
import { useEffect, useState } from "react";
import { useMorphPath } from "@/components/ui/MorphIcon";
import { MENU, MENU_CLOSE } from "@/components/ui/morph-icons";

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
  const d = useMorphPath(MENU, MENU_CLOSE, active, active ? 420 : 260);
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
