import React, { useRef, useState } from "react";
import { Button } from "components/ui/Button";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { PORTAL_SOUNDS, NONOGRAM_PUZZLE_DIFFICULTY } from "../../constants";
import type { PuzzleDifficulty } from "../../Types";
import {
  PuzzleFrame,
  type PuzzleProps,
  useFinish,
  useGridPointer,
  usePuzzleKeys,
} from "./PuzzleFrame";

/** Cell states on the player's board. */
const EMPTY = 0;
const FILLED = 1;
const MARKED = 2;

type Tool = "fill" | "mark";

/** Random picture of the level, mirrored left/right half of the time. */
const choosePattern = (difficulty: PuzzleDifficulty): number[][] => {
  const pool = Object.values(NONOGRAM_PUZZLE_DIFFICULTY[difficulty]);
  const picture = pool[Math.floor(Math.random() * pool.length)];
  return Math.random() < 0.5
    ? picture.map((row) => [...row].reverse())
    : picture.map((row) => [...row]);
};

/** Lengths of the runs of filled cells in a line. */
const runs = (line: boolean[]) => {
  const out: number[] = [];
  let count = 0;
  line.forEach((on) => {
    if (on) count++;
    else if (count) {
      out.push(count);
      count = 0;
    }
  });
  if (count) out.push(count);
  return out;
};

const sameRuns = (a: number[], b: number[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

/** Gap between cells, also used by the clue strips so they line up. */
const GAP = 2;
/** Width of the board with its clues: a bit larger than the other puzzles, the cells share it with the clues. */
const SIZE = "min(72vw, 50vh, 480px)";

export const NonogramPuzzle: React.FC<PuzzleProps> = ({
  onComplete,
  difficulty,
  seconds,
  onReset,
}) => {
  const { t } = useAppTranslation();
  const [pattern] = useState(() => choosePattern(difficulty));
  const n = pattern.length;
  const empty = () => Array<number>(n * n).fill(EMPTY);

  const rowClues = pattern.map((row) => runs(row.map(Boolean)));
  const colClues = pattern[0].map((_, c) =>
    runs(pattern.map((row) => Boolean(row[c]))),
  );

  const [board, setBoard] = useState<number[]>(empty);
  const [history, setHistory] = useState<number[][]>([]);
  const [tool, setTool] = useState<Tool>("fill");
  const finish = useFinish(onComplete);

  const filled = (b: number[], i: number) => b[i] === FILLED;
  const isSolved = (b: number[]) =>
    b.every((v, i) => (v === FILLED) === (pattern[(i / n) | 0][i % n] === 1));
  const solved = isSolved(board);

  // One stroke = press, drag along a row or column, release.
  // Every cell on the line that had the same state as the first one gets the new state.
  const stroke = useRef<{
    start: number;
    from: number;
    to: number;
    axis: "row" | "col" | null;
    base: number[];
    board: number[];
  } | null>(null);

  const paint = (end: number) => {
    const s = stroke.current;
    if (!s) return;
    const [sx, sy] = [s.start % n, (s.start / n) | 0];
    let [ex, ey] = [end % n, (end / n) | 0];
    if (!s.axis && end !== s.start)
      s.axis = Math.abs(ex - sx) >= Math.abs(ey - sy) ? "row" : "col";
    // keep the stroke on its line even if the pointer drifts off it
    if (s.axis === "row") ey = sy;
    if (s.axis === "col") ex = sx;
    const next = [...s.base];
    const [dx, dy] = [Math.sign(ex - sx), Math.sign(ey - sy)];
    for (let x = sx, y = sy; ; x += dx, y += dy) {
      const i = y * n + x;
      if (s.base[i] === s.from) next[i] = s.to;
      if (x === ex && y === ey) break;
    }
    s.board = next;
    setBoard(next);
  };

  const pointer = useGridPointer(n, n, {
    down: (i, e) => {
      if (solved) return;
      // right click (PC) always marks; otherwise the selected tool
      const use: Tool = e.button === 2 ? "mark" : tool;
      const from = board[i];
      const state = use === "fill" ? FILLED : MARKED;
      PORTAL_SOUNDS.click.play();
      stroke.current = {
        start: i,
        from,
        to: from === state ? EMPTY : state,
        axis: null,
        base: board,
        board,
      };
      paint(i);
    },
    move: (i) => paint(i),
    up: () => {
      const s = stroke.current;
      stroke.current = null;
      if (!s || s.board.every((v, i) => v === s.base[i])) return;
      setHistory((h) => [...h, s.base]);
      if (isSolved(s.board)) finish();
    },
  });

  const undo = () => {
    if (solved || !history.length) return;
    setBoard(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
  };

  // the board before a restart stays in the history, so Undo brings it back
  const restart = () => {
    if (solved || board.every((v) => v === EMPTY)) return;
    setHistory((h) => [...h, board]);
    setBoard(empty());
  };
  usePuzzleKeys({ undo, restart });

  const rowDone = (r: number) =>
    sameRuns(
      runs(board.slice(r * n, r * n + n).map((v) => v === FILLED)),
      rowClues[r],
    );
  const colDone = (c: number) =>
    sameRuns(
      runs(Array.from({ length: n }, (_, r) => filled(board, r * n + c))),
      colClues[c],
    );

  // Sizes in "units" (one cell). The clue strips get just the room their longest clue needs,
  // and the same empty room is left on the right so the cells stay centred.
  const longest = (clues: number[][]) =>
    Math.max(1, ...clues.map((c) => c.length));
  const rowRoom = 0.4 * longest(rowClues) + 0.25;
  const colRoom = 0.7 * longest(colClues) + 0.25;
  const unit = `calc(${SIZE} / ${n + 2 * rowRoom})`;
  const side = `calc(${unit} * ${n})`;
  const rowW = `calc(${unit} * ${rowRoom})`;
  const colH = `calc(${unit} * ${colRoom})`;
  const clueFont = { fontSize: `calc(${unit} * 0.65)` };
  const clueColor = (done: boolean) => (done ? "#c0cbdc" : "#262b44");

  return (
    <PuzzleFrame
      name="nonogram"
      seconds={seconds}
      difficulty={difficulty}
      onReset={onReset}
      footer={
        <div className="grid grid-cols-2 gap-2" style={{ width: SIZE }}>
          <Button
            variant={tool === "fill" ? "primary" : "secondary"}
            onClick={() => setTool("fill")}
            disabled={solved}
          >
            {t("minigame.nonogram.fill")}
          </Button>
          <Button
            variant={tool === "mark" ? "primary" : "secondary"}
            onClick={() => setTool("mark")}
            disabled={solved}
          >
            {t("minigame.nonogram.mark")}
          </Button>
          <Button onClick={undo} disabled={solved || !history.length}>
            {t("minigame.undo")}
          </Button>
          <Button
            onClick={restart}
            disabled={solved || board.every((v) => v === EMPTY)}
          >
            {t("minigame.restart")}
          </Button>
        </div>
      }
    >
      <div
        className="grid font-bold leading-none select-none"
        style={{
          gridTemplateColumns: `${rowW} ${side} ${rowW}`,
          gridTemplateRows: `${colH} ${side}`,
        }}
      >
        <div />
        {/* column clues, bottom-aligned over each column */}
        <div
          className="grid"
          style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, gap: GAP }}
        >
          {colClues.map((clue, c) => (
            <div
              key={c}
              className="flex flex-col items-center justify-end gap-[2px] pb-1"
              style={{ ...clueFont, color: clueColor(colDone(c)) }}
            >
              {(clue.length ? clue : [0]).map((v, k) => (
                <span key={k}>{v}</span>
              ))}
            </div>
          ))}
        </div>
        <div />
        {/* row clues, right-aligned next to each row */}
        <div
          className="grid"
          style={{ gridTemplateRows: `repeat(${n}, 1fr)`, gap: GAP }}
        >
          {rowClues.map((clue, r) => (
            <div
              key={r}
              className="flex items-center justify-end gap-[0.3em] pr-1"
              style={{ ...clueFont, color: clueColor(rowDone(r)) }}
            >
              {(clue.length ? clue : [0]).map((v, k) => (
                <span key={k}>{v}</span>
              ))}
            </div>
          ))}
        </div>
        {/* cells: press and drag along a row or column to paint several at once */}
        <div
          ref={pointer.ref}
          className={`grid ${solved ? "" : "cursor-pointer"}`}
          style={{
            ...pointer.style,
            gridTemplateColumns: `repeat(${n}, 1fr)`,
            gridTemplateRows: `repeat(${n}, 1fr)`,
            gap: GAP,
          }}
          onPointerDown={pointer.onPointerDown}
          onPointerMove={pointer.onPointerMove}
          onPointerUp={pointer.onPointerUp}
          onPointerCancel={pointer.onPointerCancel}
          onContextMenu={(e) => e.preventDefault()}
        >
          {board.map((v, i) => (
            <div
              key={i}
              className="rounded-sm border-2 border-[#3e8948] transition-colors duration-75"
              style={{ background: v === FILLED ? "#265c42" : "white" }}
            >
              {v === MARKED && !solved && (
                <svg viewBox="0 0 10 10" className="w-full h-full">
                  <path
                    d="M2.5 2.5 L7.5 7.5 M7.5 2.5 L2.5 7.5"
                    stroke="#8b9bb4"
                    strokeWidth={1.4}
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </div>
          ))}
        </div>
        <div />
      </div>
    </PuzzleFrame>
  );
};
