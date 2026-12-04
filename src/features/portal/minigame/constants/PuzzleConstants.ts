import type { PuzzleDifficulty, PuzzleName, pattern } from "../Types";
import { getRepeatedLevels } from "../lib/LevelUtils";
import { NEW_PUZZLE_TIMES, NEW_PUZZLE_TYPES } from "../lib/PuzzleConfig";
import {
  NONOGRAM_PATTERNS_EASY,
  NONOGRAM_PATTERNS_HARD,
} from "./NonogramConstants";

import img1 from "public/world/portal/images/img1.webp";
import img2 from "public/world/portal/images/img2.webp";
import img3 from "public/world/portal/images/img3.jpg";
import img4 from "public/world/portal/images/img4.png";

// Puzzle
export const PUZZLE_POINTS_CONFIG = [
  { x: 313, y: 466 },
  { x: 380, y: 466 },
  { x: 457, y: 450 },
  { x: 432, y: 368 },
  { x: 345, y: 367 },
];
export const PATH_PUZZLE_POINTS = [
  [{ x: PUZZLE_POINTS_CONFIG[0].x, y: PUZZLE_POINTS_CONFIG[0].y }],
  [{ x: PUZZLE_POINTS_CONFIG[1].x, y: PUZZLE_POINTS_CONFIG[1].y - 3 }],
  [
    { x: 416, y: 452 },
    { x: PUZZLE_POINTS_CONFIG[2].x, y: PUZZLE_POINTS_CONFIG[2].y - 3 },
  ],
  [
    { x: 452, y: 377 },
    { x: PUZZLE_POINTS_CONFIG[3].x, y: PUZZLE_POINTS_CONFIG[3].y - 3 },
  ],
  [{ x: PUZZLE_POINTS_CONFIG[4].x, y: PUZZLE_POINTS_CONFIG[4].y - 3 }],
];
export const PUZZLE_TYPES = [
  "sudoku",
  "sliding",
  "jigsaw",
  "pipe",
  "nonogram",
  ...NEW_PUZZLE_TYPES,
] as const;
export const PUZZLE_TIMES: Record<PuzzleName, Record<string, number>> = {
  sudoku: {
    easy: 60,
    medium: 45,
    ...getRepeatedLevels("hard", 45, 4, 10),
  },
  sliding: {
    easy: 60,
    medium: 45,
    ...getRepeatedLevels("hard", 45, 4, 10),
  },
  jigsaw: {
    easy: 60,
    medium: 45,
    ...getRepeatedLevels("hard", 45, 4, 10),
  },
  pipe: {
    easy: 60,
    medium: 45,
    ...getRepeatedLevels("hard", 45, 4, 10),
  },
  nonogram: {
    easy: 60,
    medium: 45,
    ...getRepeatedLevels("hard", 45, 4, 10),
  },
  // New puzzles: per-puzzle times live in lib/PuzzleConfig.ts
  ...NEW_PUZZLE_TIMES,
};

// Puzzle config
export const RESET_ATTEMPTS = 3;
// The puzzle timer ticks (sound) only during its last seconds
export const PUZZLE_TICK_SECONDS = 10;
export const VICTORY_TEXT = {
  Sudoku: "You've uncovered the Owl's secret!",
  SlidingPuzzle: "The Owl watches, puzzle complete!",
};
export const PUZZLE_IMGS = [img1, img2, img3, img4];

// Ranked mode: difficulty of the Nth puzzle of a run (index 0 = 1st puzzle).
// Every puzzle after the last entry keeps the last difficulty.
export const DIFFICULTY_CURVE: PuzzleDifficulty[] = [
  "easy",
  "medium",
  "hard 1",
  "hard 2",
  "hard 3",
  "hard 4",
];
export const getPuzzleDifficulty = (puzzleIndex: number): PuzzleDifficulty =>
  DIFFICULTY_CURVE[
    Math.min(Math.max(0, puzzleIndex), DIFFICULTY_CURVE.length - 1)
  ];

// Jigsaw puzzle
export const JIGSAW_PUZZLE_DIFFICULTY = {
  easy: 8,
  medium: 4,
  ...getRepeatedLevels("hard", 2, 4),
} as Record<PuzzleDifficulty, number>;

// Pipe puzzle
export const PIPE_PUZZLE_DIFFICULTY = {
  easy: 5,
  medium: 6,
  ...getRepeatedLevels("hard", 7, 4),
} as Record<PuzzleDifficulty, number>;

// Sudoku puzzle
export const SUDOKU_DIFFICULTY = {
  easy: 4,
  medium: 5,
  ...getRepeatedLevels("hard", 6, 4),
} as Record<PuzzleDifficulty, number>;

// Sliding Puzzle
export const SLIDING_PUZZLE_DIFFICULTY = {
  easy: 4,
  medium: 6,
  ...getRepeatedLevels("hard", 8, 4),
} as Record<PuzzleDifficulty, number>;

// Nonogram puzzle
export const NONOGRAM_PUZZLE_DIFFICULTY = {
  easy: NONOGRAM_PATTERNS_EASY,
  medium: NONOGRAM_PATTERNS_EASY,
  ...getRepeatedLevels("hard", NONOGRAM_PATTERNS_HARD, 4),
} as Record<PuzzleDifficulty, Record<string, pattern>>;
