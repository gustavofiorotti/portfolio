// Shapes for morphing icons used by single components; each group shares the same commands, so
// the numbers can be interpolated (see MorphIcon's lerpPath).

// ≡ (the header button that opened the menu) folds into ×; the middle bar shrinks to a dot
export const MENU = "M4 7 L20 7 M4 12 L20 12 M4 17 L14 17";
export const MENU_CLOSE = "M6 6 L18 18 M12 12 L12 12 M18 6 L6 18";

// × written as curves (two straight ones) so it shares the commands of ↺ "start over"
export const CROSS = "M6 6 C7 7 8 8 9 9 C10 10 11 11 12 12 C13 13 14 14 15 15 C16 16 17 17 18 18 M18 6 L12 12 L6 18";
// the × collapsed into its centre: it draws itself out of this point when the button appears
export const DOT = CROSS.replace(/-?\d*\.?\d+/g, "12");
export const RESTART = "M4 12 C4 16.42 7.58 20 12 20 C16.42 20 20 16.42 20 12 C20 7.58 16.42 4 12 4 C9.5 4 6.5 5.5 4.6 8.2 M4.6 3.4 L4.6 8.2 L9.4 8.2";

// beside the speaker: × (its strokes written as curves) opens into the two waves
export const SPEAKER_OFF = "M16 9.8 C17.5 11.3 19 12.8 20.5 14.3 M20.5 9.8 C19 11.3 17.5 12.8 16 14.3";
export const SPEAKER_ON = "M15.5 9 C17.31 10.59 17.31 13.41 15.5 15 M18.2 6.3 C21.38 9.43 21.38 14.57 18.2 17.7";
