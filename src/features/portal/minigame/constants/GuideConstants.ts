import { translate as t } from "lib/i18n/translate";
import { SUNNYSIDE } from "assets/sunnyside";
import {
  NEW_PUZZLE_TYPES,
  PUZZLE_HINT_KEYS,
  PUZZLE_TITLE_KEYS,
} from "../lib/PuzzleConfig";

import lighthouse from "public/world/portal/images/lighthouse.png";
import point from "public/world/portal/images/point.png";
import resetBtn from "public/world/portal/images/resetbutton_normal.webp";
import nonogramGif from "public/world/portal/images/nonogram-ezgif.gif";
import pipeGif from "public/world/portal/images/pipe-ezgif.gif";
import slidingGif from "public/world/portal/images/sliding-ezgif.gif";
import jigsawGif from "public/world/portal/images/jigsaw-ezgif1.gif";
import sudokuGif from "public/world/portal/images/sudoku-ezgif.gif";

// Guide
export const INSTRUCTIONS: {
  image: string;
  description: string;
  width?: number;
}[] = [
  {
    image: lighthouse,
    description: t("minigame.resource1"),
  },
  {
    image: point,
    description: t("minigame.resource2"),
  },
  {
    image: resetBtn,
    description: t("minigame.resource3"),
  },
  {
    image: SUNNYSIDE.icons.timer,
    description: t("minigame.resource4"),
  },
  {
    image: SUNNYSIDE.icons.heart,
    description: t("minigame.resource5"),
  },
  {
    image: SUNNYSIDE.icons.stopwatch,
    description: t("minigame.resource6"),
  },
  {
    image: SUNNYSIDE.icons.arrow_up,
    description: t("minigame.resource7"),
  },
];

export const RESOURCES_TABLE: {
  image: string;
  description: string;
  width?: number;
}[] = [
  // {
  //   image: arrowDown,
  //   description: t("minigame.power.difficulty"),
  // },
  {
    image: resetBtn,
    description: t("minigame.power.reset"),
  },
  {
    image: SUNNYSIDE.icons.heart,
    description: t("minigame.power.life"),
  },
];

export const PUZZLE_TABLE: {
  image: string;
  description: string;
  width?: number;
}[] = [
  {
    image: sudokuGif,
    description: t("minigame.puzzle1"),
  },
  {
    image: pipeGif,
    description: t("minigame.puzzle2"),
  },
  {
    image: jigsawGif,
    description: t("minigame.puzzle3"),
  },
  {
    image: nonogramGif,
    description: t("minigame.puzzle4"),
  },
  {
    image: slidingGif,
    description: t("minigame.puzzle5"),
  },
  // PLACEHOLDER image for the new puzzles. TODO: real gif
  ...NEW_PUZZLE_TYPES.map((name) => ({
    image: point,
    description: t("minigame.puzzle.guideDescription", {
      title: t(PUZZLE_TITLE_KEYS[name]),
      hint: t(PUZZLE_HINT_KEYS[name]),
    }),
    width: 40,
  })),
];
