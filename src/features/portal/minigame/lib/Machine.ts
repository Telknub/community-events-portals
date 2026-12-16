import { OFFLINE_FARM } from "features/game/lib/landData";
import {
  type ActorRefFrom,
  type SnapshotFrom,
  assign,
  fromPromise,
  setup,
} from "xstate";
import { CONFIG } from "lib/config";
import { decodeToken } from "features/auth/actions/login";
import {
  FREE_DAILY_ATTEMPTS,
  GAME_SECONDS,
  GAME_LIVES,
  PORTAL_NAME,
  RESET_ATTEMPTS,
  REVIVE_FLOWER_COST,
  REVIVE_MAX_PER_RUN,
  REVIVE_SCORE_MULTIPLIER,
} from "../constants";
import type { PuzzleDifficulty } from "../Types";
import type { GameState } from "features/game/types/game";
import { purchaseMinigameItem } from "features/game/events/minigames/purchaseMinigameItem";
import { startMinigameAttempt } from "features/game/events/minigames/startMinigameAttempt";
import { submitMinigameScore } from "features/game/events/minigames/submitMinigameScore";
import { submitScore, startAttempt } from "features/portal/lib/portalUtil";
import { getUrl, loadPortal } from "features/portal/actions/loadPortal";
import { getAttemptsLeft, getUnlimitedAttemptsSfl } from "./Utils";

const getJWT = () => {
  const code = new URLSearchParams(window.location.search).get("jwt");
  return code;
};

export interface Context {
  id: number;
  jwt: string | null;
  isJoystickActive: boolean;
  state: GameState | undefined;
  score: number;
  lastScore: number;
  endAt: number;
  attemptsLeft: number;
  lives: number;
  validations: Record<string, boolean>;
  isTraining: boolean;
  isFreePlay: boolean;
  pendingRevive: boolean;
  revivesUsed: number;
  revivePausedAt?: number;

  resetAttempts: number;
  difficulty: PuzzleDifficulty;
}

// type UnlockAchievementsEvent = {
//   type: "UNLOCKED_ACHIEVEMENTS";
//   achievementNames: AchievementsName[];
// };

type SetJoystickActiveEvent = {
  type: "SET_JOYSTICK_ACTIVE";
  isJoystickActive: boolean;
};

type PurchaseRestockEvent = {
  type: "PURCHASED_RESTOCK";
  sfl: number;
};

type PurchaseUnlimitedEvent = {
  type: "PURCHASED_UNLIMITED";
  sfl: number;
};

type PurchaseReviveEvent = {
  type: "PURCHASED_REVIVE";
  sfl: number;
};

type GainPointsEvent = {
  type: "GAIN_POINTS";
  points?: number;
};

type LoseLifeEvent = {
  type: "LOSE_LIFE";
};

type SetValidationsEvent = {
  type: "SET_VALIDATIONS";
  validation: string;
};

type UseResetEvent = {
  type: "USE_RESET";
};

type UsePowerEvent = {
  type: "USE_POWER";
  power: string;
};

type SetDifficultyEvent = {
  type: "SET_DIFFICULTY";
  difficulty: PuzzleDifficulty;
};

export type PortalEvent =
  | SetJoystickActiveEvent
  | { type: "START" }
  | { type: "CLAIM" }
  | { type: "CANCEL_PURCHASE" }
  | PurchaseRestockEvent
  | PurchaseUnlimitedEvent
  | { type: "RETRY" }
  | { type: "CONTINUE" }
  | { type: "CONTINUE_TRAINING" }
  | { type: "CONTINUE_FREE_PLAY" }
  | { type: "END_GAME_EARLY" }
  | { type: "GAME_OVER" }
  | { type: "PLAYER_DIED" }
  | PurchaseReviveEvent
  | GainPointsEvent
  | LoseLifeEvent
  | SetValidationsEvent
  | UseResetEvent
  | UsePowerEvent
  | SetDifficultyEvent;

export type PortalState = {
  value:
    | "initialising"
    | "error"
    | "ready"
    | "unauthorised"
    | "loading"
    | "introduction"
    | "playing"
    | "gameOver"
    | "winner"
    | "loser"
    | "complete"
    | "starting"
    | "noAttempts";
  context: Context;
};

export type MachineInterpreter = ActorRefFrom<typeof portalMachine>;

export type PortalMachineState = SnapshotFrom<typeof portalMachine>;

const VALIDATIONS = {};

const REVIVE_RESET = {
  pendingRevive: false,
  revivesUsed: 0,
  revivePausedAt: undefined,
};

export const getRevivedScore = (score: number) =>
  Math.round(score * REVIVE_SCORE_MULTIPLIER * 100) / 100;

const canRevive = (context: Context) =>
  !context.isTraining &&
  !context.isFreePlay &&
  REVIVE_FLOWER_COST > 0 &&
  context.revivesUsed < REVIVE_MAX_PER_RUN &&
  !context.pendingRevive;

const submitRunScore = (context: Context, ranked: boolean) => {
  submitScore({ score: context.score, ranked });
  return submitMinigameScore({
    state: context.state as GameState,
    action: {
      type: "minigame.scoreSubmitted",
      score: Math.round(context.score),
      id: PORTAL_NAME,
    },
  });
};

const purchaseItem = (context: Context, sfl: number) =>
  purchaseMinigameItem({
    state: context.state as GameState,
    action: {
      id: PORTAL_NAME,
      sfl,
      type: "minigame.itemPurchased",
      items: {},
    },
  });

const startRunAttempt = (context: Context) => {
  startAttempt();
  return startMinigameAttempt({
    state: context.state as GameState,
    action: {
      type: "minigame.attemptStarted",
      id: PORTAL_NAME,
    },
  });
};

export const portalMachine = setup({
  types: {} as {
    context: Context;
    events: PortalEvent;
  },
  actors: {
    loadPortalGame: fromPromise(
      async ({ input }: { input: { context: Context } }) => {
        const { context } = input;

        if (!getUrl()) {
          return {
            game: OFFLINE_FARM,
            farmId: 0,
            attemptsLeft: FREE_DAILY_ATTEMPTS,
          };
        }

        const { farmId } = decodeToken(context.jwt as string);

        const { game } = await loadPortal({
          portalId: CONFIG.PORTAL_APP,
          token: context.jwt as string,
        });

        const minigame = game.minigames.games[PORTAL_NAME];
        const attemptsLeft = getAttemptsLeft(minigame, farmId);

        return { game, farmId, attemptsLeft };
      },
    ),
  },
  actions: {
    applyGameOver: assign(({ context }) => ({
      ...REVIVE_RESET,
      lastScore: context.isTraining ? context.lastScore : context.score,
      state: context.isTraining
        ? context.state
        : submitRunScore(context, !context.isFreePlay),
    })),
    applyFreePlayGameOver: assign(({ context }) => ({
      lastScore: context.score,
      state: submitRunScore(context, false),
    })),
    resetRun: assign(() => ({
      score: 0,
      lives: GAME_LIVES,
      endAt: 0,
      validations: structuredClone(VALIDATIONS) as Record<string, boolean>,
      resetAttempts: RESET_ATTEMPTS,
      difficulty: "easy" as PuzzleDifficulty,
      isFreePlay: false,
      ...REVIVE_RESET,
    })),
  },
}).createMachine({
  id: "portalMachine",
  initial: "initialising",
  context: {
    id: 0,
    jwt: getJWT(),

    isJoystickActive: false,

    state: CONFIG.API_URL ? undefined : OFFLINE_FARM,

    score: 0,
    lastScore: 0,
    lives: GAME_LIVES,
    attemptsLeft: 0,
    endAt: 0,
    isTraining: false,
    isFreePlay: false,
    ...REVIVE_RESET,
    validations: structuredClone(VALIDATIONS),

    resetAttempts: RESET_ATTEMPTS,
    difficulty: "easy",
  },
  on: {
    SET_JOYSTICK_ACTIVE: {
      actions: assign({
        isJoystickActive: ({ event }) => event.isJoystickActive,
      }),
    },
  },
  states: {
    initialising: {
      always: [
        {
          target: "unauthorised",
          // TODO: Also validate token
          guard: ({ context }) => !!CONFIG.API_URL && !context.jwt,
        },
        {
          target: "loading",
        },
      ],
    },
    loading: {
      id: "loading",
      invoke: {
        src: "loadPortalGame",
        input: ({ context }) => ({ context }),
        onDone: [
          {
            target: "introduction",
            actions: assign({
              state: ({ event }) => event.output.game,
              id: ({ event }) => event.output.farmId ?? 0,
              attemptsLeft: ({ event }) => event.output.attemptsLeft,
            }),
          },
        ],
        onError: {
          target: "error",
        },
      },
    },

    noAttempts: {
      on: {
        CANCEL_PURCHASE: {
          target: "introduction",
        },
        PURCHASED_RESTOCK: {
          target: "introduction",
          actions: assign({
            state: ({ context, event }) => purchaseItem(context, event.sfl),
          }),
        },
        PURCHASED_UNLIMITED: {
          target: "introduction",
          guard: ({ context, event }) =>
            event.sfl === getUnlimitedAttemptsSfl(context.state?.wardrobe),
          actions: assign({
            state: ({ context, event }) => purchaseItem(context, event.sfl),
          }),
        },
      },
    },

    starting: {
      always: [
        {
          target: "noAttempts",
          guard: ({ context }) => {
            if (context.isTraining) return false;
            const farmId = !getUrl()
              ? 0
              : decodeToken(context.jwt as string).farmId;
            const minigame = context.state?.minigames.games[PORTAL_NAME];
            const attemptsLeft = getAttemptsLeft(minigame, farmId);
            return attemptsLeft <= 0;
          },
        },
        {
          // Free play is its own mode: it never goes through "ready"/"playing"
          // (no map, no global timer, no lives).
          target: "freePlay",
          guard: ({ context }) => context.isFreePlay,
        },
        {
          target: "ready",
        },
      ],
    },

    introduction: {
      on: {
        CONTINUE: {
          target: "starting",
          actions: assign({
            isTraining: false,
            isFreePlay: false,
          }),
        },
        CONTINUE_TRAINING: {
          target: "starting",
          actions: assign({
            isTraining: true,
            isFreePlay: false,
          }),
        },
        // Free play: a separate mode (state "freePlay"). It still counts as an attempt and
        // submits its score like the normal mode, but has no map, timer or lives.
        CONTINUE_FREE_PLAY: {
          target: "starting",
          actions: assign({
            isTraining: false,
            isFreePlay: true,
          }),
        },
      },
    },

    ready: {
      on: {
        START: {
          target: "playing",
          actions: assign(({ context }) => ({
            endAt: Date.now() + GAME_SECONDS * 1000,
            score: 0,
            lives: GAME_LIVES,
            validations: structuredClone(VALIDATIONS) as Record<
              string,
              boolean
            >,
            ...REVIVE_RESET,
            resetAttempts: RESET_ATTEMPTS,
            difficulty: "easy" as PuzzleDifficulty,
            state: context.isTraining
              ? context.state
              : startRunAttempt(context),
            attemptsLeft: context.isTraining
              ? context.attemptsLeft
              : context.attemptsLeft - 1,
          })),
        },
      },
    },

    playing: {
      on: {
        GAIN_POINTS: {
          actions: assign({
            score: ({ context, event }) => context.score + (event.points ?? 1),
          }),
        },
        LOSE_LIFE: {
          actions: assign({
            lives: ({ context }) => context.lives - 1,
          }),
        },
        SET_VALIDATIONS: {
          actions: assign({
            validations: ({ context, event }) => ({
              ...context.validations,
              [event.validation]: true,
            }),
          }),
        },
        USE_RESET: {
          guard: ({ context }) => context.resetAttempts > 0,
          actions: assign({
            resetAttempts: ({ context }) => context.resetAttempts - 1,
          }),
        },
        USE_POWER: {
          actions: assign(({ context, event }) => {
            if (event.power === "reset") {
              return { resetAttempts: context.resetAttempts + 1 };
            }
            if (event.power === "life") {
              return { lives: context.lives + 1 };
            }
            return {};
          }),
        },
        SET_DIFFICULTY: {
          actions: assign({
            difficulty: ({ event }) => event.difficulty,
          }),
        },
        END_GAME_EARLY: {
          actions: assign(({ context }) => ({
            ...REVIVE_RESET,
            endAt: Date.now(),
            lastScore: context.isTraining ? context.lastScore : context.score,
            state: context.isTraining
              ? context.state
              : submitRunScore(context, !context.isFreePlay),
          })),
          target: "gameOver",
        },
        GAME_OVER: {
          target: "gameOver",
          actions: "applyGameOver",
        },
        PLAYER_DIED: [
          {
            guard: ({ context }) => canRevive(context),
            actions: assign({
              pendingRevive: true,
              revivePausedAt: () => Date.now(),
            }),
          },
          {
            target: "gameOver",
            actions: "applyGameOver",
          },
        ],
        PURCHASED_REVIVE: {
          guard: ({ context, event }) =>
            context.pendingRevive && event.sfl === REVIVE_FLOWER_COST,
          actions: assign(({ context, event }) => ({
            state: purchaseItem(context, event.sfl),
            endAt:
              context.endAt +
              (Date.now() - (context.revivePausedAt ?? Date.now())),
            lives: GAME_LIVES,
            score: getRevivedScore(context.score),
            pendingRevive: false,
            revivePausedAt: undefined,
            revivesUsed: context.revivesUsed + 1,
          })),
        },
      },
    },

    freePlay: {
      // Same attempt accounting as the normal START (never used with isTraining)
      entry: assign(({ context }) => ({
        score: 0,
        state: startRunAttempt(context),
        attemptsLeft: context.attemptsLeft - 1,
      })),
      on: {
        GAIN_POINTS: {
          actions: assign({
            score: ({ context, event }) => context.score + (event.points ?? 1),
          }),
        },
        END_GAME_EARLY: {
          target: "gameOver",
          actions: "applyFreePlayGameOver",
        },
        GAME_OVER: {
          target: "gameOver",
          actions: "applyFreePlayGameOver",
        },
      },
    },

    gameOver: {
      always: [
        {
          target: "introduction",
          guard: ({ context }) => context.isTraining,
        },
        {
          // they have already completed the mission before
          target: "complete",
          guard: () => false,
        },
        {
          target: "winner",
          guard: ({ context }) => {
            const prize = context.state?.minigames.prizes[PORTAL_NAME];
            if (!prize) {
              return false;
            }

            return context.score >= prize.score;
          },
        },
        {
          target: "loser",
        },
      ],
    },

    winner: {
      on: { RETRY: { target: "starting", actions: "resetRun" } },
    },

    loser: {
      on: { RETRY: { target: "starting", actions: "resetRun" } },
    },

    complete: {
      on: { RETRY: { target: "starting", actions: "resetRun" } },
    },

    error: {
      on: {
        RETRY: {
          target: "initialising",
        },
      },
    },

    unauthorised: {},
  },
});
