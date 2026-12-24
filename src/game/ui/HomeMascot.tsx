"use client";
import { MascotStage } from "@/components/mascot/MascotStage";
import { useTheme } from "@/lib/theme-client";
import { useGameOpen } from "./game-open";

/** Only the look of the wall switch, so it is already on the page when the light comes back to it. */
function SwitchInPlace() {
  const dark = useTheme() === "dark";
  return (
    <div className="mascot-stage is-waiting" aria-hidden="true">
      <span className="mascot-switch">
        <span className="mascot-well">
          <span className="mascot-rocker" data-on={dark}>
            <span className="mascot-half mascot-half-top" />
            <span className="mascot-half mascot-half-bottom" />
          </span>
        </span>
      </span>
    </div>
  );
}

/** Bobby's 3D leaves while the game covers the page: two scenes at once would halve the frame rate. */
export function HomeMascot() {
  return useGameOpen() ? <SwitchInPlace /> : <MascotStage />;
}
