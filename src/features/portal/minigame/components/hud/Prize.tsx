import React, { useContext } from "react";
import { useSelector } from "@xstate/react";
import { SUNNYSIDE } from "assets/sunnyside";
import { Label } from "components/ui/Label";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { ITEM_DETAILS } from "features/game/types/images";
import type { InventoryItemName } from "features/game/types/game";
import { PortalContext } from "../../lib/PortalProvider";
import type { PortalMachineState } from "../../lib/Machine";
import { PORTAL_NAME } from "../../constants";

const _tiers = (state: PortalMachineState) =>
  state.context.state?.minigames.prizes[PORTAL_NAME]?.tiers;
const _score = (state: PortalMachineState) => state.context.score;

export const Prize: React.FC = () => {
  const { portalService } = useContext(PortalContext);
  const { t } = useAppTranslation();

  const tiers = useSelector(
    portalService,
    _tiers,
    (prev, next) => JSON.stringify(prev) === JSON.stringify(next),
  );
  const score = useSelector(portalService, _score);

  if (!tiers?.length) return null;

  return (
    <div className="flex flex-col items-start gap-1">
      {tiers.flatMap((tier) =>
        Object.entries(tier.items).map(([itemName, amount]) => {
          const isReached = score >= tier.score;

          return (
            <Label
              key={`${tier.score}-${itemName}`}
              icon={
                isReached
                  ? SUNNYSIDE.icons.confirm
                  : ITEM_DETAILS[itemName as InventoryItemName]?.image
              }
              type={isReached ? "success" : "warning"}
            >
              {t("minigame.prizeTier", {
                score: tier.score,
                amount,
                itemName,
              })}
            </Label>
          );
        }),
      )}
    </div>
  );
};
