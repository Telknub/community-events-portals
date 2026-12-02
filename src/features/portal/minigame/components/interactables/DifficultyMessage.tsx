import React from "react";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import type { PuzzleDifficulty } from "../../Types";
import { difficultyName } from "../../lib/PuzzleConfig";

interface Props {
  onClose: () => void;
  data?: any;
}

export const DifficultyMessage: React.FC<Props> = ({ onClose, data }) => {
  const { t } = useAppTranslation();
  const difficulty = data.difficulty as PuzzleDifficulty;

  return (
    <div className="flex flex-col gap-3 text-white mb-[3rem] text-center px-2">
      <span className="text-base">{t("minigame.difficulty")}</span>
      <span className="text-[70px]">
        {
          difficulty === "easy" || difficulty === "medium"
            ? t(`minigame.difficulty.${difficulty}`)
            : difficultyName(difficulty) // TODO: i18n keys for Hard / Expert / Master / Insane
        }
      </span>
    </div>
  );
};
