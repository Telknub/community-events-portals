import React, { useContext, useEffect } from "react";

import { useSelector } from "@xstate/react";
import { Modal } from "components/ui/Modal";
import { Panel } from "components/ui/Panel";
import { Button } from "components/ui/Button";

import { PortalContext } from "./lib/PortalProvider";
import { Label } from "components/ui/Label";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import type { PortalMachineState } from "./lib/Machine";
import { Loading } from "features/auth/components";
import { changeFont } from "lib/utils/fonts";
import { getFont } from "../actions/loadPortal";
import { CONFIG } from "lib/config";
import { authorisePortal, claimPrize } from "../lib/portalUtil";
import { RulesPanel } from "./components/panels/RulesPanel";
import { FreePlay } from "./components/panels/FreePlay";
import { NoAttemptsPanel } from "./components/panels/NoAttemptsPanel";
import { RevivePanel } from "./components/panels/RevivePanel";
import { Hud } from "./components/hud/Hud";
import { Phaser } from "./Phaser";

const _sflBalance = (state: PortalMachineState) => state.context.state?.balance;
const _isError = (state: PortalMachineState) => state.matches("error");
const _isUnauthorised = (state: PortalMachineState) =>
  state.matches("unauthorised");
const _isLoading = (state: PortalMachineState) => state.matches("loading");
const _isNoAttempts = (state: PortalMachineState) =>
  state.matches("noAttempts");
const _isIntroduction = (state: PortalMachineState) =>
  state.matches("introduction");
const _isFreePlay = (state: PortalMachineState) => state.matches("freePlay");
const _isLoser = (state: PortalMachineState) => state.matches("loser");
const _isWinner = (state: PortalMachineState) => state.matches("winner");
const _isComplete = (state: PortalMachineState) => state.matches("complete");

/**
 * A Portal Example which demonstrates basic state management
 */
export const Portal: React.FC = () => {
  const { portalService } = useContext(PortalContext);
  const { t } = useAppTranslation();

  const sflBalance = useSelector(portalService, _sflBalance);
  const isError = useSelector(portalService, _isError);
  const isUnauthorised = useSelector(portalService, _isUnauthorised);
  const isLoading = useSelector(portalService, _isLoading);
  const isNoAttempts = useSelector(portalService, _isNoAttempts);
  const isIntroduction = useSelector(portalService, _isIntroduction);
  const isWinner = useSelector(portalService, _isWinner);
  const isLoser = useSelector(portalService, _isLoser);
  const isComplete = useSelector(portalService, _isComplete);
  const isFreePlay = useSelector(portalService, _isFreePlay);

  useEffect(() => {
    // The font picked in the game (?font=), sized for the player's language
    changeFont(getFont());
  }, []);

  useEffect(() => {
    // If a player tries to quit while playing, mark it as an attempt
    const handleBeforeUnload = () => {
      portalService.send({ type: "GAME_OVER" });
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    // clean up the event listener when component unmounts
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  if (isError) {
    return (
      <Modal show>
        <Panel>
          <div className="p-2">
            <Label type="danger">{t("error")}</Label>
            <span className="text-sm my-2">{t("error.wentWrong")}</span>
          </div>
          <Button onClick={() => portalService.send({ type: "RETRY" })}>
            {t("retry")}
          </Button>
        </Panel>
      </Modal>
    );
  }

  if (isUnauthorised) {
    return (
      <Modal show>
        <Panel>
          <div className="p-2">
            <Label type="danger">{t("error")}</Label>
            <span className="text-sm my-2">{t("session.expired")}</span>
          </div>
          <Button onClick={authorisePortal}>{t("welcome.login")}</Button>
        </Panel>
      </Modal>
    );
  }

  if (isLoading) {
    return (
      <Modal show>
        <Panel>
          <Loading />
          <span className="text-xs">
            {`${t("last.updated")}:${CONFIG.CLIENT_VERSION}`}
          </span>
        </Panel>
      </Modal>
    );
  }

  return (
    <div>
      {isNoAttempts && (
        <Modal show>
          <NoAttemptsPanel />
        </Modal>
      )}

      {isIntroduction && (
        <Modal show>
          <RulesPanel
            mode={"introduction"}
            showScore={false}
            showExitButton={true}
            confirmButtonText={t("minigame.start.ranked")}
            onConfirm={() => portalService.send({ type: "CONTINUE" })}
            trainingButtonText={t("minigame.start.training")}
            onTraining={() => portalService.send({ type: "CONTINUE_TRAINING" })}
            freePlayButtonText={t("minigame.normalMode")}
            onFreePlay={() =>
              portalService.send({ type: "CONTINUE_FREE_PLAY" })
            }
          />
        </Modal>
      )}

      {/* Free play: separate mode (own machine state, no map / global timer / lives) */}
      {isFreePlay && <FreePlay />}

      {isLoser && (
        <Modal show>
          <RulesPanel
            mode={"failed"}
            showScore={true}
            showExitButton={true}
            confirmButtonText={""}
            onConfirm={() => portalService.send({ type: "RETRY" })}
          />
        </Modal>
      )}

      {isWinner && (
        <Modal show>
          <RulesPanel
            mode={"success"}
            showScore={true}
            showExitButton={false}
            confirmButtonText={t("claim")}
            onConfirm={claimPrize}
          />
        </Modal>
      )}

      {isComplete && (
        <Modal show>
          <RulesPanel
            mode={"introduction"}
            showScore={true}
            showExitButton={true}
            confirmButtonText={""}
            onConfirm={() => portalService.send({ type: "RETRY" })}
          />
        </Modal>
      )}

      <RevivePanel />

      {sflBalance && (
        <>
          <Hud />
          <Phaser />
        </>
      )}
    </div>
  );
};
