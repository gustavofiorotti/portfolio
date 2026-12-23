import { ground, wall, type Stretch } from "./stretch";

export const corner: Stretch = {
  width: 16,
  section: { id: "bobby-corner", theme: "bobby-corner", camera: { height: 6.5, offsetY: 1.4 } },
  solids: [ground(0, 17), wall(16, 17, 10)],
};
