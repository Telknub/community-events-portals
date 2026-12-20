/**
 * Config for the NEW puzzles (times, difficulty tables, texts).
 * No runtime imports on purpose: Constants.ts imports this file, so this one must not import
 * Constants. Type-only imports are fine (they disappear at build time).
 *
 * Every table below is indexed by "level":
 *   0 = easy, 1 = medium, 2 = hard 1, 3 = hard 2, 4 = hard 3, 5 = hard 4
 */
import type { TranslationKeys } from "lib/i18n/dictionaries/types";

export const LEVELS = [
  "easy",
  "medium",
  "hard 1",
  "hard 2",
  "hard 3",
  "hard 4",
];
export const levelOf = (difficulty: string): number =>
  Math.max(0, LEVELS.indexOf(difficulty));

/**
 * Display names (i18n keys). The internal keys ("hard 1" ... "hard 4") are used by PUZZLE_TIMES,
 * the difficulty tables and the state machine, so only what the player SEES changes.
 * Single source for every place that shows a difficulty (HUD, puzzle bar, free play).
 */
export const DIFFICULTY_NAME_KEYS: Record<string, TranslationKeys> = {
  easy: "minigame.difficulty.easy",
  medium: "minigame.difficulty.medium",
  "hard 1": "minigame.difficulty.hard1",
  "hard 2": "minigame.difficulty.hard2",
  "hard 3": "minigame.difficulty.hard3",
  "hard 4": "minigame.difficulty.hard4",
};
/**
 * Free play: points for the FIRST completion of a puzzle at each difficulty (2/4/6/8/11/14).
 * A puzzle completed from Easy to Insane gives 45, so 4 full puzzles reach the 180 prize tier.
 */
export const DIFFICULTY_POINTS: Record<string, number> = {
  easy: 2,
  medium: 4,
  "hard 1": 6,
  "hard 2": 8,
  "hard 3": 11,
  "hard 4": 14,
};
export const difficultyPoints = (difficulty: string): number =>
  DIFFICULTY_POINTS[difficulty] ?? 1;

export const difficultyNameKey = (difficulty: string): TranslationKeys =>
  DIFFICULTY_NAME_KEYS[difficulty] ?? DIFFICULTY_NAME_KEYS.easy;

export const NEW_PUZZLE_TYPES = [
  "unblock",
  "ice",
  "sokoban",
  "laser",
  "copypattern",
  "sum10",
  "sequence",
  "oddone",
  "magicsquare",
] as const;
export type NewPuzzleName = (typeof NEW_PUZZLE_TYPES)[number];

const times = (...v: number[]): Record<string, number> =>
  LEVELS.reduce(
    (acc, level, i) => ({ ...acc, [level]: v[i] }),
    {} as Record<string, number>,
  );

// Seconds available per level. TODO: tune after playtesting.
export const NEW_PUZZLE_TIMES: Record<NewPuzzleName, Record<string, number>> = {
  unblock: times(70, 65, 65, 60, 60, 60),
  ice: times(45, 45, 45, 45, 40, 40),
  sokoban: times(75, 70, 70, 65, 65, 60),
  laser: times(45, 45, 45, 45, 45, 45),
  copypattern: times(45, 45, 45, 45, 40, 40),
  sum10: times(60, 60, 60, 55, 55, 55),
  sequence: times(45, 45, 45, 40, 40, 40),
  oddone: times(45, 45, 45, 45, 40, 40),
  magicsquare: times(75, 70, 65, 75, 70, 65),
};

// ---------------------------------------------------------------------------
// Difficulty tables (index = level)
// ---------------------------------------------------------------------------

/**
 * Unblock boards come from lib/UnblockLevels.ts, built with these rules.
 * Do not change these values without generating the levels again: the boards would no longer
 * match them.
 *  - min / max = shortest solution, in moves (sliding a car any distance = 1 move)
 *  - cars      = number of cars on the board (Santa included)
 *  - involved  = at least this many different cars move in the shortest solution
 */
export const UNBLOCK = [
  { min: 3, max: 5, cars: [5, 8], involved: 2 },
  { min: 6, max: 8, cars: [6, 10], involved: 3 },
  { min: 9, max: 11, cars: [7, 11], involved: 4 },
  { min: 12, max: 14, cars: [8, 12], involved: 5 },
  { min: 15, max: 18, cars: [9, 13], involved: 6 },
  { min: 19, max: 25, cars: [9, 14], involved: 7 },
];

/**
 * Ice Slide boards come from lib/IceLevels.ts, built with these rules.
 * Do not change these values without generating the levels again: the boards would no longer
 * match them.
 *  - rocks  = trees on the board; arrows = arrow tiles (they send the player their way)
 *  - min / max = shortest solution, in moves
 *  - arrowHits = the shortest solution crosses at least this many arrows
 */
export const ICE = [
  { size: 5, rocks: [4, 7], arrows: [0, 1], min: 3, max: 5, arrowHits: 0 },
  { size: 6, rocks: [5, 9], arrows: [1, 2], min: 4, max: 6, arrowHits: 1 },
  { size: 6, rocks: [6, 10], arrows: [2, 3], min: 5, max: 7, arrowHits: 1 },
  { size: 7, rocks: [8, 13], arrows: [2, 4], min: 6, max: 9, arrowHits: 2 },
  { size: 7, rocks: [9, 14], arrows: [3, 5], min: 8, max: 11, arrowHits: 2 },
  { size: 8, rocks: [11, 18], arrows: [4, 6], min: 10, max: 14, arrowHits: 3 },
];

/**
 * Gift Pusher boards come from lib/SokobanLevels.ts, built with these rules.
 * Do not change these values without generating the levels again: the boards would no longer
 * match them.
 *  - size / boxes = board side and number of gifts
 *  - min / max    = shortest solution, in pushes (walking is free); no gift starts on a target
 *  - walls        = trees on the board: [count at the start, most allowed]
 */
export const SOKOBAN = [
  { size: 5, boxes: 1, min: 5, max: 8, walls: [4, 8] },
  { size: 5, boxes: 2, min: 8, max: 11, walls: [4, 8] },
  { size: 6, boxes: 2, min: 11, max: 15, walls: [6, 12] },
  { size: 6, boxes: 3, min: 15, max: 20, walls: [6, 12] },
  { size: 7, boxes: 3, min: 19, max: 25, walls: [8, 16] },
  { size: 7, boxes: 4, min: 24, max: 32, walls: [8, 16] },
];

/**
 * Laser boards come from lib/LaserLevels.ts, built with these rules.
 * Do not change these values without generating the levels again: the boards would no longer
 * match them.
 *  - mirrors  = mirrors on the board; oneSided = share of them with a brown (blocking) side
 *  - blocks   = cells that stop the beam; gates = one-way cells (beam passes one way only)
 *  - turns    = mirrors the beam bounces on in the (only) solution
 *  - wrong    = at least this many of those mirrors start in the wrong position
 */
export const LASER = [
  {
    size: 5,
    mirrors: [4, 6],
    oneSided: 0,
    blocks: [0, 1],
    gates: [0, 0],
    turns: [2, 3],
    wrong: 2,
  },
  {
    size: 5,
    mirrors: [5, 7],
    oneSided: 0.25,
    blocks: [1, 2],
    gates: [0, 1],
    turns: [3, 4],
    wrong: 2,
  },
  {
    size: 6,
    mirrors: [7, 9],
    oneSided: 0.35,
    blocks: [1, 3],
    gates: [1, 2],
    turns: [4, 5],
    wrong: 3,
  },
  {
    size: 6,
    mirrors: [8, 11],
    oneSided: 0.5,
    blocks: [2, 3],
    gates: [1, 2],
    turns: [5, 6],
    wrong: 4,
  },
  {
    size: 7,
    mirrors: [10, 13],
    oneSided: 0.5,
    blocks: [2, 4],
    gates: [2, 3],
    turns: [6, 8],
    wrong: 5,
  },
  {
    size: 7,
    mirrors: [12, 15],
    oneSided: 0.6,
    blocks: [3, 5],
    gates: [2, 4],
    turns: [8, 10],
    wrong: 6,
  },
];

/**
 * Pattern: several rounds; a wrong tap costs one correct round (none lost at 0).
 *  - size  = grid side; lit = [fewest, most] lit tiles
 *  - show  = milliseconds the pattern stays visible
 *  - order = chance of an "in order" round: the tiles light up one by one and must be tapped
 *            in the same order; orderLit = how many tiles light up then, step = ms per tile
 */
export const COPY_PATTERN = [
  {
    size: 3,
    lit: [3, 4],
    show: 2500,
    rounds: 2,
    order: 0,
    orderLit: [3, 3],
    step: 600,
  },
  {
    size: 3,
    lit: [4, 5],
    show: 2500,
    rounds: 2,
    order: 0.25,
    orderLit: [3, 4],
    step: 600,
  },
  {
    size: 4,
    lit: [5, 6],
    show: 2500,
    rounds: 2,
    order: 0.3,
    orderLit: [4, 5],
    step: 550,
  },
  {
    size: 4,
    lit: [6, 7],
    show: 2100,
    rounds: 3,
    order: 0.4,
    orderLit: [4, 6],
    step: 550,
  },
  {
    size: 5,
    lit: [7, 9],
    show: 2500,
    rounds: 3,
    order: 0.4,
    orderLit: [5, 6],
    step: 500,
  },
  {
    size: 5,
    lit: [8, 10],
    show: 2100,
    rounds: 3,
    order: 0.5,
    orderLit: [5, 7],
    step: 500,
  },
];

export const SUM10 = [
  { w: 4, h: 4 },
  { w: 5, h: 4 },
  { w: 5, h: 5 },
  { w: 6, h: 5 },
  { w: 6, h: 6 },
  { w: 7, h: 6 },
];

/** Sequence: rounds to get right; a wrong answer costs one (none lost at 0). Kinds per level: SEQ_POOLS. */
export const SEQUENCE = [
  { rounds: 2 },
  { rounds: 2 },
  { rounds: 3 },
  { rounds: 3 },
  { rounds: 3 },
  { rounds: 3 },
];

/**
 * Odd One Out: rounds to get right; a wrong tile costs one (none lost at 0).
 *  - delta = how different the odd tile is (rotation degrees, size scales with it)
 *  - kinds = what can differ: shape, size, rot (rotation), dots (one dot more or less)
 *  - dots = how many dots the tiles have in a "dots" round
 */
export const ODD_ONE: {
  size: number;
  rounds: number;
  delta: number;
  kinds: string[];
  dots: [number, number];
}[] = [
  { size: 3, rounds: 2, delta: 50, kinds: ["shape", "size"], dots: [2, 3] },
  {
    size: 3,
    rounds: 3,
    delta: 38,
    kinds: ["shape", "size", "dots"],
    dots: [2, 3],
  },
  {
    size: 4,
    rounds: 3,
    delta: 25,
    kinds: ["size", "rot", "dots"],
    dots: [3, 5],
  },
  {
    size: 4,
    rounds: 3,
    delta: 18,
    kinds: ["size", "rot", "dots"],
    dots: [4, 6],
  },
  {
    size: 5,
    rounds: 3,
    delta: 13,
    kinds: ["size", "rot", "dots"],
    dots: [5, 7],
  },
  {
    size: 5,
    rounds: 4,
    delta: 10,
    kinds: ["size", "rot", "dots"],
    dots: [6, 8],
  },
];

/**
 * Magic Square. 3x3 uses the numbers start, start + step, ... (so the target sum changes);
 * 4x4 uses 1 ... 16 from the 880 squares in lib/MagicSquares.ts.
 *  - givens = numbers already placed
 */
export const MAGIC_SQUARE = [
  { n: 3, givens: 5, start: [1, 1], step: [1, 1] },
  { n: 3, givens: 4, start: [1, 6], step: [1, 1] },
  { n: 3, givens: 3, start: [1, 10], step: [1, 2] },
  { n: 4, givens: 11, start: [1, 1], step: [1, 1] },
  { n: 4, givens: 10, start: [1, 1], step: [1, 1] },
  { n: 4, givens: 9, start: [1, 1], step: [1, 1] },
];

// ---------------------------------------------------------------------------
// Shared palette
// ---------------------------------------------------------------------------
export const PUZZLE_COLORS = [
  "#e43b44", // red
  "#0099db", // blue
  "#63c74d", // green
  "#feae34", // yellow
  "#b55088", // purple
  "#f77622", // orange
  "#2ce8f5", // cyan
  "#8b9bb4", // gray
];

// ---------------------------------------------------------------------------
// Texts (i18n keys, see i18n/dictionaryMinigame.json)
// ---------------------------------------------------------------------------
/** Title of every puzzle (free-play menu, puzzle frame, guide). */
export const PUZZLE_TITLE_KEYS: Record<string, TranslationKeys> = {
  sudoku: "minigame.puzzle.sudoku.title",
  sliding: "minigame.puzzle.sliding.title",
  jigsaw: "minigame.puzzle.jigsaw.title",
  pipe: "minigame.puzzle.pipe.title",
  nonogram: "minigame.puzzle.nonogram.title",
  unblock: "minigame.puzzle.unblock.title",
  ice: "minigame.puzzle.ice.title",
  sokoban: "minigame.puzzle.sokoban.title",
  laser: "minigame.puzzle.laser.title",
  copypattern: "minigame.puzzle.copypattern.title",
  sum10: "minigame.puzzle.sum10.title",
  sequence: "minigame.puzzle.sequence.title",
  oddone: "minigame.puzzle.oddone.title",
  magicsquare: "minigame.puzzle.magicsquare.title",
};

/** Puzzles drawn with PuzzleFrame: the new ones plus the reworked Nonogram. */
export type FramePuzzleName = NewPuzzleName | "nonogram";

/** One-line hint shown under the title of the puzzles drawn with PuzzleFrame. */
export const PUZZLE_HINT_KEYS: Record<FramePuzzleName, TranslationKeys> = {
  nonogram: "minigame.puzzle.nonogram.hint",
  unblock: "minigame.puzzle.unblock.hint",
  ice: "minigame.puzzle.ice.hint",
  sokoban: "minigame.puzzle.sokoban.hint",
  laser: "minigame.puzzle.laser.hint",
  copypattern: "minigame.puzzle.copypattern.hint",
  sum10: "minigame.puzzle.sum10.hint",
  sequence: "minigame.puzzle.sequence.hint",
  oddone: "minigame.puzzle.oddone.hint",
  magicsquare: "minigame.puzzle.magicsquare.hint",
};
