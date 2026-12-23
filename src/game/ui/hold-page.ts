/**
 * Keeps the page under the game out of reach: no Tab, no search, no scroll. Everything beside `root`
 * and its ancestors turns inert, and ⌘K / Ctrl K never gets to the menu. Returns the way back.
 */
export function holdPage(root: HTMLElement): () => void {
  const html = document.documentElement;
  const overflow = html.style.overflow;
  html.style.overflow = "hidden";
  const held: Element[] = [];
  for (let el: Element = root; el !== document.body && el.parentElement; el = el.parentElement) {
    for (const other of el.parentElement.children) {
      if (other === el || other.hasAttribute("inert")) continue;
      other.setAttribute("inert", "");
      held.push(other);
    }
  }
  const onKey = (e: KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "k") return;
    e.preventDefault();
    e.stopPropagation();
  };
  window.addEventListener("keydown", onKey, true);
  return () => {
    window.removeEventListener("keydown", onKey, true);
    held.forEach((el) => el.removeAttribute("inert"));
    html.style.overflow = overflow;
  };
}
