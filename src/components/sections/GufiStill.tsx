/**
 * The footer's Gufi without 3D (phones, no WebGL, Save-Data): a still render of the live one, his
 * upper half looking up at the dock and a little of his body below it (a 4:3 render: on phones the
 * stage shows more of him, footer.css; elsewhere it cuts him under his eyes). He blinks like the live one: for the blink, a patch of fur
 * with his eyes shut goes over the picture, with two flat ovals on top that squash into the slits
 * (transform only, footer.css), so the lids move instead of two pictures swapping.
 */
/* eslint-disable @next/next/no-img-element -- static export: next/image has no optimizer here */
export function GufiStill() {
  return (
    <div className="gufi-still" aria-hidden="true">
      <img src="/gufi/still.webp" alt="" width={1128} height={846} className="gufi-render" loading="lazy" decoding="async" />
      <span className="gufi-lids">
        <img src="/gufi/blink.webp" alt="" className="gufi-blink" loading="lazy" decoding="async" />
        <span className="gufi-eye gufi-eye-left">
          <span />
        </span>
        <span className="gufi-eye gufi-eye-right">
          <span />
        </span>
      </span>
    </div>
  );
}
