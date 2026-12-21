import React, { useEffect, useSyncExternalStore } from "react";
import { SUNNYSIDE } from "assets/sunnyside";
import { PIXEL_SCALE } from "features/game/lib/constants";
import { isTouchDevice } from "features/world/lib/device";
import {
  getArrowSpacing,
  getMobileControlMode,
  heldArrows,
  subscribeMobileControlMode,
} from "../../lib/MobileControls";

import whiteButton from "public/world/portal/images/christmas_button_white.webp";

type Side = "left" | "right";

/** One held arrow: walks while the finger stays down, even if it slides off the button */
const HoldArrow: React.FC<{ side: Side }> = ({ side }) => {
  const hold = (held: boolean) => () => {
    heldArrows[side] = held;
  };

  return (
    <div
      className="touch-none select-none"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        heldArrows[side] = true;
      }}
      onPointerUp={hold(false)}
      onPointerCancel={hold(false)}
      onLostPointerCapture={hold(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        className="w-16 h-14 flex items-center justify-center active:scale-95 active:brightness-90 transition-transform"
        style={{
          borderImage: `url(${whiteButton}) 3 3 4 3 fill`,
          borderStyle: "solid",
          borderWidth: "8px 8px 10px 8px",
          imageRendering: "pixelated",
        }}
      >
        <img
          src={
            side === "left"
              ? SUNNYSIDE.icons.arrow_left
              : SUNNYSIDE.icons.arrow_right
          }
          className="w-7 h-7 object-contain pointer-events-none"
        />
      </div>
    </div>
  );
};

/** Left/right buttons that replace the joystick on touch screens (see the Controls tab) */
export const MoveButtons: React.FC = () => {
  const mode = useSyncExternalStore(
    subscribeMobileControlMode,
    getMobileControlMode,
  );
  const spacing = useSyncExternalStore(
    subscribeMobileControlMode,
    getArrowSpacing,
  );
  const show = isTouchDevice() && mode === "arrows";

  // let go of both arrows when the buttons go away
  useEffect(() => {
    if (show) return;
    heldArrows.left = false;
    heldArrows.right = false;
  }, [show]);

  if (!show) return null;

  return (
    <div
      className="absolute left-1/2 -translate-x-1/2 flex flex-row"
      style={{
        bottom: `${PIXEL_SCALE * 20}px`,
        gap: `${PIXEL_SCALE * (spacing === "wide" ? 24 : 4)}px`,
      }}
    >
      <HoldArrow side="left" />
      <HoldArrow side="right" />
    </div>
  );
};
