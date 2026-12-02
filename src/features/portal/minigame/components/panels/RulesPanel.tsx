import React, { useState } from "react";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { CloseButtonPanel } from "features/game/components/CloseablePanel";
import { Mission } from "./Mission";
import { PANEL_NPC_WEARABLES } from "../../constants";
import { Guide } from "./Guide";
import { Leaderboard } from "./Leaderboard";

import misionIcon from "public/world/portal/images/SudokuBall.webp";
import guideIcon from "public/world/page.png";
import leaderboardIcon from "assets/icons/trophy.png";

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
export const RulesPanel: React.FC<Props> = ({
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
  const [tab, setTab] = useState<"mission" | "guide" | "leaderboard">(
    "mission",
  );

  return (
    <CloseButtonPanel
      className="overflow-y-hidden"
      bumpkinParts={PANEL_NPC_WEARABLES}
      currentTab={tab}
      setCurrentTab={setTab}
      tabs={[
        {
          id: "mission",
          icon: misionIcon,
          name: t("minigame.mission"),
        },
        {
          id: "guide",
          icon: guideIcon,
          name: t("guide"),
        },
        {
          id: "leaderboard",
          icon: leaderboardIcon,
          name: t("competition.leaderboard"),
        },
      ]}
    >
      <>
        {tab === "mission" && (
          <Mission
            mode={mode}
            showScore={showScore}
            showExitButton={showExitButton}
            confirmButtonText={confirmButtonText}
            onConfirm={onConfirm}
            trainingButtonText={trainingButtonText}
            onTraining={onTraining}
            freePlayButtonText={freePlayButtonText}
            onFreePlay={onFreePlay}
          />
        )}
        {tab === "guide" && <Guide />}
        {tab === "leaderboard" && <Leaderboard />}
      </>
    </CloseButtonPanel>
  );
};
