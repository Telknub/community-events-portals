import React, { useContext, useEffect, useState, useCallback } from "react";
import { EventBus } from "../../lib/EventBus";
import { PortalContext } from "../../lib/PortalProvider";

import { PUZZLE_COMPONENTS } from "./PuzzleRegistry";
import {
  PORTAL_SOUNDS,
  PUZZLE_TICK_SECONDS,
  PUZZLE_TIMES,
  PUZZLE_TYPES,
} from "../../constants";
import type { PuzzleDifficulty, PuzzleName } from "../../Types";
import { useSound } from "lib/utils/hooks/useSound";

import { Travel } from "../hud/Travel";
import { Settings } from "../hud/Settings";
import type { EventObject } from "xstate";

export interface PuzzleModalData {
  id: number;
  puzzleType: PuzzleName;
  /** Set by the scene from DIFFICULTY_CURVE when the puzzle opens */
  difficulty: PuzzleDifficulty;
}

interface Props {
  onClose: () => void;
  data: PuzzleModalData;
}

export const Puzzle: React.FC<Props> = ({ onClose, data }) => {
  const { portalService } = useContext(PortalContext);

  const { difficulty } = data;
  const [puzzleType, setPuzzleType] = useState<PuzzleName>(data.puzzleType);
  const [seconds, setSeconds] = useState(
    () => PUZZLE_TIMES[data.puzzleType][difficulty],
  );
  const [isCompleted, setIsCompleted] = useState(false);
  const [availablePuzzles, setAvailablePuzzles] = useState(() =>
    PUZZLE_TYPES.filter((puzzle) => puzzle !== data.puzzleType),
  );

  const tick = useSound("tab");

  const getPoint = () => {
    setIsCompleted(true);

    setTimeout(() => {
      EventBus.emit("close-puzzle", data.id);
      onClose();
    }, 1000);
  };

  const reset = () => {
    if (availablePuzzles.length === 0) return;
    // The button is disabled at 0, but fast clicks can get here before it re-renders
    if (portalService.getSnapshot().context.resetAttempts <= 0) return;

    portalService.send("USE_RESET");
    PORTAL_SOUNDS.reset.play();

    const newPuzzleType =
      availablePuzzles[Math.floor(Math.random() * availablePuzzles.length)];

    setAvailablePuzzles((prev) =>
      prev.filter((puzzle) => puzzle !== newPuzzleType),
    );

    setPuzzleType(newPuzzleType);
    setSeconds(PUZZLE_TIMES[newPuzzleType][difficulty]);
  };

  const onFinish = useCallback(() => {
    onClose();
    EventBus.emit("hurt-player", data.id);
  }, [onClose, data.id]);

  useEffect(() => {
    if (isCompleted) return;

    if (seconds <= 0) {
      onFinish();
      return;
    }

    const interval = setInterval(() => {
      const next = seconds - 1;
      if (next > 0 && next <= PUZZLE_TICK_SECONDS) tick.play();
      setSeconds(next);
    }, 1000);

    return () => clearInterval(interval);
  }, [seconds, isCompleted, tick, onFinish]);

  useEffect(() => {
    const onGameOver = (event: EventObject) => {
      if (event.type === "GAME_OVER" || event.type === "END_GAME_EARLY") {
        onClose();
      }
    };

    portalService.onEvent(onGameOver);

    return () => {
      portalService.off(onGameOver);
    };
  }, [portalService, onClose]);

  const CurrentPuzzle = PUZZLE_COMPONENTS[puzzleType];

  return (
    <>
      {CurrentPuzzle && (
        <CurrentPuzzle
          key={`${puzzleType}-${difficulty}`}
          onClose={onClose}
          onComplete={getPoint}
          onReset={reset}
          difficulty={difficulty}
          seconds={seconds}
        />
      )}

      <Travel />
      <Settings />
    </>
  );
};
