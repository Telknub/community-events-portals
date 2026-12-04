import React from "react";
import { Label } from "components/ui/Label";
import { useAppTranslation } from "lib/i18n/useAppTranslations";

import arrowUp from "public/world/portal/images/arrow_up.png";
import type { PuzzleDifficulty } from "../../Types";
import { difficultyNameKey } from "../../lib/PuzzleConfig";

export const Difficulty: React.FC<{ difficulty: PuzzleDifficulty }> = ({
  difficulty,
}) => {
  const { t } = useAppTranslation();

  return (
    <Label icon={arrowUp} type="vibrant">
      {t(difficultyNameKey(difficulty))}
    </Label>
  );
};
