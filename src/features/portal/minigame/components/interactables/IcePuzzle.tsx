import React, { useEffect, useRef, useState } from "react";
import { Button } from "components/ui/Button";
import { SUNNYSIDE } from "assets/sunnyside";
import { PORTAL_SOUNDS } from "../../constants";
import {
  ICE_ARROW,
  ICE_ROCK,
  type IcePuzzle as IceData,
  icePath,
  isIceArrow,
  pickIce,
} from "../../lib/PuzzleLogic";
import { ICE_LEVELS } from "../../lib/IceLevels";
import { levelOf } from "../../lib/PuzzleConfig";
import {
  BOARD_SIZE,
  PuzzleFrame,
  type PuzzleProps,
  useFinish,
  usePuzzleKeys,
} from "./PuzzleFrame";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import snowman from "public/world/portal/images/SudokuSnowman.webp";
import present from "public/world/portal/images/SudokuPresent.webp";
import tree from "public/world/portal/images/SudokuTree.webp";

const ARROW_ICONS = [
  SUNNYSIDE.icons.arrow_up,
  SUNNYSIDE.icons.arrow_right,
  SUNNYSIDE.icons.arrow_down,
  SUNNYSIDE.icons.arrow_left,
];

/** Slide speed of the snowman, ms per cell. */
const CELL_MS = 45;
/** A swipe longer than this share of a cell is a move. */
const SWIPE = 0.5;

/** The last slide, to animate: the cells it went through, starting where it began. */
interface Slide {
  id: number;
  cells: number[];
}

export const IcePuzzle: React.FC<PuzzleProps> = ({
  onComplete,
  difficulty,
  seconds,
  onReset,
}) => {
  const { t } = useAppTranslation();
  // Random board of the level, randomly rotated / mirrored
  const [puzzle] = useState<IceData>(() =>
    pickIce(ICE_LEVELS[levelOf(difficulty)]),
  );
  const { size, cells } = puzzle;
  const [pos, setPos] = useState(puzzle.start);
  const [history, setHistory] = useState<number[]>([]);
  const [slide, setSlide] = useState<Slide | null>(null);
  // Latest position for event handlers: keys / swipes can come before React re-renders
  const current = useRef(puzzle.start);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLDivElement>(null);
  const finish = useFinish(onComplete);
  const solved = pos === puzzle.goal;

  const cellPos = (i: number) => ({
    left: `${((i % size) / size) * 100}%`,
    top: `${(Math.floor(i / size) / size) * 100}%`,
  });

  // Slide animation: through every corner (arrow) to the cell where the snowman stopped
  useEffect(() => {
    const el = player.current;
    if (!slide || !el || slide.cells.length < 2) return;
    const last = slide.cells.length - 1;
    const frames = slide.cells
      .map((c, k) => ({ c, k }))
      .filter(({ c, k }) => k === 0 || k === last || isIceArrow(cells[c]))
      .map(({ c, k }) => ({ ...cellPos(c), offset: k / last }));
    const anim = el.animate(frames, {
      duration: CELL_MS * last,
      easing: "linear",
    });
    return () => anim.cancel();
    // cellPos / cells never change during a puzzle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slide]);

  const moveTo = (next: number, nextHistory: number[], path: number[]) => {
    current.current = next;
    setPos(next);
    setHistory(nextHistory);
    setSlide((s) => ({ id: (s?.id ?? 0) + 1, cells: path }));
  };

  const go = (dir: number) => {
    const from = current.current;
    if (from === puzzle.goal) return;
    const path = icePath(puzzle, from, dir);
    if (!path || !path.length) return;
    const next = path[path.length - 1];
    PORTAL_SOUNDS.click.play();
    moveTo(next, [...history, from], [from, ...path]);
    if (next === puzzle.goal) finish();
  };

  const undo = () => {
    if (solved || !history.length) return;
    moveTo(history[history.length - 1], history.slice(0, -1), []);
  };
  const restart = () => {
    if (solved || !history.length) return;
    moveTo(puzzle.start, [], []);
  };
  const canUndo = !solved && history.length > 0;
  // PC: arrows / WASD, Z = undo, R = restart
  usePuzzleKeys({ move: go, undo, restart });

  // Mobile: swipe on the board (touch / pen only, the mouse keeps the keyboard controls)
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || solved) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    if (!s || s.id !== e.pointerId || !board.current) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    const min = (board.current.clientWidth / size) * SWIPE;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return;
    if (Math.abs(dx) > Math.abs(dy)) go(dx > 0 ? 1 : 3);
    else go(dy > 0 ? 2 : 0);
    // keep swiping (without lifting the finger) for another move
    swipe.current = { ...s, x: e.clientX, y: e.clientY };
  };
  const onPointerUp = () => {
    swipe.current = null;
  };

  const img = (src: string, pixel = false) => (
    <img
      src={src}
      className="w-[60%] h-[60%] object-contain pointer-events-none"
      style={pixel ? { imageRendering: "pixelated" } : undefined}
      draggable={false}
    />
  );

  return (
    <PuzzleFrame
      name="ice"
      seconds={seconds}
      difficulty={difficulty}
      onReset={onReset}
      footer={
        <div className="grid grid-cols-2 gap-2" style={{ width: BOARD_SIZE }}>
          <Button onClick={undo} disabled={!canUndo}>
            {t("minigame.undo")}
          </Button>
          <Button onClick={restart} disabled={!canUndo}>
            {t("minigame.restart")}
          </Button>
        </div>
      }
    >
      <div
        className="bg-[#8ecbea] p-[2px] rounded"
        style={{ width: BOARD_SIZE, height: BOARD_SIZE }}
      >
        <div
          ref={board}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="relative grid gap-[2px] w-full h-full select-none"
          style={{
            touchAction: "none",
            gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
          }}
        >
          {cells.map((v, i) => (
            <div
              key={i}
              className="flex items-center justify-center"
              style={{
                background:
                  v === ICE_ROCK
                    ? "#5a6988"
                    : i === puzzle.start
                      ? "#b8e6b5"
                      : "#e8f6ff",
              }}
            >
              {v === ICE_ROCK && img(tree)}
              {isIceArrow(v) && img(ARROW_ICONS[v - ICE_ARROW], true)}
              {i === puzzle.goal && img(present)}
            </div>
          ))}
          <div
            ref={player}
            className="absolute flex items-center justify-center pointer-events-none"
            style={{
              ...cellPos(pos),
              width: `${100 / size}%`,
              height: `${100 / size}%`,
            }}
          >
            {img(snowman)}
          </div>
        </div>
      </div>
      <span className="text-xs md:text-sm">
        {t("minigame.movesCount", { moves: history.length })}
      </span>
    </PuzzleFrame>
  );
};
