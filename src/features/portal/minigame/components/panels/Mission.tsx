import React, { useContext } from "react";

import { Button } from "components/ui/Button";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { useSelector } from "@xstate/react";
import { PortalContext } from "../../lib/PortalProvider";
import { Label } from "components/ui/Label";
import { Attempts } from "./Attempts";
import { getAttemptsLeft, isWithinRange } from "../../lib/Utils";
import { goHome } from "features/portal/lib/portalUtil";
import type { PortalMachineState } from "../../lib/Machine";
import {
  FREE_ATTEMPT_DAYS,
  INITIAL_DATE,
  INITIAL_DATE_LEADERBOARD,
  PORTAL_NAME,
} from "../../constants";
import { decodeToken } from "features/auth/actions/login";
import { getUrl } from "features/portal/actions/loadPortal";
// import { hasFeatureAccess } from "lib/flags";
// import { AchievementsList } from "./AchievementsList";

import { OuterPanel } from "components/ui/Panel";
import { Controls } from "./Controls";
import { Prize } from "./Prize";

interface Props {
  mode: "introduction" | "success" | "failed";
  showScore?: boolean;
  showExitButton: boolean;
  confirmButtonText: string;
  onConfirm: () => void;
  trainingButtonText?: string;
  onTraining?: () => void;
  freePlayButtonText?: string;
  onFreePlay?: () => void;
}

const _lastScore = (state: PortalMachineState) => state.context.lastScore;
const _minigame = (state: PortalMachineState) =>
  state.context.state?.minigames.games[PORTAL_NAME];
const _jwt = (state: PortalMachineState) => state.context.jwt;

export const Mission: React.FC<Props> = ({
  mode,
  showScore,
  showExitButton,
  confirmButtonText,
  onConfirm,
  trainingButtonText,
  onTraining,
  freePlayButtonText,
  onFreePlay,
}) => {
  const { t } = useAppTranslation();

  const { portalService } = useContext(PortalContext);

  const lastScore = useSelector(portalService, _lastScore);
  const minigame = useSelector(portalService, _minigame);
  const jwt = useSelector(portalService, _jwt);

  const farmId = !getUrl() ? 0 : decodeToken(jwt as string).farmId;
  const attemptsLeft = getAttemptsLeft(minigame, farmId);

  const dateKey = new Date().toISOString().slice(0, 10);
  const isRankedDisabled =
    dateKey >= INITIAL_DATE && dateKey < INITIAL_DATE_LEADERBOARD;
  // Ranked opens at 00:00 UTC, shown in the player's own time zone
  const rankedStart = new Date(
    `${INITIAL_DATE_LEADERBOARD}T00:00:00Z`,
  ).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });

  const [page, setPage] = React.useState<
    "main" | "achievements" | "guide" | "controls"
  >("main");

  const formattedLastScore = () => lastScore;
  const formattedBestToday = () => minigame?.history[dateKey]?.highscore;
  const formattedBestAllTime = () =>
    Object.entries(minigame?.history ?? {}).reduce((acc, [date, entry]) => {
      if (!isWithinRange(date)) return acc;
      return Math.max(acc, entry.highscore);
    }, 0);

  // const hasBetaAccess = state
  //   ? hasFeatureAccess(state, "")
  //   : false;

  return (
    <>
      {page === "main" && (
        <div className="px-2">
          <div>
            <div className="w-full relative flex justify-between gap-1 items-center pt-1">
              <Attempts attemptsLeft={attemptsLeft} />
            </div>

            <div className="w-full mt-1 mb-3 flex flex-col gap-2">
              <p>{t("minigame.intro.description1")}</p>
              <p>{t("minigame.intro.description2")}</p>
              <p className="text-xs">
                {t("minigame.intro.freeAttempts", { days: FREE_ATTEMPT_DAYS })}
              </p>
              {dateKey < INITIAL_DATE_LEADERBOARD && (
                <p className="text-xs">
                  {t("minigame.intro.rankedStart", { date: rankedStart })}
                </p>
              )}
            </div>

            <div className="w-full flex flex-col gap-1 mb-3">
              {showScore ? (
                <>
                  <OuterPanel className="w-full flex flex-col items-center">
                    <Label type="info">{t("leaderboard.score")}</Label>
                    <div>{formattedLastScore()}</div>
                  </OuterPanel>
                  <div className="flex gap-1">
                    <OuterPanel className="w-full flex flex-col items-center">
                      <Label type="default">{t("minigame.bestToday")}</Label>
                      <div>{formattedBestToday()}</div>
                    </OuterPanel>
                    <OuterPanel className="w-full flex flex-col items-center">
                      <Label type="default">{t("minigame.bestAllTime")}</Label>
                      <div>{formattedBestAllTime()}</div>
                    </OuterPanel>
                  </div>
                </>
              ) : (
                <div className="w-full">
                  <Prize />
                </div>
              )}
            </div>
          </div>

          {trainingButtonText ? (
            <div className="flex flex-col gap-1 mt-1">
              <div className="flex gap-1">
                {freePlayButtonText && (
                  <div className="relative w-full">
                    <Button
                      className="whitespace-nowrap capitalize"
                      onClick={onFreePlay}
                    >
                      {freePlayButtonText}
                    </Button>
                    <Label
                      type="info"
                      className="absolute -top-2 -right-1 z-10"
                    >
                      {t("minigame.new")}
                    </Label>
                  </div>
                )}
                {confirmButtonText && (
                  <div className="relative w-full">
                    <Button
                      className="whitespace-nowrap capitalize"
                      onClick={onConfirm}
                      disabled={isRankedDisabled}
                    >
                      {confirmButtonText}
                    </Button>
                    <Label
                      type="info"
                      className="absolute -top-2 -right-1 z-10"
                    >
                      {t("minigame.new")}
                    </Label>
                  </div>
                )}
              </div>
              <Button
                className="whitespace-nowrap capitalize"
                onClick={onTraining}
              >
                {trainingButtonText}
              </Button>
              {showExitButton && (
                <Button
                  className="whitespace-nowrap capitalize"
                  onClick={goHome}
                >
                  {t("exit")}
                </Button>
              )}
            </div>
          ) : (
            <div className="flex mt-1 space-x-1">
              {showExitButton && (
                <Button
                  className="whitespace-nowrap capitalize"
                  onClick={goHome}
                >
                  {t("exit")}
                </Button>
              )}
              {confirmButtonText && (
                <Button
                  className="whitespace-nowrap capitalize"
                  onClick={onConfirm}
                >
                  {confirmButtonText}
                </Button>
              )}
            </div>
          )}
        </div>
      )}
      {/* {page === "achievements" && (
        <AchievementsList onBack={() => setPage("main")} />
      )} */}
      {page === "controls" && <Controls onBack={() => setPage("main")} />}
    </>
  );
};
