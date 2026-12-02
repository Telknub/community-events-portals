import React, { useContext } from "react";

import { SUNNYSIDE } from "assets/sunnyside";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { OuterPanel } from "components/ui/Panel";
import { Label } from "components/ui/Label";
import type { PortalMachineState } from "../../lib/Machine";
import { useSelector } from "@xstate/react";
import { PortalContext } from "../../lib/PortalProvider";
import { secondsToString } from "lib/utils/time";
import { useNow } from "lib/utils/hooks/useNow";
import { ITEM_DETAILS } from "features/game/types/images";
import type { InventoryItemName } from "features/game/types/game";
import { PORTAL_NAME, PORTAL_TOKEN } from "../../constants";

import tokenIcon from "assets/icons/holidays_token_2025.webp";

const _prize = (state: PortalMachineState) => {
  return state.context.state?.minigames.prizes[PORTAL_NAME];
};

export const Prize: React.FC = () => {
  const { portalService } = useContext(PortalContext);
  const { t } = useAppTranslation();

  const prize = useSelector(
    portalService,
    _prize,
    (prev, next) => JSON.stringify(prev) === JSON.stringify(next),
  );

  const now = useNow({ live: true, intervalMs: 1000, autoEndAt: prize?.endAt });

  if (!prize) {
    return (
      <OuterPanel>
        <div className="px-1">
          <Label type="danger" icon={SUNNYSIDE.icons.sad}>
            {t("minigame.noPrizesAvailable")}
          </Label>
        </div>
      </OuterPanel>
    );
  }

  const secondsLeft = (prize.endAt - now) / 1000;

  return (
    <OuterPanel>
      <div className="px-1">
        <span className="text-xs mb-2">
          {t("minigame.portal.missionObjectives", {
            targetScore: prize.score,
          })}
        </span>
        <div className="flex justify-between mt-2 flex-wrap gap-1">
          <Label type="info" icon={SUNNYSIDE.icons.stopwatch}>
            {secondsToString(secondsLeft, { length: "medium" })}
          </Label>
          <div className="flex flex-wrap items-center gap-1">
            {prize.tiers?.length
              ? prize.tiers.flatMap((tier) =>
                  Object.entries(tier.items).map(([itemName, amount]) => (
                    <Label
                      key={`${tier.score}-${itemName}`}
                      icon={ITEM_DETAILS[itemName as InventoryItemName]?.image}
                      type="warning"
                    >
                      {t("minigame.prizeTier", {
                        score: tier.score,
                        amount,
                        itemName,
                      })}
                    </Label>
                  )),
                )
              : !!prize.items[PORTAL_TOKEN] && (
                  <Label icon={tokenIcon} type="warning">
                    {t("minigame.eventToken", {
                      token: prize.items[PORTAL_TOKEN],
                    })}
                  </Label>
                )}
          </div>
        </div>
      </div>
    </OuterPanel>
  );
};
