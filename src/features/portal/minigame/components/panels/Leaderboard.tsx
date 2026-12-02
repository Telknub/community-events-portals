import React, { useContext, useState } from "react";
import { Button } from "components/ui/Button";
import { ButtonPanel } from "components/ui/Panel";
import { PortalLeaderboard } from "features/world/ui/portals/PortalLeaderboard";
import type { PortalMachineState } from "../../lib/Machine";
import { PortalContext } from "../../lib/PortalProvider";
import { decodeToken } from "features/auth/actions/login";
import { useSelector } from "@xstate/react";
import {
  BANNED_FARM_IDS,
  FINAL_DATE_LEADERBOARD,
  INITIAL_DATE,
  INITIAL_DATE_LEADERBOARD,
  PORTAL_NAME,
} from "../../constants";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { Label } from "components/ui/Label";
import { TextInput } from "components/ui/TextInput";

const _jwt = (state: PortalMachineState) => state.context.jwt;

type LeaderboardMode = "accumulate" | "highscore";

const getCurrentUtcDateString = () => new Date().toISOString().substring(0, 10);

const toUtcDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, day));
};

const toDisplayDate = (value: string) => {
  const [year, month, day] = value.split("-");

  return `${day}/${month}/${year}`;
};

export const Leaderboard: React.FC = () => {
  const { t } = useAppTranslation();
  const { portalService } = useContext(PortalContext);

  const jwt = useSelector(portalService, _jwt);

  const farmId = jwt ? decodeToken(jwt as string)?.farmId : 0;
  const today = getCurrentUtcDateString();
  const hasAccumulatorStarted = today >= INITIAL_DATE_LEADERBOARD;

  const [mode, setMode] = useState<LeaderboardMode>(() =>
    hasAccumulatorStarted ? "accumulate" : "highscore",
  );
  const [startDateInput, setStartDateInput] = useState(INITIAL_DATE);
  const [endDateInput, setEndDateInput] = useState(() => today);
  const [appliedStartDate, setAppliedStartDate] = useState(INITIAL_DATE);
  const [appliedEndDate, setAppliedEndDate] = useState(() => today);

  const hasCompleteDateRange = Boolean(startDateInput && endDateInput);
  const hasDatesOutsideRange =
    !!startDateInput &&
    !!endDateInput &&
    (startDateInput < INITIAL_DATE ||
      startDateInput > today ||
      endDateInput < INITIAL_DATE ||
      endDateInput > today);
  const hasStartDateAfterEndDate =
    !!startDateInput && !!endDateInput && startDateInput > endDateInput;
  const isHighScoreRangeValid =
    hasCompleteDateRange && !hasDatesOutsideRange && !hasStartDateAfterEndDate;

  const minDateLabel = toDisplayDate(INITIAL_DATE);
  const maxDateLabel = toDisplayDate(today);

  let validationMessage: string | undefined;

  if (!hasCompleteDateRange) {
    validationMessage = t("minigame.leaderboard.validation.required", {
      min: minDateLabel,
      max: maxDateLabel,
    });
  } else if (hasStartDateAfterEndDate) {
    validationMessage = t("minigame.leaderboard.validation.order", {
      min: minDateLabel,
      max: maxDateLabel,
    });
  } else if (hasDatesOutsideRange) {
    validationMessage = t("minigame.leaderboard.validation.bounds", {
      min: minDateLabel,
      max: maxDateLabel,
    });
  }

  const handleApplyHighScoreRange = () => {
    if (!isHighScoreRangeValid) return;

    setAppliedStartDate(startDateInput);
    setAppliedEndDate(endDateInput);
  };

  return (
    <div className="flex flex-col gap-2 overflow-y-auto scrollable max-h-[75vh]">
      <div className="flex flex-col gap-2 px-2 pt-2">
        <div className="grid grid-cols-2 gap-1">
          <Label type="default" className="w-full text-xs text-left">
            {t("minigame.competition.startDate", {
              date: toDisplayDate(INITIAL_DATE_LEADERBOARD),
            })}
          </Label>
          <Label type="default" className="w-full text-xs text-right">
            {t("minigame.competition.endDate", {
              date: toDisplayDate(FINAL_DATE_LEADERBOARD),
            })}
          </Label>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 px-2">
        <ButtonPanel
          className="!p-2"
          selected={mode === "accumulate"}
          onClick={() => setMode("accumulate")}
        >
          <div className="flex items-center justify-center">
            <span className="text-xs">
              {t("minigame.leaderboard.accumulate")}
            </span>
          </div>
        </ButtonPanel>
        <ButtonPanel
          className="!p-2"
          selected={mode === "highscore"}
          onClick={() => setMode("highscore")}
        >
          <div className="flex items-center justify-center">
            <span className="text-xs">
              {t("minigame.leaderboard.highscore")}
            </span>
          </div>
        </ButtonPanel>
      </div>

      {mode === "accumulate" ? (
        hasAccumulatorStarted ? (
          <PortalLeaderboard
            key="accumulate"
            isAccumulator
            name={PORTAL_NAME}
            startDate={toUtcDate(INITIAL_DATE_LEADERBOARD)}
            endDate={toUtcDate(FINAL_DATE_LEADERBOARD)}
            farmId={Number(farmId)}
            jwt={jwt as string}
            excludedFarmIds={BANNED_FARM_IDS}
            onBack={() => null}
          />
        ) : (
          <div className="px-2">
            <Label type="info" className="text-xs">
              {t("minigame.leaderboard.competitionNotStarted", {
                date: toDisplayDate(INITIAL_DATE_LEADERBOARD),
              })}
            </Label>
          </div>
        )
      ) : (
        <div className="flex flex-col gap-2 px-2 pb-2">
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <Label type="default">
                {t("minigame.leaderboard.startDate")}
              </Label>
              <TextInput
                type="date"
                min={INITIAL_DATE}
                max={today}
                value={startDateInput}
                onValueChange={setStartDateInput}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label type="default">{t("minigame.leaderboard.endDate")}</Label>
              <TextInput
                type="date"
                min={INITIAL_DATE}
                max={today}
                value={endDateInput}
                onValueChange={setEndDateInput}
              />
            </div>
          </div>

          {validationMessage && (
            <Label type="danger" className="text-left">
              {validationMessage}
            </Label>
          )}

          <Button
            disabled={!isHighScoreRangeValid}
            onClick={handleApplyHighScoreRange}
          >
            {t("minigame.leaderboard.update")}
          </Button>

          <PortalLeaderboard
            key={`highscore-${appliedStartDate}-${appliedEndDate}`}
            name={PORTAL_NAME}
            startDate={toUtcDate(appliedStartDate)}
            endDate={toUtcDate(appliedEndDate)}
            farmId={Number(farmId)}
            jwt={jwt as string}
            excludedFarmIds={BANNED_FARM_IDS}
          />
        </div>
      )}
    </div>
  );
};
