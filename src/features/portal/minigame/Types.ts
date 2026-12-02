import type { PUZZLE_TYPES } from "./constants/PuzzleConstants";

export type PuzzleName = (typeof PUZZLE_TYPES)[number];

export type Cell = 0 | 1;
export type pattern = Cell[][];

export type PuzzleDifficulty =
  | "easy"
  | "medium"
  | "hard 1"
  | "hard 2"
  | "hard 3"
  | "hard 4";

export type presentType = "present";
