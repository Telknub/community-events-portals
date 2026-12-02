import React, { useContext } from "react";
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

  if (secondsLeft <= 0) {
    portalService.send("GAME_OVER");
    return <></>;
  }

  return (
    <>
      <Label icon={SUNNYSIDE.icons.stopwatch} type={"info"}>
        {secondsToString(secondsLeft, { length: "full" })}
      </Label>
    </>
  );
};
