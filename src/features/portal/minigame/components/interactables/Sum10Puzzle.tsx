import React, { useState } from "react";
import { Button } from "components/ui/Button";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { PORTAL_SOUNDS } from "../../constants";
import {
  type Sum10Puzzle as Sum10Data,
  generateSum10,
} from "../../lib/PuzzleLogic";
import { SUM10, levelOf } from "../../lib/PuzzleConfig";
import {
  BOARD_SIZE,
  PuzzleFrame,
  type PuzzleProps,
  useFinish,
  usePuzzleKeys,
  useGridPointer,
} from "./PuzzleFrame";

/** True if some rectangle with at least 2 numbers still adds up to exactly 10. */
const hasMove = (cells: number[], w: number, h: number) => {
  for (let y0 = 0; y0 < h; y0++)
    for (let x0 = 0; x0 < w; x0++)
      for (let y1 = y0; y1 < h; y1++)
        for (let x1 = x0; x1 < w; x1++) {
          let sum = 0;
          let count = 0;
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) {
              const c = cells[y * w + x];
              if (c > 0) {
                sum += c;
                count++;
              }
            }
          if (sum === 10 && count >= 2) return true;
        }
  return false;
};

export const Sum10Puzzle: React.FC<PuzzleProps> = ({
  onComplete,
  difficulty,
  seconds,
  onReset,
}) => {
  const { t } = useAppTranslation();
  const { w, h } = SUM10[levelOf(difficulty)];
  const [puzzle] = useState<Sum10Data>(() => generateSum10(w, h));
  const [cells, setCells] = useState<number[]>(puzzle.cells);
  // previous boards, so a wrong clear can be undone (clearing the wrong 10 can make the board unsolvable)
  const [history, setHistory] = useState<number[][]>([]);
  // cell where the drag started and the cell under the pointer now
  const [drag, setDrag] = useState<{ start: number; current: number } | null>(
    null,
  );
  const finish = useFinish(onComplete);
  const solved = cells.every((c) => c === 0);
  const stuck = !solved && !hasMove(cells, w, h);

  // rectangle between the drag start and the current cell
  const rect = () => {
    if (!drag) return null;
    const x0 = Math.min(drag.start % w, drag.current % w);
    const x1 = Math.max(drag.start % w, drag.current % w);
    const y0 = Math.min(
      Math.floor(drag.start / w),
      Math.floor(drag.current / w),
    );
    const y1 = Math.max(
      Math.floor(drag.start / w),
      Math.floor(drag.current / w),
    );
    return { x0, x1, y0, y1 };
  };
  const inRect = (i: number, r: ReturnType<typeof rect>) =>
    !!r &&
    i % w >= r.x0 &&
    i % w <= r.x1 &&
    Math.floor(i / w) >= r.y0 &&
    Math.floor(i / w) <= r.y1;

  const down = (i: number) => {
    if (solved) return;
    setDrag({ start: i, current: i });
  };
  const move = (i: number) => {
    setDrag((d) => (d ? { ...d, current: i } : d));
  };
  const up = () => {
    const r = rect();
    setDrag(null);
    if (r) {
      const picked = cells
        .map((_, i) => i)
        .filter((i) => inRect(i, r) && cells[i] > 0);
      const sum = picked.reduce((a, i) => a + cells[i], 0);
      if (sum === 10 && picked.length >= 2) {
        PORTAL_SOUNDS.click.play();
        const next = cells.map((c, i) => (picked.includes(i) ? 0 : c));
        setHistory((prev) => [...prev, cells]);
        setCells(next);
        if (next.every((c) => c === 0)) finish();
      }
    }
  };

  const undo = () => {
    if (solved || history.length === 0) return;
    setCells(history[history.length - 1]);
    setHistory((prev) => prev.slice(0, -1));
  };
  const restart = () => {
    if (solved || history.length === 0) return;
    setCells(puzzle.cells);
    setHistory([]);
  };

  const pointer = useGridPointer(w, h, { down, move, up });
  const r = rect();
  const sel = r ? cells.reduce((a, c, i) => (inRect(i, r) ? a + c : a), 0) : 0;
  const canUndo = !solved && history.length > 0;
  // PC: Z = undo, R = restart
  usePuzzleKeys({ undo, restart });

  return (
    <PuzzleFrame
      name="sum10"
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
        {...pointer}
        className="grid gap-[3px]"
        style={{
          ...pointer.style,
          width: BOARD_SIZE,
          aspectRatio: `${w} / ${h}`,
          gridTemplateColumns: `repeat(${w}, 1fr)`,
          gridTemplateRows: `repeat(${h}, 1fr)`,
        }}
      >
        {cells.map((c, i) => {
          const selected = inRect(i, r);
          return (
            <div
              key={i}
              className="flex items-center justify-center rounded font-bold select-none leading-none"
              style={{
                // font size relative to the cell width (the pixel font digit is ~0.55em tall, so ~half the cell), scales with board and grid
                fontSize: `calc(${BOARD_SIZE} / ${w} * 0.9)`,
                background:
                  c === 0
                    ? "transparent"
                    : selected
                      ? sel === 10
                        ? "#63c74d"
                        : "#feae34"
                      : "#e43b44",
                color: "white",
                visibility: c === 0 && !selected ? "hidden" : "visible",
              }}
            >
              {c || ""}
            </div>
          );
        })}
      </div>
      {/* fixed height so the board does not jump when the text changes */}
      <span
        className="text-xs md:text-sm text-center"
        style={{ minHeight: "1.5em" }}
      >
        {r
          ? t("minigame.puzzle.sum10.sum", { sum: sel })
          : stuck
            ? t("minigame.puzzle.sum10.noMoves")
            : ""}
      </span>
    </PuzzleFrame>
  );
};
