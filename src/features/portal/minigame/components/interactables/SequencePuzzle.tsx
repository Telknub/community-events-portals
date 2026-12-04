import React, { useState } from "react";
import { Button } from "components/ui/Button";
import { PORTAL_SOUNDS } from "../../constants";
import { generateSequence } from "../../lib/PuzzleLogic";
import { SEQUENCE, levelOf } from "../../lib/PuzzleConfig";
import {
  BOARD_SIZE,
  PuzzleFrame,
  type PuzzleProps,
  RoundsProgress,
  useRounds,
} from "./PuzzleFrame";

/** How long the answer stays on screen before the next sequence (ms): short when right. */
const RIGHT_MS = 350;
const WRONG_MS = 900;

export const SequencePuzzle: React.FC<PuzzleProps> = ({
  onComplete,
  difficulty,
  seconds,
  onReset,
}) => {
  const level = levelOf(difficulty);
  const game = useRounds(SEQUENCE[level].rounds, onComplete);
  const [puzzle, setPuzzle] = useState(() => generateSequence(level));
  // the option just picked, while the answer is shown
  const [picked, setPicked] = useState<number | null>(null);

  const answer = (v: number) => {
    if (game.done || picked !== null) return;
    PORTAL_SOUNDS.click.play();
    setPicked(v);
    const ok = v === puzzle.answer;
    const last = ok ? game.right() : (game.wrong(), false);
    if (last) return;
    setTimeout(
      () => {
        setPicked(null);
        setPuzzle(generateSequence(level));
      },
      ok ? RIGHT_MS : WRONG_MS,
    );
  };

  const revealed = picked !== null;
  const right = picked === puzzle.answer;
  const tile =
    "flex items-center justify-center rounded font-bold min-w-[2.8rem] h-[2.8rem] px-1 text-base md:text-lg";

  return (
    <PuzzleFrame
      name="sequence"
      seconds={seconds}
      difficulty={difficulty}
      onReset={onReset}
    >
      <div
        className="flex flex-row flex-wrap items-center justify-center gap-2 min-h-[6.4rem]"
        style={{ width: BOARD_SIZE }}
      >
        {puzzle.terms.map((t, i) => (
          <div key={i} className={tile} style={{ background: "#dfe6f2" }}>
            {t}
          </div>
        ))}
        <div
          className={tile}
          style={{
            background: !revealed ? "#feae34" : right ? "#63c74d" : "#e43b44",
            color: revealed ? "white" : undefined,
          }}
        >
          {revealed ? puzzle.answer : "?"}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2" style={{ width: BOARD_SIZE }}>
        {puzzle.options.map((o) => (
          <Button
            key={o}
            onClick={() => answer(o)}
            disabled={game.done || (revealed && o !== picked)}
          >
            {o}
          </Button>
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
