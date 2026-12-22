"use client";
import { useEffect, useState } from "react";
import { HAPPY_MS } from "@/components/mascot/gufi-happy";
import { aboveGufi } from "./toast-place";

const TOAST_EVENT = "app-toast";
const TOAST_MS = 1900;

export function showToast(message: string) {
  window.dispatchEvent(new CustomEvent<string>(TOAST_EVENT, { detail: message }));
}

/**
 * One small message at the bottom of the screen, or just above the footer's Gufi while he is there
 * (so it never covers his face); announced to screen readers.
 */
export function ToastHost() {
  const [toast, setToast] = useState<{ message: string; top: number | null } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onToast = (e: Event) => {
      const stage = document.querySelector(".gufi-stage")?.getBoundingClientRect();
      const top = stage ? aboveGufi(stage, innerWidth, innerHeight) : null;
      setToast({ message: (e as CustomEvent<string>).detail, top: top === null ? null : top + scrollY });
      clearTimeout(timer);
      timer = setTimeout(() => setToast(null), top === null ? TOAST_MS : HAPPY_MS);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast);
      clearTimeout(timer);
    };
  }, []);
  const top = toast?.top ?? null;
  return (
    // above him it belongs to the page (absolute) and scrolls with him
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none inset-x-0 z-[60] flex justify-center ${top === null ? "fixed bottom-8" : "absolute"}`}
      style={top === null ? undefined : { top }}
    >
      {toast && (
        <span className="toast-in rounded-full bg-fg px-4 py-2.5 text-sm font-medium text-bg shadow-[0_12px_30px_-12px_var(--shadow-lift)]">
          {toast.message}
        </span>
      )}
    </div>
  );
}
