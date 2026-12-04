import React, { useState } from "react";
import { Button } from "components/ui/Button";
import { SUNNYSIDE } from "assets/sunnyside";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { PORTAL_SOUNDS } from "../../constants";
import {
  LASER_BLOCK,
  LASER_GATE,
  type LaserPuzzle as LaserData,
  isLaserGate,
  isLaserMirror,
  isOneSided,
  pickLaser,
  traceLaser,
  turnMirror,
} from "../../lib/PuzzleLogic";
import { LASER_LEVELS } from "../../lib/LaserLevels";
import { levelOf } from "../../lib/PuzzleConfig";
import {
  BOARD_SIZE,
  PuzzleFrame,
  type PuzzleProps,
  useFinish,
  usePuzzleKeys,
} from "./PuzzleFrame";
import star from "public/world/portal/images/star.webp";
import starShine from "public/world/portal/images/star_shine.webp";
import santaHead from "public/world/portal/images/santa_head_icon.webp";
import tree from "public/world/portal/images/SudokuTree.webp";

const GATE_ICONS = [
  SUNNYSIDE.icons.arrow_up,
  SUNNYSIDE.icons.arrow_right,
  SUNNYSIDE.icons.arrow_down,
  SUNNYSIDE.icons.arrow_left,
];

/** Brown (non-reflecting) side of a one-sided mirror: offset of the back line, per state 3..6. */
const BACK_OFFSET: Record<number, [number, number]> = {
  3: [0.08, 0.08], // "/" reflecting top-left -> back bottom-right
  4: [-0.08, 0.08], // "\" reflecting top-right -> back bottom-left
  5: [-0.08, -0.08], // "/" reflecting bottom-right -> back top-left
  6: [0.08, -0.08], // "\" reflecting bottom-left -> back top-right
};

const MirrorLine: React.FC<{
  x: number;
  y: number;
  slash: boolean;
  dx?: number;
  dy?: number;
  stroke: string;
  width: number;
}> = ({ x, y, slash, dx = 0, dy = 0, stroke, width }) => (
  <line
    x1={x + 0.18 + dx}
    y1={y + (slash ? 0.82 : 0.18) + dy}
    x2={x + 0.82 + dx}
    y2={y + (slash ? 0.18 : 0.82) + dy}
    stroke={stroke}
    strokeWidth={width}
    strokeLinecap="round"
  />
);

export const LaserPuzzle: React.FC<PuzzleProps> = ({
  onComplete,
  difficulty,
  seconds,
  onReset,
}) => {
  const { t } = useAppTranslation();
  const [puzzle] = useState<LaserData>(() =>
    pickLaser(LASER_LEVELS[levelOf(difficulty)]),
  );
  const { size } = puzzle;
  const [mirrors, setMirrors] = useState<number[]>(puzzle.mirrors);
  const finish = useFinish(onComplete);
  const { pts, hit } = traceLaser(mirrors, size, puzzle.row, puzzle.target);
  const changed = mirrors.some((m, i) => m !== puzzle.mirrors[i]);

  const turn = (i: number) => {
    if (hit || !isLaserMirror(mirrors[i])) return;
    PORTAL_SOUNDS.click.play();
    const next = mirrors.map((m, k) => (k === i ? turnMirror(m) : m));
    setMirrors(next);
    if (traceLaser(next, size, puzzle.row, puzzle.target).hit) finish();
  };

  const restart = () => {
    if (hit || !changed) return;
    setMirrors(puzzle.mirrors);
  };
  // PC: R = restart
  usePuzzleKeys({ restart });

  const tx = (puzzle.target % size) + 0.5;
  const ty = Math.floor(puzzle.target / size) + 0.5;

  return (
    <PuzzleFrame
      name="laser"
      seconds={seconds}
      difficulty={difficulty}
      onReset={onReset}
      footer={
        <Button onClick={restart} disabled={hit || !changed}>
          {t("minigame.restart")}
        </Button>
      }
    >
      <svg
        viewBox={`-0.6 0 ${size + 0.6} ${size}`}
        style={{ width: BOARD_SIZE, height: BOARD_SIZE, background: "#1b1f33" }}
      >
        {Array.from({ length: size * size }, (_, i) => {
          const x = i % size;
          const y = Math.floor(i / size);
          const m = mirrors[i];
          const mirror = isLaserMirror(m);
          const slash = m === 1 || m === 3 || m === 5;
          return (
            <g
              key={i}
              onClick={() => turn(i)}
              className={mirror && !hit ? "cursor-pointer" : undefined}
            >
              <rect
                x={x + 0.04}
                y={y + 0.04}
                width={0.92}
                height={0.92}
                rx={0.08}
                fill={mirror ? "#3a4466" : "#262b44"}
              />
              {mirror && (
                <MirrorLine
                  x={x}
                  y={y}
                  slash={slash}
                  stroke="#8ecbea"
                  width={0.12}
                />
              )}
              {/* one-sided mirror: thin brown line on the side that doesn't reflect */}
              {isOneSided(m) && (
                <MirrorLine
                  x={x}
                  y={y}
                  slash={slash}
                  dx={BACK_OFFSET[m][0]}
                  dy={BACK_OFFSET[m][1]}
                  stroke="#b86f50"
                  width={0.07}
                />
              )}
              {m === LASER_BLOCK && (
                <image
                  href={tree}
                  x={x + 0.15}
                  y={y + 0.15}
                  width={0.7}
                  height={0.7}
                  preserveAspectRatio="xMidYMid meet"
                  style={{ pointerEvents: "none" }}
                />
              )}
              {isLaserGate(m) && (
                <image
                  href={GATE_ICONS[m - LASER_GATE]}
                  x={x + 0.25}
                  y={y + 0.25}
                  width={0.5}
                  height={0.5}
                  preserveAspectRatio="xMidYMid meet"
                  style={{ pointerEvents: "none", imageRendering: "pixelated" }}
                />
              )}
            </g>
          );
        })}
        <polyline
          points={pts.map(([x, y]) => `${x},${y}`).join(" ")}
          fill="none"
          stroke="#ff4d4d"
          strokeWidth={0.1}
          strokeLinejoin="round"
          style={{
            filter: "drop-shadow(0 0 0.12px #ff4d4d)",
            pointerEvents: "none",
          }}
        />
        <image
          href={santaHead}
          x={-0.55}
          y={puzzle.row + 0.2}
          width={0.45}
          height={0.6}
          preserveAspectRatio="xMidYMid meet"
          style={{ pointerEvents: "none" }}
        />
        <image
          href={hit ? starShine : star}
          x={tx - 0.35}
          y={ty - 0.35}
          width={0.6}
          height={0.6}
          preserveAspectRatio="xMidYMid meet"
          style={{ pointerEvents: "none" }}
        />
      </svg>
    </PuzzleFrame>
  );
};
