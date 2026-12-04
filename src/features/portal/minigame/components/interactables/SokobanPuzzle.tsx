import React, { useRef, useState } from "react";
import { Button } from "components/ui/Button";
import { PORTAL_SOUNDS } from "../../constants";
import {
  DIRS,
  type SokobanPuzzle as SokobanData,
  type SokobanState,
  pickSokoban,
  sokobanMove,
  sokobanSolved,
} from "../../lib/PuzzleLogic";
import { SOKOBAN_LEVELS } from "../../lib/SokobanLevels";
import { levelOf } from "../../lib/PuzzleConfig";
import {
  BOARD_SIZE,
  PuzzleFrame,
  type PuzzleProps,
  useFinish,
  usePuzzleKeys,
} from "./PuzzleFrame";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import santaHead from "public/world/portal/images/santa_head_icon.webp";
import present from "public/world/portal/images/gift-blue.webp";
import tree from "public/world/portal/images/SudokuTree.webp";

/**
 * Swipe: the first step needs half a cell (quick response), every next one a full cell, so
 * Santa follows the finger and a long swipe walks several cells.
 */
const FIRST_STEP = 0.5;

export const SokobanPuzzle: React.FC<PuzzleProps> = ({
  onComplete,
  difficulty,
  seconds,
  onReset,
}) => {
  const { t } = useAppTranslation();
  // Random board of the level, randomly rotated / mirrored
  const [puzzle] = useState<SokobanData>(() =>
    pickSokoban(SOKOBAN_LEVELS[levelOf(difficulty)]),
  );
  const { size } = puzzle;
  const initial: SokobanState = { boxes: puzzle.boxes, player: puzzle.player };
  const [state, setState] = useState<SokobanState>(initial);
  const [history, setHistory] = useState<SokobanState[]>([]);
  // Latest state for event handlers: a swipe can fire several steps before React re-renders
  const current = useRef<SokobanState>(initial);
  const swipe = useRef<{
    id: number;
    x: number;
    y: number;
    stepped: boolean;
  } | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const finish = useFinish(onComplete);
  const solved = sokobanSolved(state.boxes, puzzle.targets);

  const apply = (next: SokobanState, nextHistory: SokobanState[]) => {
    current.current = next;
    setState(next);
    setHistory(nextHistory);
  };

  const go = (dir: number) => {
    const s = current.current;
    if (sokobanSolved(s.boxes, puzzle.targets)) return;
    const next = sokobanMove(puzzle.walls, size, s, DIRS[dir]);
    if (!next) return;
    PORTAL_SOUNDS.click.play();
    current.current = next;
    setState(next);
    setHistory((h) => [...h, s]);
    if (sokobanSolved(next.boxes, puzzle.targets)) finish();
  };

  // Mobile: swipe on the board (touch / pen only, the mouse keeps the keyboard controls)
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || solved) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    swipe.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      stepped: false,
    };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    if (!s || s.id !== e.pointerId || !board.current) return;
    const cell = board.current.clientWidth / size;
    const step = s.stepped ? cell : cell * FIRST_STEP;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < step) return;
    if (Math.abs(dx) > Math.abs(dy)) go(dx > 0 ? 1 : 3);
    else go(dy > 0 ? 2 : 0);
    swipe.current = { ...s, x: e.clientX, y: e.clientY, stepped: true };
  };
  const onPointerUp = () => {
    swipe.current = null;
  };

  const undo = () => {
    if (solved || !history.length) return;
    apply(history[history.length - 1], history.slice(0, -1));
  };
  const restart = () => {
    if (solved || !history.length) return;
    apply(initial, []);
  };
  const canUndo = !solved && history.length > 0;
  // PC: arrows / WASD, Z = undo, R = restart
  usePuzzleKeys({ move: go, undo, restart });

  return (
    <PuzzleFrame
      name="sokoban"
      seconds={seconds}
      difficulty={difficulty}
      onReset={onReset}
      footer={
        <>
          <Button onClick={undo} disabled={!canUndo}>
            {t("minigame.undo")}
          </Button>
          <Button onClick={restart} disabled={!canUndo}>
            {t("minigame.restart")}
          </Button>
        </>
      }
    >
      <div
        ref={board}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="grid gap-[2px] bg-[#262b44] p-[2px] rounded select-none"
        style={{
          width: BOARD_SIZE,
          height: BOARD_SIZE,
          touchAction: "none",
          gridTemplateColumns: `repeat(${size}, 1fr)`,
          gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: size * size }, (_, i) => {
          const isTarget = puzzle.targets.includes(i);
          const hasBox = state.boxes.includes(i);
          const isPlayerSpawn = i === puzzle.player;
          return (
            <div
              key={i}
              className="flex items-center justify-center leading-none"
              style={{
                background: puzzle.walls[i]
                  ? "#5a6988"
                  : isPlayerSpawn
                    ? "#b8e6b5"
                    : isTarget
                      ? "#f9c9c9"
                      : "#e8f6ff",
                // a gift on its target turns the target's border green
                outline: isTarget
                  ? `2px solid ${hasBox ? "#63c74d" : "#e43b44"}`
                  : undefined,
                outlineOffset: -2,
              }}
            >
              {i === state.player ? (
                <img
                  src={santaHead}
                  className="w-[28px] h-[28px] object-contain pointer-events-none"
                  draggable={false}
                />
              ) : hasBox ? (
                <img
                  src={present}
                  className="w-[28px] h-[28px] object-contain pointer-events-none"
                  draggable={false}
                />
              ) : puzzle.walls[i] ? (
                <img
                  src={tree}
                  className="w-[28px] h-[28px] object-contain pointer-events-none"
                  draggable={false}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </PuzzleFrame>
  );
};
