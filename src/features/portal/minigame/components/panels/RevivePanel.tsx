import React, { useContext, useState } from "react";
import { useSelector } from "@xstate/react";
import Decimal from "decimal.js-light";

import { Modal } from "components/ui/Modal";
import { ModalOverlay } from "components/ui/ModalOverlay";
import { Panel } from "components/ui/Panel";
import { Button } from "components/ui/Button";
import { Label } from "components/ui/Label";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { SUNNYSIDE } from "assets/sunnyside";
import flowerIcon from "assets/icons/flower_token.webp";
import { purchase } from "features/portal/lib/portalUtil";

import { PortalContext } from "../../lib/PortalProvider";
import { getRevivedScore, type PortalMachineState } from "../../lib/Machine";
import {
  PANEL_NPC_WEARABLES,
  REVIVE_FLOWER_COST,
  REVIVE_MAX_PER_RUN,
  REVIVE_SCORE_MULTIPLIER,
} from "../../constants";

const _pendingRevive = (state: PortalMachineState) =>
  state.context.pendingRevive;
const _revivesUsed = (state: PortalMachineState) => state.context.revivesUsed;
const _score = (state: PortalMachineState) => state.context.score;
const _sflBalance = (state: PortalMachineState) => state.context.state?.balance;

export const RevivePanel: React.FC = () => {
  const { portalService } = useContext(PortalContext);
  const { t } = useAppTranslation();
  const [showConfirm, setShowConfirm] = useState(false);

  const pendingRevive = useSelector(portalService, _pendingRevive);
  const revivesUsed = useSelector(portalService, _revivesUsed);
  const score = useSelector(portalService, _score);
  const sflBalance = useSelector(portalService, _sflBalance);

  const isLastRevive = revivesUsed + 1 >= REVIVE_MAX_PER_RUN;

  const closeConfirm = () => setShowConfirm(false);

  return (
    <Modal show={pendingRevive} backdrop="static" onHide={closeConfirm}>
      <Panel bumpkinParts={PANEL_NPC_WEARABLES}>
        <div className="relative">
          <div className="p-2 flex flex-col gap-2">
            <div className="flex justify-between items-center gap-1">
              <div className="flex items-center gap-3">
                <Label type="danger">{t("minigame.reviveTitle")}</Label>
                <Label type="default" icon={SUNNYSIDE.icons.heart}>
                  {`${revivesUsed}/${REVIVE_MAX_PER_RUN}`}
                </Label>
              </div>
              <Label type="default" icon={flowerIcon}>
                {(sflBalance ?? new Decimal(0))
                  .toDecimalPlaces(4, Decimal.ROUND_DOWN)
                  .toFixed()}
              </Label>
            </div>
            <span className="text-sm">{t("minigame.reviveDescription")}</span>
            <Label type="warning">
              <span>
                {t("minigame.reviveScoreWarning", {
                  percent: Math.round(REVIVE_SCORE_MULTIPLIER * 100),
                })}
                {" ("}
                <span className="line-through">{score}</span>{" "}
                {getRevivedScore(score)}
                {")"}
              </span>
            </Label>
            {isLastRevive && (
              <Label type="warning">{t("minigame.reviveLastRetry")}</Label>
            )}
          </div>
          <div className="flex gap-1">
            <Button onClick={() => portalService.send({ type: "GAME_OVER" })}>
              {`${t("exit")} ${t("minigame.reviveExitScore", { score })}`}
            </Button>
            <Button
              disabled={sflBalance?.lt(REVIVE_FLOWER_COST)}
              onClick={() => setShowConfirm(true)}
            >
              {t("minigame.reviveRetry", { cost: REVIVE_FLOWER_COST })}
            </Button>
          </div>
          <ModalOverlay show={showConfirm} onBackdropClick={closeConfirm}>
            <Panel>
              <p className="text-sm p-2">
                {t("minigame.reviveConfirmation", { cost: REVIVE_FLOWER_COST })}
              </p>
              <div className="flex gap-1">
                <Button onClick={closeConfirm}>{t("no")}</Button>
                <Button
                  onClick={() => {
                    closeConfirm();
                    purchase({ sfl: REVIVE_FLOWER_COST, items: {} });
                  }}
                >
                  {t("yes")}
                </Button>
              </div>
            </Panel>
          </ModalOverlay>
        </div>
      </Panel>
    </Modal>
  );
};
