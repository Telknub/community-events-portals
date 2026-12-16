import React, { useContext, useEffect } from "react";
import { useSelector } from "@xstate/react";

import { PortalContext } from "../../lib/PortalProvider";
import { SUNNYSIDE } from "assets/sunnyside";
import { useNow } from "lib/utils/hooks/useNow";
import { Label } from "components/ui/Label";
import type { PortalMachineState } from "../../lib/Machine";
import { secondsToString } from "lib/utils/time";
import { GAME_SECONDS } from "../../constants";

const _endAt = (state: PortalMachineState) => state.context.endAt;
const _revivePausedAt = (state: PortalMachineState) =>
  state.context.revivePausedAt;

export const Timer: React.FC = () => {
  const now = useNow({ live: true, intervalMs: 100 });

  const { portalService } = useContext(PortalContext);
  const endAt = useSelector(portalService, _endAt);
  const revivePausedAt = useSelector(portalService, _revivePausedAt);

  const secondsLeft = !endAt
    ? GAME_SECONDS
    : Math.max(endAt - (revivePausedAt ?? now), 0) / 1000;

  const isTimeUp = secondsLeft <= 0;

  // Side effect outside render. The Timer can be mounted twice (HUD + puzzle bar);
  // the second GAME_OVER is ignored because the machine has already left "playing".
  useEffect(() => {
    if (isTimeUp) portalService.send({ type: "GAME_OVER" });
  }, [isTimeUp, portalService]);

  if (isTimeUp) return null;

  return (
    <>
      <Label icon={SUNNYSIDE.icons.stopwatch} type={"info"}>
        {secondsToString(secondsLeft, { length: "full" })}
      </Label>
    </>
  );
};
