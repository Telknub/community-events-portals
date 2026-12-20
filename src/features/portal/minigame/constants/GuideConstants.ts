import { translate as t } from "lib/i18n/translate";
import { SUNNYSIDE } from "assets/sunnyside";
import {
  NEW_PUZZLE_TYPES,
  PUZZLE_HINT_KEYS,
  PUZZLE_TITLE_KEYS,
  type NewPuzzleName,
} from "../lib/PuzzleConfig";

import controlsIcon from "public/world/base/key.png";
import sleigh from "public/world/portal/images/sleigh.gif";
import present from "public/world/portal/images/gift-red.webp";
import resetBtn from "public/world/portal/images/resetbutton_normal.webp";
import nonogramGif from "public/world/portal/images/nonogram-ezgif.gif";
import pipeGif from "public/world/portal/images/pipe-ezgif.gif";
import slidingGif from "public/world/portal/images/sliding-ezgif.gif";
import jigsawGif from "public/world/portal/images/jigsaw-ezgif1.gif";
import sudokuGif from "public/world/portal/images/sudoku-ezgif.gif";
import unblockGif from "public/world/portal/images/unblock-guide.gif";
import iceGif from "public/world/portal/images/ice-guide.gif";
import sokobanGif from "public/world/portal/images/sokoban-guide.gif";
import laserGif from "public/world/portal/images/laser-guide.gif";
import copyPatternGif from "public/world/portal/images/copypattern-guide.gif";
import sum10Gif from "public/world/portal/images/sum10-guide.gif";
import sequenceGif from "public/world/portal/images/sequence-guide.gif";
import oddOneGif from "public/world/portal/images/oddone-guide.gif";
import magicSquareGif from "public/world/portal/images/magicsquare-guide.gif";

/** Guide gif of each new puzzle (recorded in normal mode, Easy). */
const NEW_PUZZLE_GIFS: Record<NewPuzzleName, string> = {
  unblock: unblockGif,
  ice: iceGif,
  sokoban: sokobanGif,
  laser: laserGif,
  copypattern: copyPatternGif,
  sum10: sum10Gif,
  sequence: sequenceGif,
  oddone: oddOneGif,
  magicsquare: magicSquareGif,
};

// Guide
export const INSTRUCTIONS: {
  image: string;
  description: string;
  width?: number;
}[] = [
  {
    image: sleigh,
    description: t("minigame.resource1"),
  },
  {
    image: present,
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
    image: SUNNYSIDE.icons.stopwatch,
    description: t("minigame.resource6"),
  },
  {
    image: controlsIcon,
    description: t("minigame.resource5"),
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
  ...NEW_PUZZLE_TYPES.map((name) => ({
    image: NEW_PUZZLE_GIFS[name],
    description: t("minigame.puzzle.guideDescription", {
      title: t(PUZZLE_TITLE_KEYS[name]),
      hint: t(PUZZLE_HINT_KEYS[name]),
    }),
  })),
];
