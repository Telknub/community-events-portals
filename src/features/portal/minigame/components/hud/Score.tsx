import React, { useContext } from "react";
import { useSelector } from "@xstate/react";
import { PortalContext } from "../../lib/PortalProvider";
import type { PortalMachineState } from "../../lib/Machine";
import { useAppTranslation } from "lib/i18n/useAppTranslations";

const _score = (state: PortalMachineState) => state.context.score;

export const Score: React.FC = () => {
  const { t } = useAppTranslation();

  const { portalService } = useContext(PortalContext);

  const score = useSelector(portalService, _score);

  return (
    <>
      <div className="bg-blue-800 bg-opacity-80 text-white flex flex-col text-shadow border-t-4 rounded-md min-w-[90px] w-fit p-2">
        <span className="text-xs">{t("minigame.scoreTitle")}</span>
        <div className="flex gap-5 items-center">
          <span className="text-lg">{Math.round(score)}</span>
        </div>
      </div>
    </>
  );
};
