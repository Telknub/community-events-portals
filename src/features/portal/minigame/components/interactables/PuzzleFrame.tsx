import React, { useEffect, useRef, useState } from "react";
import { StatusBar } from "../hud/StatusBar";
import bell from "public/world/portal/images/bell_deco.webp";
import star from "public/world/portal/images/star.webp";
import starShine from "public/world/portal/images/star_shine.webp";
import { PORTAL_SOUNDS, SNOW } from "../../constants";
import type { PuzzleDifficulty } from "../../Types";
import {
  PUZZLE_HINT_KEYS,
  PUZZLE_TITLE_KEYS,
  type FramePuzzleName,
} from "../../lib/PuzzleConfig";
import { useAppTranslation } from "lib/i18n/useAppTranslations";

/** Same contract as the original puzzles (Sudoku, Sliding, ...). */
export interface PuzzleProps {
  onClose: () => void;
  onComplete: () => void;
  difficulty: PuzzleDifficulty;
  seconds: number;
  onReset: () => void;
}

/** Side of the (square) play area. Works with any container thanks to min(). */
export const BOARD_SIZE = "min(76vw, 44vh, 420px)";

/** Returns a function that completes the puzzle exactly once (points + confetti + sound). */
export const useFinish = (onComplete: () => void) => {
  const done = useRef(false);
  return () => {
    if (done.current) return;
    done.current = true;
    onComplete();
    SNOW();
    PORTAL_SOUNDS.win.play();
  };
};

/** Arrow keys and WASD -> direction index of DIRS (0 up, 1 right, 2 down, 3 left). */
const KEY_DIRS: Record<string, number> = {
  ArrowUp: 0,
  ArrowRight: 1,
  ArrowDown: 2,
  ArrowLeft: 3,
  w: 0,
  d: 1,
  s: 2,
  a: 3,
};

/**
 * Keyboard shortcuts shared by the puzzles (PC): arrows / WASD to move, Z to undo, R to restart.
 * Pass only what the puzzle supports. Keys with Ctrl / Cmd / Alt are left alone (Ctrl+R reloads).
 */
export const usePuzzleKeys = (actions: {
  move?: (dir: number) => void;
  undo?: () => void;
  restart?: () => void;
}) => {
  // re-subscribes every render, so the handlers always see the current state
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable='true']")) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const dir = KEY_DIRS[key];
      let action: (() => void) | undefined;
      if (dir !== undefined && actions.move) action = () => actions.move?.(dir);
      else if (key === "z") action = actions.undo;
      else if (key === "r") action = actions.restart;
      if (!action) return;
      e.preventDefault();
      action();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
};

/** What happened on the last answer of a round puzzle. */
export type RoundResult = "right" | "lost" | "wrong" | null;

/**
 * Round puzzles (Sequence, Odd One Out, Pattern): get `rounds` answers right.
 * A wrong answer costs one correct answer from the bank (nothing happens at 0).
 */
export const useRounds = (rounds: number, onComplete: () => void) => {
  const finish = useFinish(onComplete);
  const [hits, setHits] = useState(0);
  const [result, setResult] = useState<RoundResult>(null);
  const done = hits >= rounds;
  /** returns true when that was the last round */
  const right = () => {
    const next = hits + 1;
    setHits(next);
    setResult("right");
    if (next >= rounds) finish();
    return next >= rounds;
  };
  const wrong = () => {
    setResult(hits > 0 ? "lost" : "wrong");
    setHits(Math.max(0, hits - 1));
  };
  return { hits, rounds, done, result, right, wrong };
};

const RESULT_KEYS = {
  right: "minigame.rounds.right",
  lost: "minigame.rounds.lost",
  wrong: "minigame.rounds.wrong",
} as const;

/** Stars for the correct answers in the bank, plus what happened on the last answer. */
export const RoundsProgress: React.FC<{
  hits: number;
  rounds: number;
  result: RoundResult;
}> = ({ hits, rounds, result }) => {
  const { t } = useAppTranslation();
  return (
    <div className="flex flex-col items-center">
      <div className="flex flex-row gap-1 items-center">
        {Array.from({ length: rounds }, (_, i) => (
          <img
            key={i}
            src={i < hits ? starShine : star}
            alt={t("minigame.rounds.progress", { hits, rounds })}
            className="w-6 h-6 object-contain"
            style={{ opacity: i < hits ? 1 : 0.3 }}
          />
        ))}
      </div>
      <span
        className="text-xs md:text-sm"
        style={{
          color:
            result === "right" ? "#3e8948" : result ? "#e43b44" : undefined,
        }}
      >
        {result
          ? t(RESULT_KEYS[result])
          : t("minigame.rounds.progress", { hits, rounds })}
      </span>
    </div>
  );
};

export const useForceUpdate = () => {
  const [, set] = useState(0);
  return () => set((n) => n + 1);
};

/**
 * Pointer handling for grid puzzles (drag to draw / select).
 * Maps the pointer position to a cell index using the container's bounding box,
 * so it also works on touch screens and while the pointer leaves the element.
 */
export const useGridPointer = (
  cols: number,
  rows: number,
  h: {
    down?: (i: number, e: React.PointerEvent<HTMLDivElement>) => void;
    move?: (i: number) => void;
    up?: () => void;
  },
) => {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const last = useRef(-1);

  const cellAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return -1;
    const r = el.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * cols);
    const y = Math.floor(((e.clientY - r.top) / r.height) * rows);
    if (x < 0 || y < 0 || x >= cols || y >= rows) return -1;
    return y * cols + x;
  };
  const end = () => {
    if (!dragging.current) return;
    dragging.current = false;
    last.current = -1;
    h.up?.();
  };

  return {
    ref,
    style: { touchAction: "none" } as React.CSSProperties,
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      const i = cellAt(e);
      if (i < 0) return;
      dragging.current = true;
      last.current = i;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      h.down?.(i, e);
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging.current) return;
      const i = cellAt(e);
      if (i < 0 || i === last.current) return;
      last.current = i;
      h.move?.(i);
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
};

interface FrameProps {
  /** puzzle name: key in PUZZLE_TITLE_KEYS / PUZZLE_HINT_KEYS */
  name: FramePuzzleName;
  seconds: number;
  difficulty: PuzzleDifficulty;
  onReset: () => void;
  children: React.ReactNode;
  /** extra controls rendered under the board (undo, restart, ...) */
  footer?: React.ReactNode;
}

/** Same look as the original puzzles: backdrop, ribbon, status bar and framed board. */
export const PuzzleFrame: React.FC<FrameProps> = ({
  name,
  seconds,
  difficulty,
  onReset,
  children,
  footer,
}) => {
  const { t } = useAppTranslation();
  return (
    // mt-auto / mb-auto centre the puzzle and, unlike justify-center, let short screens scroll to its top
    <div className="fixed top-0 left-0 w-full h-screen backdrop-blur-sm flex items-center flex-col gap-4 overflow-y-auto overflow-x-hidden">
      <div className="relative w-full bottom-10 flex justify-center z-20 mt-auto">
        <img className="absolute w-[6rem] md:w-[8rem]" src={bell} />
      </div>
      <div className="flex flex-col items-center mb-auto">
        <StatusBar
          seconds={seconds}
          difficulty={difficulty}
          onReset={onReset}
        />
        <div
          className="p-3 border-[1rem] border-[#265c42]"
          style={{
            position: "relative",
            backgroundImage:
              "repeating-linear-gradient(45deg, #3e8948 0 15px, #ffffff 5px 25px, #a22633 10px 35px)",
          }}
        >
          <div className="border-[1rem] md:border-[1.5rem] border-[#a22633] border-double p-2 bg-white flex flex-col items-center gap-2 text-[#262b44]">
            <span className="text-base md:text-lg font-bold text-center">
              {t(PUZZLE_TITLE_KEYS[name])}
            </span>
            <span
              className="text-xs md:text-sm text-center"
              style={{ maxWidth: BOARD_SIZE, minHeight: "2.2em" }}
            >
              {t(PUZZLE_HINT_KEYS[name])}
            </span>
            {children}
            {footer && (
              <div className="flex flex-row gap-2 items-center justify-center flex-wrap">
                {footer}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
