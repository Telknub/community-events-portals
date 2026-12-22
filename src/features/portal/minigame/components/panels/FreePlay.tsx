import React, { useContext, useEffect, useRef, useState } from "react";
import { Button } from "components/ui/Button";
import { Label } from "components/ui/Label";
import { Panel } from "components/ui/Panel";
import { SUNNYSIDE } from "assets/sunnyside";
import { useAppTranslation } from "lib/i18n/useAppTranslations";

import type { PuzzleDifficulty, PuzzleName } from "../../Types";
import { PUZZLE_TYPES } from "../../constants";
import { PortalContext } from "../../lib/PortalProvider";
import { FreePlayContext } from "../../lib/FreePlayContext";
import {
  LEVELS,
  PUZZLE_TITLE_KEYS,
  difficultyNameKey,
  difficultyPoints,
} from "../../lib/PuzzleConfig";
import { PUZZLE_COMPONENTS } from "../interactables/PuzzleRegistry";
import { ScoreLabel } from "../hud/ScoreLabel";

/**
 * Free-play mode. It is a SEPARATE mode of the portal machine (state "freePlay"):
 * no map, no global timer, no lives, no per-puzzle time limit.
 * It still behaves like the normal mode for attempts and score:
 *  - entering it consumes an attempt;
 *  - the first completion of each puzzle + difficulty sends GAIN_POINTS (2 points for easy ...
 *    14 for insane, see DIFFICULTY_POINTS); repeating a completed level gives no points;
 *  - each puzzle unlocks its difficulties in order: a difficulty opens once the previous one
 *    of the SAME puzzle was completed in this attempt (easy is always open);
 *  - "End game" sends END_GAME_EARLY: the machine submits the score and shows winner / loser.
 *
 * "Completed" progress lives in this component, so it lasts for the current attempt.
 */

const fmt = (s: number) =>
  `${Math.floor(s / 60)
    .toString()
    .padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
const doneKey = (puzzle: string, difficulty: string) =>
  `${puzzle}:${difficulty}`;
const nextLevelOf = (difficulty: string) =>
  LEVELS[(LEVELS.indexOf(difficulty) + 1) % LEVELS.length]; // after "hard 4" (Insane) -> easy

/** Small red (not done) / green (done) marker on the top-right corner of its children. */
const Marked: React.FC<{
  done: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ done, className, children }) => (
  <div className={`relative ${className ?? ""}`}>
    {children}
    <span
      style={{
        position: "absolute",
        top: -4,
        right: -4,
        width: 12,
        height: 12,
        borderRadius: "50%",
        border: "2px solid #262b44",
        background: done ? "#63c74d" : "#e43b44",
        zIndex: 2,
        pointerEvents: "none",
      }}
    />
  </div>
);

export const FreePlay: React.FC = () => {
  const { portalService } = useContext(PortalContext);
  const { t } = useAppTranslation();

  const [selected, setSelected] = useState<PuzzleName | null>(null);
  const [difficulty, setDifficulty] = useState<string>("easy");
  const [round, setRound] = useState(0); // changes the key -> brand new board
  const [elapsed, setElapsed] = useState(0);
  const [solved, setSolved] = useState(false);
  const [gained, setGained] = useState(0); // points given by the board just solved
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [confirmEnd, setConfirmEnd] = useState(false);
  const counted = useRef(false); // a board is only handled once

  /** Easy is always open; any other difficulty needs the previous one of the same puzzle. */
  const isUnlocked = (puzzle: string, level: string) => {
    const index = LEVELS.indexOf(level);
    return index <= 0 || !!done[doneKey(puzzle, LEVELS[index - 1])];
  };

  useEffect(() => {
    if (!selected || solved) return;
    const interval = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [selected, solved, round]);

  const newRound = () => {
    counted.current = false;
    setRound((r) => r + 1);
    setElapsed(0);
    setSolved(false);
  };
  const play = (name: PuzzleName) => {
    if (!isUnlocked(name, difficulty)) return;
    setSelected(name);
    newRound();
  };
  const toMenu = () => {
    setSelected(null);
    setElapsed(0);
    setSolved(false);
  };
  /** After Insane: back to the puzzle list with Easy already selected. */
  const toMenuEasy = () => {
    setDifficulty(LEVELS[0]);
    toMenu();
  };
  const nextLevel = () => {
    setDifficulty(nextLevelOf(difficulty));
    newRound();
  };

  // Enter or Z on the "solved" panel: next difficulty, or back to the menu on Easy after Insane.
  // Re-subscribes every render, so it always sees the current difficulty.
  useEffect(() => {
    if (!selected || !solved) return;
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if ((key !== "Enter" && key !== "z") || e.repeat) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault(); // keeps Enter from also clicking a focused button
      if (difficulty === LEVELS[LEVELS.length - 1]) toMenuEasy();
      else nextLevel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const onSolved = () => {
    if (counted.current || !selected) return;
    counted.current = true;
    const key = doneKey(selected, difficulty);
    const firstTime = !done[key];
    if (firstTime) {
      const points = difficultyPoints(difficulty);
      portalService.send({ type: "GAIN_POINTS", points });
      setDone((d) => ({ ...d, [key]: true }));
      setGained(points);
    } else {
      setGained(0);
    }
    setSolved(true);
  };

  // Ends the attempt: the machine submits the score and shows the winner / loser panel
  const endGame = () => portalService.send({ type: "END_GAME_EARLY" });

  const Current = selected ? PUZZLE_COMPONENTS[selected] : null;

  if (Current && selected) {
    const next = nextLevelOf(difficulty);
    const isLastLevel = difficulty === LEVELS[LEVELS.length - 1]; // Insane
    // After solving Insane, every way back to the menu lands on Easy
    const leave = solved && isLastLevel ? toMenuEasy : toMenu;
    return (
      <FreePlayContext.Provider value={{ onMenu: leave }}>
        <div style={{ position: "fixed", inset: 0, zIndex: 1100 }}>
          <Current
            key={`${selected}-${difficulty}-${round}`}
            onClose={leave}
            onComplete={onSolved}
            onReset={newRound}
            difficulty={difficulty as PuzzleDifficulty}
            seconds={elapsed}
          />
          {solved && (
            <div
              className="fixed left-1/2 bottom-4 flex flex-col items-center gap-2 p-3 rounded bg-[#265c42] border-2 border-[#feae34]"
              style={{ transform: "translateX(-50%)", zIndex: 1200 }}
            >
              <Label type="success">
                {gained > 0
                  ? t("minigame.freePlay.solved", {
                      time: fmt(elapsed),
                      points: gained,
                    })
                  : t("minigame.freePlay.solvedRepeat", { time: fmt(elapsed) })}
              </Label>
              {isLastLevel ? (
                // Insane solved: no "next level"; Menu (right) goes back to the list on Easy
                <div className="flex flex-row gap-3 items-center">
                  <Marked done={!!done[doneKey(selected, difficulty)]}>
                    <Button className="whitespace-nowrap" onClick={newRound}>
                      {t("minigame.freePlay.playAgain")}
                    </Button>
                  </Marked>
                  <Button className="whitespace-nowrap" onClick={toMenuEasy}>
                    {t("minigame.menu")}
                  </Button>
                </div>
              ) : (
                <div className="flex flex-row gap-3 items-stretch">
                  <div className="flex flex-col gap-1">
                    <Marked done={!!done[doneKey(selected, difficulty)]}>
                      <Button
                        className="text-xs py-0 whitespace-nowrap"
                        onClick={newRound}
                      >
                        {t("minigame.freePlay.playAgain")}
                      </Button>
                    </Marked>
                    <Button className="whitespace-nowrap" onClick={toMenu}>
                      {t("minigame.menu")}
                    </Button>
                  </div>
                  <Marked
                    done={!!done[doneKey(selected, next)]}
                    className="flex self-stretch"
                  >
                    <Button
                      className="h-full whitespace-nowrap"
                      onClick={nextLevel}
                    >
                      <div className="flex flex-col items-center leading-tight">
                        <span>{t("minigame.freePlay.nextLevel")}</span>
                        <span>{t(difficultyNameKey(next))}</span>
                      </div>
                    </Button>
                  </Marked>
                </div>
              )}
            </div>
          )}
        </div>
      </FreePlayContext.Provider>
    );
  }

  return (
    <div
      className="flex p-2 overflow-y-auto overflow-x-hidden"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1100,
        background: "rgba(0,0,0,0.45)",
      }}
    >
      {/* m-auto centres it and, unlike justify-center, keeps the top reachable when it scrolls */}
      <div className="w-full max-w-md m-auto">
        <Panel>
          <div className="flex flex-col gap-2 p-1">
            <div className="flex flex-row flex-wrap gap-1">
              <Label type="default">{t("minigame.freePlay.title")}</Label>
              <ScoreLabel />
            </div>
            <span className="text-xs">
              {t("minigame.freePlay.description")}
            </span>

            <span className="text-xs">{t("minigame.difficulty")}</span>
            <div className="flex flex-row flex-wrap gap-1">
              {LEVELS.map((l) => (
                <div
                  key={l}
                  style={{
                    outline: l === difficulty ? "2px solid #feae34" : "none",
                    outlineOffset: 1,
                  }}
                >
                  <Button onClick={() => setDifficulty(l)}>
                    {t(difficultyNameKey(l))}
                  </Button>
                </div>
              ))}
            </div>

            <span className="text-xs">{t("minigame.puzzle")}</span>
            <div
              className="grid grid-cols-2 gap-2 overflow-y-auto p-1"
              style={{ maxHeight: "34vh" }}
            >
              {PUZZLE_TYPES.map((name) => {
                const locked = !isUnlocked(name, difficulty);
                return (
                  <Marked key={name} done={!!done[doneKey(name, difficulty)]}>
                    {/* Locked: darker button, no click, lock icon on top */}
                    <div
                      className={
                        locked ? "brightness-75 pointer-events-none" : ""
                      }
                    >
                      <Button onClick={() => play(name)}>
                        {t(PUZZLE_TITLE_KEYS[name])}
                      </Button>
                    </div>
                    {locked && (
                      <img
                        src={SUNNYSIDE.icons.lock}
                        alt={t("minigame.freePlay.locked")}
                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-6 pointer-events-none"
                        style={{ imageRendering: "pixelated", zIndex: 3 }}
                      />
                    )}
                  </Marked>
                );
              })}
            </div>

            <div className="flex flex-row gap-1 mt-1">
              {!confirmEnd ? (
                <Button onClick={() => setConfirmEnd(true)}>
                  {t("minigame.endGame")}
                </Button>
              ) : (
                <>
                  <span className="text-xs self-center">
                    {t("minigame.freePlay.endConfirmation")}
                  </span>
                  <Button onClick={endGame}>{t("yes")}</Button>
                  <Button onClick={() => setConfirmEnd(false)}>
                    {t("no")}
                  </Button>
                </>
              )}
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
};
