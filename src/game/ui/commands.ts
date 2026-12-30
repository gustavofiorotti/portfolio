/** What a key does (a word of the `game` messages), the keys by their code, and what else there is to know. */
export type Control = { does: string; keys?: string[]; marks?: Mark[]; how?: string };
/** The drawings on the buttons of a touch screen. */
export type Mark = "left" | "right" | "up" | "pause" | "sound";

/** Every key the game listens to. commands.test.ts holds it against the code. */
export const KEYBOARD: Control[] = [
  { does: "doRight", keys: ["ArrowLeft", "ArrowRight", "KeyA", "KeyD"] },
  { does: "jump", keys: ["Space", "ArrowUp", "KeyW"] },
  { does: "doHigher", how: "howHold" },
  { does: "doPush", how: "howPush" },
  { does: "doHurry", how: "howHurry" },
  { does: "back", keys: ["KeyR"] },
  { does: "doPause", keys: ["KeyP", "Escape"] },
  { does: "doSound", keys: ["KeyM"] },
  { does: "doChoose", keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"] },
  { does: "doConfirm", keys: ["Enter", "Space"] },
  { does: "leave", keys: ["Escape"], how: "howLeave" },
];

export const TOUCH: Control[] = [
  { does: "doRight", marks: ["left", "right"] },
  { does: "doTurn", how: "howSlide" },
  { does: "jump", marks: ["up"] },
  { does: "doHigher", how: "howHold" },
  { does: "doPush", how: "howPush" },
  { does: "doHurry", how: "howHurry" },
  { does: "pause", marks: ["pause"] },
  { does: "doSound", marks: ["sound"] },
  { does: "back", how: "howMenu" },
  { does: "leave", how: "howMenu" },
];
