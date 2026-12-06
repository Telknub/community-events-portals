import React, { useState } from "react";
import { PORTAL_SOUNDS } from "../../constants";
import {
  type OddCell,
  type OddRound,
  generateOdd,
} from "../../lib/PuzzleLogic";
import { ODD_ONE, levelOf } from "../../lib/PuzzleConfig";
import {
  BOARD_SIZE,
  PuzzleFrame,
  type PuzzleProps,
  RoundsProgress,
  useRounds,
} from "./PuzzleFrame";

/** How long the tiles stay highlighted before the next board (ms): short when right. */
const RIGHT_MS = 300;
const WRONG_MS = 700;

const polygon = (points: [number, number][]) =>
  points.map(([x, y]) => `${x},${y}`).join(" ");
const ring = (n: number, r: number, start = -Math.PI / 2) =>
  Array.from({ length: n }, (_, i): [number, number] => {
    const a = start + (2 * Math.PI * i) / n;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
  });
const star = polygon(
  Array.from({ length: 10 }, (_, i): [number, number] => {
    const r = i % 2 === 0 ? 42 : 18;
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
  }),
);
const hexagon = polygon(ring(6, 40, 0));
const pentagon = polygon(ring(5, 42));
const diamond = "50,8 86,50 50,92 14,50";
const cross =
  "38,12 62,12 62,38 88,38 88,62 62,62 62,88 38,88 38,62 12,62 12,38 38,38";
/** Dot centres of the 3x3 layout used by the "dots" rounds. */
const DOT_AT = [22, 50, 78];

const Shape: React.FC<{ cell: OddCell }> = ({ cell }) => {
  const fill = `hsl(${cell.hue}, 70%, 55%)`;
  if (cell.shape === "dots")
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {cell.dots.map((d) => (
          <circle
            key={d}
            cx={DOT_AT[d % 3]}
            cy={DOT_AT[Math.floor(d / 3)]}
            r={11}
            fill={fill}
          />
        ))}
      </svg>
    );
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <g
        transform={`rotate(${cell.rot} 50 50) translate(50 50) scale(${cell.scale}) translate(-50 -50)`}
        fill={fill}
      >
        {cell.shape === "circle" && <circle cx={50} cy={50} r={38} />}
        {cell.shape === "square" && (
          <rect x={14} y={14} width={72} height={72} rx={6} />
        )}
        {cell.shape === "triangle" && <polygon points="50,10 90,86 10,86" />}
        {cell.shape === "star" && <polygon points={star} />}
        {cell.shape === "hexagon" && <polygon points={hexagon} />}
        {cell.shape === "pentagon" && <polygon points={pentagon} />}
        {cell.shape === "diamond" && <polygon points={diamond} />}
        {cell.shape === "cross" && <polygon points={cross} />}
      </g>
    </svg>
  );
};

export const OddOnePuzzle: React.FC<PuzzleProps> = ({
  onComplete,
  difficulty,
  seconds,
  onReset,
}) => {
  const { size, rounds, delta, kinds, dots } = ODD_ONE[levelOf(difficulty)];
  const game = useRounds(rounds, onComplete);
  const [round, setRound] = useState<OddRound>(() =>
    generateOdd(size, delta, kinds, dots),
  );
  // tile just tapped, while the answer is shown
  const [picked, setPicked] = useState<number | null>(null);

  const click = (i: number) => {
    if (game.done || picked !== null) return;
    PORTAL_SOUNDS.click.play();
    setPicked(i);
    const ok = i === round.odd;
    const last = ok ? game.right() : (game.wrong(), false);
    if (last) return;
    setTimeout(
      () => {
        setPicked(null);
        setRound(generateOdd(size, delta, kinds, dots));
      },
      ok ? RIGHT_MS : WRONG_MS,
    );
  };

  const outline = (i: number) => {
    if (picked === null) return undefined;
    if (i === round.odd) return "4px solid #63c74d";
    if (i === picked) return "4px solid #e43b44";
    return undefined;
  };

  return (
    <PuzzleFrame
      name="oddone"
      seconds={seconds}
      difficulty={difficulty}
      onReset={onReset}
    >
      <div
        className="grid gap-1"
        style={{
          width: BOARD_SIZE,
          height: BOARD_SIZE,
          gridTemplateColumns: `repeat(${size}, 1fr)`,
        }}
      >
        {round.cells.map((c, i) => (
          <div
            key={i}
            onClick={() => click(i)}
            className={`rounded p-[6%] ${picked === null && !game.done ? "cursor-pointer" : ""}`}
            style={{
              background: "#f1f4fa",
              outline: outline(i),
              outlineOffset: -4,
            }}
          >
            <Shape cell={c} />
          </div>
        ))}
      </div>
      <RoundsProgress
        hits={game.hits}
        rounds={game.rounds}
        result={game.result}
      />
    </PuzzleFrame>
  );
};
