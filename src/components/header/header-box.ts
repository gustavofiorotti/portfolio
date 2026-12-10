/**
 * The header pill tightens once the page scrolls. It is sticky, so it keeps a place in the flow:
 * if its height changed, everything below would jump (layout shift) every time the visitor
 * crosses the top of the page. The bottom margin gives back exactly what the vertical padding
 * takes away, at every breakpoint, so the in-flow height never changes; both ride the same
 * transition, so the sum holds on every frame too.
 */
export const HEADER_BOX = {
  top: "max-w-[1120px] py-2 pr-2 pl-2.5 mb-0 sm:py-2.5 sm:pr-2.5 sm:pl-4 sm:mb-0",
  scrolled: "max-w-[1040px] py-1.5 pr-1.5 pl-2 mb-1 sm:pl-3 sm:py-1.5 sm:mb-2",
} as const;

export const headerBox = (scrolled: boolean) => (scrolled ? HEADER_BOX.scrolled : HEADER_BOX.top);
