import React, { useSyncExternalStore } from "react";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import type { TranslationKeys } from "lib/i18n/dictionaries/types";
import { SUNNYSIDE } from "assets/sunnyside";
import { Label } from "components/ui/Label";
import { ButtonPanel, OuterPanel } from "components/ui/Panel";
import { isTouchDevice } from "features/world/lib/device";
import {
  getArrowSpacing,
  getMobileControlMode,
  setArrowSpacing,
  setMobileControlMode,
  subscribeMobileControlMode,
  type ArrowSpacing,
  type MobileControlMode,
} from "../../lib/MobileControls";

import moveControls1 from "public/world/base/move_controls_1.png";
import moveControls2 from "public/world/base/move_controls_2.png";
import joystick from "public/world/base/joystick.png";

/** Keyboard shortcuts on PC (see usePuzzleKeys and the FreePlay solved panel) */
const SHORTCUTS: { keys: string[]; text: TranslationKeys }[] = [
  { keys: ["Z"], text: "minigame.controls.undo" },
  { keys: ["R"], text: "minigame.controls.restart" },
  { keys: ["Enter", "Z"], text: "minigame.controls.nextDifficulty" },
];

/** Controls tab: how to walk, and on touch screens the joystick or arrows choice */
export const ControlsTab: React.FC = () => {
  const { t } = useAppTranslation();
  const mode = useSyncExternalStore(
    subscribeMobileControlMode,
    getMobileControlMode,
  );

  const spacing = useSyncExternalStore(
    subscribeMobileControlMode,
    getArrowSpacing,
  );

  const option = (
    id: MobileControlMode,
    arrowSpacing: ArrowSpacing | undefined,
    label: string,
    art: React.ReactNode,
  ) => (
    <ButtonPanel
      key={`${id}-${arrowSpacing}`}
      className="flex-1 flex flex-col items-center gap-2"
      selected={mode === id && (!arrowSpacing || spacing === arrowSpacing)}
      onClick={() => {
        if (arrowSpacing) setArrowSpacing(arrowSpacing);
        setMobileControlMode(id);
      }}
    >
      <span className="text-sm">{label}</span>
      <div className="h-20 flex items-center justify-center">{art}</div>
    </ButtonPanel>
  );

  return (
    <div className="flex flex-col gap-1 max-h-[75vh]">
      <div className="mb-2 text-lg text-center">{t("minigame.controls")}</div>
      <div className="flex flex-col gap-1 overflow-y-auto scrollable pr-1">
        <OuterPanel className="w-full flex flex-col items-center gap-2 p-2">
          <Label type="default">{t("minigame.controls.move")}</Label>
          {isTouchDevice() ? (
            <div className="w-full flex flex-row gap-2">
              {option(
                "joystick",
                undefined,
                t("minigame.controls.joystick"),
                <img src={joystick} className="h-16" />,
              )}
              {option(
                "arrows",
                "close",
                t("minigame.controls.arrows"),
                <div className="flex flex-row gap-1">
                  <img src={SUNNYSIDE.icons.arrow_left} className="h-6" />
                  <img src={SUNNYSIDE.icons.arrow_right} className="h-6" />
                </div>,
              )}
              {option(
                "arrows",
                "wide",
                t("minigame.controls.arrowsWide"),
                <div className="flex flex-row gap-6">
                  <img src={SUNNYSIDE.icons.arrow_left} className="h-6" />
                  <img src={SUNNYSIDE.icons.arrow_right} className="h-6" />
                </div>,
              )}
            </div>
          ) : (
            <div className="flex flex-row items-center gap-4">
              <img src={moveControls1} className="h-16" />
              <img src={moveControls2} className="h-16" />
            </div>
          )}
        </OuterPanel>

        {!isTouchDevice() && (
          <div className="w-full flex flex-col items-center gap-2 p-2">
            <Label type="default">{t("minigame.controls.puzzles")}</Label>
            <div className="w-full flex flex-col gap-2 text-sm">
              <div className="flex flex-row items-center gap-2">
                <img src={moveControls2} className="h-10 shrink-0" />
                <span>{t("minigame.controls.puzzleMove")}</span>
              </div>
              {SHORTCUTS.map(({ keys, text }) => (
                <div key={text} className="flex flex-row items-center gap-2">
                  <div className="flex flex-row gap-1 shrink-0">
                    {keys.map((key) => (
                      <Label key={key} type="default">
                        {key}
                      </Label>
                    ))}
                  </div>
                  <span>{t(text)}</span>
                </div>
              ))}
              <div className="flex flex-row items-center gap-2">
                <img src={SUNNYSIDE.icons.mouse} className="h-6 shrink-0" />
                <span>{t("minigame.controls.rightClick")}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
