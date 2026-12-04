import React, { useRef, useState } from "react";
import { Button } from "components/ui/Button";
import { PORTAL_SOUNDS } from "../../constants";
import {
  type Car,
  UNBLOCK_N as N,
  pickUnblock,
  unblockReach,
  unblockSet,
  unblockWon,
} from "../../lib/PuzzleLogic";
import { UNBLOCK_LEVELS } from "../../lib/UnblockLevels";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { PUZZLE_COLORS, levelOf } from "../../lib/PuzzleConfig";
import {
  BOARD_SIZE,
  PuzzleFrame,
  type PuzzleProps,
  useFinish,
  usePuzzleKeys,
} from "./PuzzleFrame";
import santaHead from "public/world/portal/images/sleigh.gif";

/** Car being dragged: where it started and how far it may slide (in cells). */
interface DragInfo {
  car: number;
  pointerId: number;
  startPointer: number; // px, along the car's axis
  startPos: number;
  min: number;
  max: number;
  cellPx: number;
  pos: number; // current (fractional) position
}

export const UnblockPuzzle: React.FC<PuzzleProps> = ({
  onComplete,
  difficulty,
  seconds,
  onReset,
}) => {
  const { t } = useAppTranslation();
  const [initial] = useState<Car[]>(() =>
    pickUnblock(UNBLOCK_LEVELS[levelOf(difficulty)]),
  );
  const [cars, setCars] = useState<Car[]>(initial);
  const [history, setHistory] = useState<Car[][]>([]);
  const [drag, setDrag] = useState<{ car: number; pos: number } | null>(null);
  const dragInfo = useRef<DragInfo | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const finish = useFinish(onComplete);
  const solved = unblockWon(cars);
  const pct = (v: number) => `${(v / N) * 100}%`;

  const axis = (car: Car, e: React.PointerEvent) =>
    car.horiz ? e.clientX : e.clientY;

  const onDown = (i: number, e: React.PointerEvent<HTMLDivElement>) => {
    if (solved || dragInfo.current || !board.current) return;
    e.stopPropagation();
    const car = cars[i];
    const pos = car.horiz ? car.x : car.y;
    const reach = unblockReach(cars, i);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragInfo.current = {
      car: i,
      pointerId: e.pointerId,
      startPointer: axis(car, e),
      startPos: pos,
      min: Math.min(pos, ...reach),
      max: Math.max(pos, ...reach),
      cellPx: board.current.clientWidth / N,
      pos,
    };
    setDrag({ car: i, pos });
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragInfo.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const moved = (axis(cars[d.car], e) - d.startPointer) / d.cellPx;
    d.pos = Math.min(d.max, Math.max(d.min, d.startPos + moved));
    setDrag({ car: d.car, pos: d.pos });
  };

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragInfo.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragInfo.current = null;
    setDrag(null);
    const target = Math.round(d.pos);
    if (target === d.startPos) return;
    PORTAL_SOUNDS.click.play();
    const next = unblockSet(cars, d.car, target);
    setHistory((h) => [...h, cars]);
    setCars(next);
    if (unblockWon(next)) finish();
  };

  const undo = () => {
    if (solved || history.length === 0 || dragInfo.current) return;
    setCars(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
  };
  const restart = () => {
    if (solved || history.length === 0 || dragInfo.current) return;
    setCars(initial);
    setHistory([]);
  };
  const canUndo = !solved && history.length > 0;
  // PC: Z = undo, R = restart
  usePuzzleKeys({ undo, restart });

  return (
    <PuzzleFrame
      name="unblock"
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
        className="relative bg-[#dfe6f2] border-4 border-[#262b44] rounded select-none"
        style={{ width: BOARD_SIZE, height: BOARD_SIZE, touchAction: "none" }}
      >
        {/* Santa's escape road */}
        <div
          className="absolute bg-[#87CFEE]"
          style={{
            left: 0,
            top: pct(cars[0].y),
            width: "100%",
            height: pct(1),
            borderTop: "4px dashed #ea323c",
            borderBottom: "4px dashed #ea323c",
            zIndex: 0,
          }}
        />
        {cars.map((c, i) => {
          const dragging = drag?.car === i;
          const pos = dragging ? drag.pos : c.horiz ? c.x : c.y;
          const outline = dragging ? "3px solid #feae34" : undefined;
          return (
            <div
              key={i}
              onPointerDown={(e) => onDown(i, e)}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              // cursor-grab: shows the game's pixel-art cursor (custom-cursor in styles.css)
              className={`absolute rounded-md ${solved ? "" : "cursor-grab"}`}
              style={{
                left: pct(c.horiz ? pos : c.x),
                top: pct(c.horiz ? c.y : pos),
                width: pct(c.horiz ? c.len : 1),
                height: pct(c.horiz ? 1 : c.len),
                padding: 2,
                // follow the pointer while dragging, glide into place when released
                transition: dragging ? "none" : "left 150ms, top 150ms",
                zIndex: dragging ? 2 : 1,
              }}
            >
              {i === 0 ? (
                <img
                  src={santaHead}
                  alt={t("minigame.puzzle.unblock.santa")}
                  className="w-full h-full object-fill pointer-events-none"
                  draggable={false}
                  style={{ outline, transform: "scale(-1, 1)" }}
                />
              ) : (
                <div
                  className="w-full h-full rounded-md"
                  style={{
                    background:
                      PUZZLE_COLORS[1 + (i % (PUZZLE_COLORS.length - 1))],
                    outline,
                    boxShadow: "inset 0 -4px 0 #0003",
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
      <span className="text-xs md:text-sm mr-auto">
        {t("minigame.movesCount", { moves: history.length })}
      </span>
    </PuzzleFrame>
  );
};
