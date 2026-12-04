import React, { useEffect, useState } from "react";
import { Button } from "components/ui/Button";
import { PORTAL_SOUNDS } from "../../constants";
import { randInt, range, shuffle } from "../../lib/PuzzleLogic";
import { COPY_PATTERN, levelOf } from "../../lib/PuzzleConfig";
import {
  BOARD_SIZE,
  PuzzleFrame,
  type PuzzleProps,
  RoundsProgress,
  usePuzzleKeys,
  useRounds,
} from "./PuzzleFrame";
import { useAppTranslation } from "lib/i18n/useAppTranslations";

type Rule = (typeof COPY_PATTERN)[number];
/** order = the tiles light up one by one and must be tapped in that order */
type Round = { order: boolean; cells: number[] };
type Phase = "show" | "play" | "reveal";

const newRound = (rule: Rule): Round => {
  const order = Math.random() < rule.order;
  const [lo, hi] = order ? rule.orderLit : rule.lit;
  return {
    order,
    cells: shuffle(range(rule.size * rule.size)).slice(0, randInt(lo, hi)),
  };
};

/** Pause before the first tile of an "in order" round lights up (ms). */
const LEAD_MS = 400;
/** How long the board stays after a round ends, before the next pattern (ms). */
const RIGHT_MS = 700;
const WRONG_MS = 1200;

export const CopyPatternPuzzle: React.FC<PuzzleProps> = ({
  onComplete,
  difficulty,
  seconds,
  onReset,
}) => {
  const { t } = useAppTranslation();
  const rule = COPY_PATTERN[levelOf(difficulty)];
  const { size, show, step } = rule;
  const game = useRounds(rule.rounds, onComplete);
  const [round, setRound] = useState<Round>(() => newRound(rule));
  const [phase, setPhase] = useState<Phase>("show");
  // bumped to play the pattern again (new round or restart)
  const [showKey, setShowKey] = useState(0);
  // "in order" round: position of the tile lit right now (-1 = none)
  const [flash, setFlash] = useState(-1);
  const [found, setFound] = useState<number[]>([]);
  const [missed, setMissed] = useState<number | null>(null);

  useEffect(() => {
    if (!round.order) {
      const timer = setTimeout(() => setPhase("play"), show);
      return () => clearTimeout(timer);
    }
    const timers = round.cells.flatMap((_, k) => [
      setTimeout(() => setFlash(k), LEAD_MS + k * step),
      setTimeout(() => setFlash(-1), LEAD_MS + (k + 0.75) * step),
    ]);
    timers.push(
      setTimeout(() => setPhase("play"), LEAD_MS + round.cells.length * step),
    );
    return () => timers.forEach(clearTimeout);
  }, [round, showKey, show, step]);

  const replay = () => {
    setFound([]);
    setMissed(null);
    setFlash(-1);
    setPhase("show");
    setShowKey((k) => k + 1);
  };

  const nextRound = () => {
    setRound(newRound(rule));
    replay();
  };

  const tap = (i: number) => {
    if (phase !== "play" || game.done || found.includes(i)) return;
    PORTAL_SOUNDS.click.play();
    const ok = round.order
      ? round.cells[found.length] === i
      : round.cells.includes(i);
    if (!ok) {
      game.wrong();
      setMissed(i);
      setPhase("reveal");
      setTimeout(nextRound, WRONG_MS);
      return;
    }
    const next = [...found, i];
    setFound(next);
    if (next.length < round.cells.length) return;
    setPhase("reveal");
    if (!game.right()) setTimeout(nextRound, RIGHT_MS);
  };

  // Restart: clear the taps and show the same pattern again
  const restart = () => {
    if (phase !== "play" || game.done) return;
    replay();
  };
  usePuzzleKeys({ restart });

  const color = (i: number) => {
    if (phase === "show") {
      const lit = round.order
        ? round.cells[flash] === i
        : round.cells.includes(i);
      return lit ? "#feae34" : "#3a4466";
    }
    if (i === missed) return "#e43b44";
    if (found.includes(i)) return "#63c74d";
    // after a mistake, show where the tiles were
    if (phase === "reveal" && round.cells.includes(i)) return "#feae34";
    return "#3a4466";
  };

  const instruction =
    phase === "show"
      ? t(
          round.order
            ? "minigame.copyPattern.order1"
            : "minigame.copyPattern.rule1",
        )
      : t(
          round.order
            ? "minigame.copyPattern.order2"
            : "minigame.copyPattern.rule2",
        );

  return (
    <PuzzleFrame
      name="copypattern"
      seconds={seconds}
      difficulty={difficulty}
      onReset={onReset}
      footer={
        <Button onClick={restart} disabled={phase !== "play" || game.done}>
          {t("minigame.restart")}
        </Button>
      }
    >
      <span className="text-xs md:text-sm font-bold">{instruction}</span>
      <div
        className="grid gap-1"
        style={{
          width: BOARD_SIZE,
          height: BOARD_SIZE,
          // fixed rows: the order numbers must never resize the tiles
          gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
        }}
      >
        {range(size * size).map((i) => (
          <div
            key={i}
            onClick={() => tap(i)}
            className={`rounded flex items-center justify-center overflow-hidden leading-none font-bold text-white text-base md:text-lg transition-colors duration-100 ${phase === "play" ? "cursor-pointer" : ""}`}
            style={{ background: color(i) }}
          >
            {round.order && found.includes(i) ? found.indexOf(i) + 1 : ""}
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
