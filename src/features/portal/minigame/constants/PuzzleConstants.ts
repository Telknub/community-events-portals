import type { PuzzleDifficulty, PuzzleName, pattern } from "../Types";
import { getRepeatedLevels } from "../lib/LevelUtils";
import { NEW_PUZZLE_TIMES, NEW_PUZZLE_TYPES } from "../lib/PuzzleConfig";
import {
  NONOGRAM_5_EASY,
  NONOGRAM_5_HARD,
  NONOGRAM_6_EASY,
  NONOGRAM_6_HARD,
  NONOGRAM_7_EASY,
  NONOGRAM_7_HARD,
} from "./NonogramConstants";

import img1 from "public/world/portal/images/img_1.webp";
import img2 from "public/world/portal/images/img_2.webp";
import img3 from "public/world/portal/images/img_3.webp";
import img4 from "public/world/portal/images/img_4.webp";
// Christmas art by PotatoFather (painted, not pixel art)
import img5 from "public/world/portal/images/img_5.webp";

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
// Seconds per level
export const PUZZLE_TIMES: Record<PuzzleName, Record<string, number>> = {
  sudoku: {
    easy: 60,
    medium: 50,
    "hard 1": 50,
    "hard 2": 45,
    "hard 3": 45,
    "hard 4": 45,
  },
  sliding: {
    easy: 60,
    medium: 55,
    "hard 1": 55,
    "hard 2": 50,
    "hard 3": 50,
    "hard 4": 50,
  },
  jigsaw: {
    easy: 60,
    medium: 55,
    "hard 1": 55,
    "hard 2": 55,
    "hard 3": 50,
    "hard 4": 50,
  },
  pipe: {
    easy: 60,
    medium: 55,
    "hard 1": 65,
    "hard 2": 60,
    "hard 3": 75,
    "hard 4": 70,
  },
  nonogram: {
    easy: 50,
    medium: 50,
    "hard 1": 60,
    "hard 2": 60,
    "hard 3": 75,
    "hard 4": 75,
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
export const PUZZLE_IMGS = [img1, img2, img3, img4, img5];
// Painted art is drawn smooth; the pixel art images stay pixelated
const SMOOTH_PUZZLE_IMGS: string[] = [img5];
export const puzzleImageRendering = (img: string) =>
  SMOOTH_PUZZLE_IMGS.includes(img) ? "auto" : "pixelated";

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

// Jigsaw puzzle: pieces already in place (16 in total) -> 8, 6, 4, 3, 2, 1
export const JIGSAW_PUZZLE_DIFFICULTY = {
  easy: 8,
  medium: 6,
  ...getRepeatedLevels("hard", 4, 4, 1),
} as Record<PuzzleDifficulty, number>;

// Pipe puzzle: grid side -> 5, 5, 6, 6, 7, 7
export const PIPE_PUZZLE_DIFFICULTY = {
  easy: 5,
  medium: 5,
  "hard 1": 6,
  "hard 2": 6,
  "hard 3": 7,
  "hard 4": 7,
} as Record<PuzzleDifficulty, number>;

// Sudoku puzzle: empty cells (of 16) -> 4, 5, 6, 7, 8, 9
export const SUDOKU_DIFFICULTY = {
  easy: 4,
  medium: 5,
  ...getRepeatedLevels("hard", 6, 4, 0, 1),
} as Record<PuzzleDifficulty, number>;

// Sliding Puzzle: shuffle moves -> 4, 6, 8, 9, 10, 11
// Keep it at 11 or less: the shuffle never repeats a position and the shortest loop on a 3x3
// board is 12 moves, so from 12 on it can get stuck forever.
export const SLIDING_PUZZLE_DIFFICULTY = {
  easy: 4,
  medium: 6,
  ...getRepeatedLevels("hard", 8, 4, 0, 1),
} as Record<PuzzleDifficulty, number>;

// Nonogram puzzle: picture size -> 5, 5, 6, 6, 7, 7 (the easier pictures of each size first)
export const NONOGRAM_PUZZLE_DIFFICULTY = {
  easy: NONOGRAM_5_EASY,
  medium: NONOGRAM_5_HARD,
  "hard 1": NONOGRAM_6_EASY,
  "hard 2": NONOGRAM_6_HARD,
  "hard 3": NONOGRAM_7_EASY,
  "hard 4": NONOGRAM_7_HARD,
} as Record<PuzzleDifficulty, Record<string, pattern>>;
