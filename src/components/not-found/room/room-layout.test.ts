import { describe, expect, it } from "vitest";
import { MIN_FRAME, overlaps, planRoom, type Box } from "./room-layout";

// boxes measured on the page (text: the 404's top to the home button's bottom; Bobby in his corner)
const desktop = { W: 1440, H: 900, phone: false, text: { l: 424, r: 1016, t: 223, b: 640 }, bobby: { l: 1050, r: 1290, t: 590, b: 830 } };
const tablet = { W: 768, H: 1024, phone: false, text: { l: 104, r: 664, t: 230, b: 640 }, bobby: { l: 444, r: 624, t: 774, b: 954 } };
const phone390 = { W: 390, H: 844, phone: true, text: { l: 33, r: 357, t: 163, b: 470 }, bobby: { l: 138, r: 318, t: 642, b: 822 } };
const phone360short = { W: 360, H: 620, phone: true, text: { l: 30, r: 330, t: 70, b: 355 }, bobby: { l: 108, r: 288, t: 418, b: 598 } };

const landscape = { W: 844, H: 340, phone: false, text: { l: 292, r: 552, t: 48, b: 268 }, bobby: { l: 598, r: 714, t: 214, b: 330 } };

const frameBox = (f: { x: number; y: number; w: number }): Box => ({ l: f.x - f.w / 2, r: f.x + f.w / 2, t: f.y - f.w * 0.4, b: f.y + f.w * 0.4 });

describe("planRoom", () => {
  it("hangs two pictures either side of the text on a desktop, clear of it, and shows the lamp", () => {
    const plan = planRoom(desktop);
    expect(plan.frames.map((f) => f.which)).toEqual([0, 1]);
    for (const f of plan.frames) {
      expect(overlaps(frameBox(f), desktop.text)).toBe(false);
      expect(frameBox(f).l).toBeGreaterThanOrEqual(0);
      expect(frameBox(f).r).toBeLessThanOrEqual(desktop.W);
    }
    expect(plan.lamp.shown).toBe(true);
    // the bowl with its spilled tokens, the bag at its natural size
    expect(plan.bowl.half).toBeNull();
    expect(plan.bag?.h).toBeNull();
  });

  it("puts the rug under Bobby, wider than him", () => {
    const plan = planRoom(desktop);
    expect(plan.bed.x).toBe(1170);
    expect(plan.bed.w).toBeCloseTo(278.4);
    // the rug shows all around it
    expect(plan.bed.rug * 2).toBeGreaterThan(plan.bed.w * 1.2);
  });

  it("on a tablet sets the bag and the bowl side by side left of Bobby, and one picture above the 404", () => {
    const plan = planRoom(tablet);
    expect(plan.bag?.x).toBeCloseTo(76.8);
    expect(plan.bag).toMatchObject({ y: 988, h: 130 });
    expect(plan.bowl.x).toBeGreaterThan(plan.bag!.x);
    expect(plan.bowl.x + plan.bowl.half!).toBeLessThan(tablet.bobby.l);
    expect(plan.frames).toHaveLength(1);
    expect(frameBox(plan.frames[0]).b).toBeLessThanOrEqual(tablet.text.t);
  });

  it("on a phone hangs one picture between the logo and the 404, and keeps the bowl left of Bobby", () => {
    const plan = planRoom(phone390);
    expect(plan.frames).toHaveLength(1);
    const f = frameBox(plan.frames[0]);
    expect(f.t).toBeGreaterThanOrEqual(56);
    expect(f.b).toBeLessThanOrEqual(phone390.text.t - 20);
    expect(plan.bowl.x + plan.bowl.half!).toBeLessThan(phone390.bobby.l);
    // the band between the button and Bobby takes the bag, no taller than the band
    expect(plan.bag?.h).toBeLessThanOrEqual(120);
    expect(plan.bag!.y).toBeLessThan(phone390.bobby.t + 180 * 0.08);
  });

  it("on the narrowest phone keeps the bowl big enough to read, whole on the page", () => {
    const { bowl } = planRoom({ W: 320, H: 568, phone: true, text: { l: 20, r: 300, t: 70, b: 330 }, bobby: { l: 60, r: 240, t: 350, b: 530 } });
    expect(bowl.half).toBeGreaterThanOrEqual(14);
    expect(bowl.x - bowl.half!).toBeGreaterThanOrEqual(0);
  });

  it("on a short phone leaves the picture, the bag and the lamp out rather than stack them", () => {
    const plan = planRoom(phone360short);
    expect(plan.frames).toEqual([]);
    expect(plan.bag).toBeNull();
    expect(plan.lamp.shown).toBe(false);
  });

  it("caps the pouf's drawn width on a phone on its side only", () => {
    expect(planRoom(landscape).bed.max).toBeCloseTo(116 * 1.16 * 1.1);
    for (const box of [desktop, tablet, phone390]) expect(planRoom(box).bed.max).toBeNull();
  });

  it("on a phone on its side keeps the bag, the bowl and the pictures beside the text and off Bobby", () => {
    for (const box of [landscape, { ...landscape, W: 667, H: 330, phone: true, text: { l: 210, r: 457, t: 48, b: 262 }, bobby: { l: 432, r: 544, t: 208, b: 320 } }]) {
      const plan = planRoom(box);
      const bag = { l: plan.bag!.x - plan.bag!.h! * 0.4, r: plan.bag!.x + plan.bag!.h! * 0.4, t: plan.bag!.y - plan.bag!.h!, b: plan.bag!.y };
      const bowl = { l: plan.bowl.x - plan.bowl.half!, r: plan.bowl.x + plan.bowl.half!, t: plan.bowl.y - 30, b: plan.bowl.y + 20 };
      expect(bag.l).toBeGreaterThanOrEqual(0);
      expect(bowl.b).toBeLessThanOrEqual(box.H);
      expect(plan.frames).toHaveLength(2);
      for (const b of [bag, bowl, ...plan.frames.map(frameBox)]) {
        expect(overlaps(b, box.text)).toBe(false);
        expect(overlaps(b, box.bobby)).toBe(false);
      }
    }
  });

  it("never hangs a picture too small to read", () => {
    const plan = planRoom({ ...desktop, text: { ...desktop.text, l: 80, r: 1360 } });
    expect(plan.frames.every((f) => f.w >= MIN_FRAME)).toBe(true);
  });
});
