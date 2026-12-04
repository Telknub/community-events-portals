import React, { useState } from "react";
import { Button } from "components/ui/Button";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { PORTAL_SOUNDS } from "../../constants";
import {
  DIRS,
  type MagicPuzzle,
  generateMagic,
  isMagic,
  magicLines,
  randInt,
} from "../../lib/PuzzleLogic";
import { MAGIC_SQUARE, levelOf } from "../../lib/PuzzleConfig";
import {
  BOARD_SIZE,
  PuzzleFrame,
  type PuzzleProps,
  useFinish,
  usePuzzleKeys,
} from "./PuzzleFrame";

const SIDE = `min(${BOARD_SIZE}, 36vh)`;

/** A line sum next to the board: green when the full line is right, red when it is wrong. */
const Sum: React.FC<{
  line: { sum: number; full: boolean };
  target: number;
}> = ({ line, target }) => (
  <div
    className="flex items-center justify-center text-xs md:text-sm font-bold"
    style={{
      color: !line.full
        ? "#8b9bb4"
        : line.sum === target
          ? "#3e8948"
          : "#e43b44",
    }}
  >
    {line.sum || ""}
  </div>
);

export const MagicSquarePuzzle: React.FC<PuzzleProps> = ({
  onComplete,
  difficulty,
  seconds,
  onReset,
}) => {
  const { t } = useAppTranslation();
  const [puzzle] = useState<MagicPuzzle>(() => {
    const { n, givens, start, step } = MAGIC_SQUARE[levelOf(difficulty)];
    return generateMagic(
      n,
      givens,
      randInt(start[0], start[1]),
      randInt(step[0], step[1]),
    );
  });
  const { n, target, given } = puzzle;
  const initial = puzzle.solution.map((v, i) => (given[i] ? v : 0));
  const [cells, setCells] = useState<number[]>(initial);
  const [selected, setSelected] = useState<number>(() =>
    given.findIndex((g) => !g),
  );
  const finish = useFinish(onComplete);
  const solved = isMagic(cells, n, target);
  const lines = magicLines(cells, n);

  const setValue = (v: number) => {
    if (selected < 0 || given[selected] || solved) return;
    // numbers already given on the board cannot be used again
    if (cells.some((c, i) => given[i] && c === v)) return;
    PORTAL_SOUNDS.click.play();
    // tapping the number already there clears it; a number used elsewhere moves here
    const value = cells[selected] === v ? 0 : v;
    const next = cells.map((c, i) =>
      i === selected ? value : value && c === value ? 0 : c,
    );
    setCells(next);
    if (isMagic(next, n, target)) return finish();
    // jump to the next empty cell
    if (value) {
      const empty = next.findIndex((c, i) => i > selected && c === 0);
      const first = next.findIndex((c) => c === 0);
      if (empty >= 0 || first >= 0) setSelected(empty >= 0 ? empty : first);
    }
  };

  const restart = () => {
    if (solved) return;
    setCells(initial);
    setSelected(given.findIndex((g) => !g));
  };

  // PC: arrows / WASD move the selection (skipping the given numbers), R restarts
  const move = (dir: number) => {
    if (solved) return;
    const [dx, dy] = DIRS[dir];
    let x = selected % n;
    let y = Math.floor(selected / n);
    for (;;) {
      x += dx;
      y += dy;
      if (x < 0 || y < 0 || x >= n || y >= n) return;
      if (!given[y * n + x]) return setSelected(y * n + x);
    }
  };
  usePuzzleKeys({ move, restart });

  const changed = cells.some((c, i) => c !== initial[i]);

  return (
    <PuzzleFrame
      name="magicsquare"
      seconds={seconds}
      difficulty={difficulty}
      onReset={onReset}
      footer={
        <div className="grid grid-cols-2 gap-2" style={{ width: SIDE }}>
          <Button
            onClick={() => setValue(cells[selected])}
            disabled={solved || selected < 0 || !cells[selected]}
          >
            {t("minigame.clear")}
          </Button>
          <Button onClick={restart} disabled={solved || !changed}>
            {t("minigame.restart")}
          </Button>
        </div>
      }
    >
      <span className="text-xs md:text-sm font-bold">
        {t("minigame.puzzle.magicsquare.target", { sum: target })}
      </span>
      {/* board with the row sums on the right, column sums below,
          the "\" diagonal bottom-right and the "/" diagonal bottom-left */}
      <div
        className="grid gap-1"
        style={{
          width: SIDE,
          gridTemplateColumns: `1.6rem repeat(${n}, 1fr) 1.6rem`,
          gridTemplateRows: `repeat(${n}, auto) 1.6rem`,
        }}
      >
        {Array.from({ length: n }, (_, r) => (
          <React.Fragment key={r}>
            <div />
            {cells.slice(r * n, r * n + n).map((c, k) => {
              const i = r * n + k;
              return (
                <div
                  key={i}
                  onClick={() => !given[i] && !solved && setSelected(i)}
                  className={`flex items-center justify-center aspect-square rounded font-bold ${given[i] || solved ? "" : "cursor-pointer"}`}
                  style={{
                    background: given[i]
                      ? "#8b9bb4"
                      : selected === i && !solved
                        ? "#feae34"
                        : "#dfe6f2",
                    color: given[i] ? "white" : "#262b44",
                    fontSize: `calc(${SIDE} / ${n} * 0.4)`,
                    outline:
                      selected === i && !solved
                        ? "3px solid #262b44"
                        : undefined,
                  }}
                >
                  {c || ""}
                </div>
              );
            })}
            <Sum line={lines.rows[r]} target={target} />
          </React.Fragment>
        ))}
        <Sum line={lines.anti} target={target} />
        {lines.cols.map((line, c) => (
          <Sum key={c} line={line} target={target} />
        ))}
        <Sum line={lines.diag} target={target} />
      </div>
      {/* number pad: 9 in one row (3x3) or 2 rows of 8 (4x4) */}
      <div
        className="grid gap-1"
        style={{
          width: SIDE,
          gridTemplateColumns: `repeat(${n === 3 ? 9 : 8}, 1fr)`,
        }}
      >
        {puzzle.numbers.map((v) => {
          const used = cells.includes(v);
          const fixed = cells.some((c, i) => given[i] && c === v);
          return (
            <div
              key={v}
              onClick={() => setValue(v)}
              className={`flex items-center justify-center rounded text-white font-bold aspect-square ${fixed ? "" : "cursor-pointer"} text-sm md:text-base`}
              style={{ background: "#0099db", opacity: used ? 0.35 : 1 }}
            >
              {v}
            </div>
          );
        })}
      </div>
    </PuzzleFrame>
  );
};
