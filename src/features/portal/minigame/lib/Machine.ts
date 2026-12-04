import { OFFLINE_FARM } from "features/game/lib/landData";
import { assign, createMachine, type Interpreter, type State } from "xstate";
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
  points: number;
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

export type MachineInterpreter = Interpreter<
  Context,
  any,
  PortalEvent,
  PortalState
>;

export type PortalMachineState = State<Context, PortalEvent, PortalState>;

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

const gameOverActions = assign({
  ...REVIVE_RESET,
  lastScore: (context: Context) => {
    if (context.isTraining) return context.lastScore;
    return context.score;
  },
  state: (context: Context) => {
    if (context.isTraining) return context.state;
    submitScore({ score: context.score, ranked: !context.isFreePlay });
    return submitMinigameScore({
      state: context.state as GameState,
      action: {
        type: "minigame.scoreSubmitted",
        score: Math.round(context.score),
        id: PORTAL_NAME,
      },
    });
  },
}) as any;

const resetGameTransition = {
  RETRY: {
    target: "starting",
    actions: assign({
      score: () => 0,
      lives: () => GAME_LIVES,
      endAt: () => 0,
      validations: () => structuredClone(VALIDATIONS),
      resetAttempts: () => RESET_ATTEMPTS,
      difficulty: () => "easy",
      isFreePlay: () => false,
      ...REVIVE_RESET,
    }) as any,
  },
};

export const portalMachine = createMachine<Context, PortalEvent, PortalState>({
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

    // Portal minigame
    resetAttempts: RESET_ATTEMPTS,
    difficulty: "easy",
  },
  on: {
    SET_JOYSTICK_ACTIVE: {
      actions: assign({
        isJoystickActive: (_: Context, event: SetJoystickActiveEvent) => {
          return event.isJoystickActive;
        },
      }),
    },
    // UNLOCKED_ACHIEVEMENTS: {
    //   actions: assign({
    //     state: (context: Context, event: UnlockAchievementsEvent) => {
    //       achievementsUnlocked({ achievementNames: event.achievementNames });
    //       return unlockMinigameAchievements({
    //         state: context.state as GameState,
    //         action: {
    //           type: "minigame.achievementsUnlocked",
    //           id: PORTAL_NAME,
    //           achievementNames: event.achievementNames,
    //         },
    //       });
    //     },
    //   }),
    // },
  },
  states: {
    initialising: {
      always: [
        {
          target: "unauthorised",
          // TODO: Also validate token
          cond: (context) => !!CONFIG.API_URL && !context.jwt,
        },
        {
          target: "loading",
        },
      ],
    },
    loading: {
      id: "loading",
      invoke: {
        src: async (context) => {
          if (!getUrl()) {
            return { game: OFFLINE_FARM, attemptsLeft: FREE_DAILY_ATTEMPTS };
          }

          const { farmId } = decodeToken(context.jwt as string);

          // Load the game data
          const { game } = await loadPortal({
            portalId: CONFIG.PORTAL_APP,
            token: context.jwt as string,
          });

          const minigame = game.minigames.games[PORTAL_NAME];
          const attemptsLeft = getAttemptsLeft(minigame, farmId);

          return { game, farmId, attemptsLeft };
        },
        onDone: [
          {
            target: "introduction",
            actions: assign({
              state: (_: Context, event) => event.data.game,
              id: (_: Context, event) => event.data.farmId,
              attemptsLeft: (_: Context, event) => event.data.attemptsLeft,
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
            state: (context: Context, event: PurchaseRestockEvent) =>
              purchaseMinigameItem({
                state: context.state as GameState,
                action: {
                  id: PORTAL_NAME,
                  sfl: event.sfl,
                  type: "minigame.itemPurchased",
                  items: {},
                },
              }),
          }),
        },
        PURCHASED_UNLIMITED: {
          target: "introduction",
          cond: (context: Context, event: PurchaseUnlimitedEvent) =>
            event.sfl === getUnlimitedAttemptsSfl(context.state?.wardrobe),
          actions: assign({
            state: (context: Context, event: PurchaseUnlimitedEvent) =>
              purchaseMinigameItem({
                state: context.state as GameState,
                action: {
                  id: PORTAL_NAME,
                  sfl: event.sfl,
                  type: "minigame.itemPurchased",
                  items: {},
                },
              }),
          }),
        },
      },
    },

    starting: {
      always: [
        {
          target: "noAttempts",
          cond: (context) => {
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
          cond: (context) => context.isFreePlay,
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
            state: (context: Context) => context.state,
          }),
        },
        CONTINUE_TRAINING: {
          target: "starting",
          actions: assign({
            isTraining: true,
            isFreePlay: false,
            state: (context: Context) => context.state,
          }),
        },
        // Free play: a separate mode (state "freePlay"). It still counts as an attempt and
        // submits its score like the normal mode, but has no map, timer or lives.
        CONTINUE_FREE_PLAY: {
          target: "starting",
          actions: assign({
            isTraining: false,
            isFreePlay: true,
            state: (context: Context) => context.state,
          }),
        },
      },
    },

    ready: {
      on: {
        START: {
          target: "playing",
          actions: assign({
            endAt: () => Date.now() + GAME_SECONDS * 1000,
            score: 0,
            lives: GAME_LIVES,
            validations: structuredClone(VALIDATIONS),
            ...REVIVE_RESET,
            resetAttempts: () => RESET_ATTEMPTS,
            difficulty: () => "easy",
            state: (context: Context) => {
              if (context.isTraining) return context.state;
              startAttempt();
              return startMinigameAttempt({
                state: context.state as GameState,
                action: {
                  type: "minigame.attemptStarted",
                  id: PORTAL_NAME,
                },
              });
            },
            attemptsLeft: (context: Context) => {
              if (context.isTraining) return context.attemptsLeft;
              return context.attemptsLeft - 1;
            },
          }),
        },
      },
    },

    playing: {
      on: {
        GAIN_POINTS: {
          actions: assign({
            score: (context: Context, event: GainPointsEvent) => {
              const { points = 1 } = event;
              return context.score + points;
            },
          }),
        },
        LOSE_LIFE: {
          actions: assign({
            lives: (context: Context) => {
              return context.lives - 1;
            },
          }),
        },
        SET_VALIDATIONS: {
          actions: assign({
            validations: (context: Context, event: SetValidationsEvent) => {
              return {
                ...context.validations,
                [event.validation]: true,
              };
            },
          }),
        },
        USE_RESET: {
          cond: (context: Context) => context.resetAttempts > 0,
          actions: assign({
            resetAttempts: (context: Context) => {
              return context.resetAttempts - 1;
            },
          }),
        },
        USE_POWER: {
          actions: assign((context: Context, event: UsePowerEvent) => {
            if (event.power === "reset") {
              return {
                resetAttempts: context.resetAttempts + 1,
              };
            } else if (event.power === "life") {
              return {
                lives: context.lives + 1,
              };
            }
            return context;
          }),
        },
        SET_DIFFICULTY: {
          actions: assign({
            difficulty: (context: Context, event: SetDifficultyEvent) => {
              return event.difficulty;
            },
          }),
        },
        END_GAME_EARLY: {
          actions: assign({
            ...REVIVE_RESET,
            endAt: () => Date.now(),
            lastScore: (context: Context) => {
              if (context.isTraining) return context.lastScore;
              return context.score;
            },
            state: (context: Context) => {
              if (context.isTraining) return context.state;
              submitScore({
                score: context.score,
                ranked: !context.isFreePlay,
              });
              return submitMinigameScore({
                state: context.state as GameState,
                action: {
                  type: "minigame.scoreSubmitted",
                  score: Math.round(context.score),
                  id: PORTAL_NAME,
                },
              });
            },
          }),
          target: "gameOver",
        },
        GAME_OVER: {
          target: "gameOver",
          actions: gameOverActions,
        },
        PLAYER_DIED: [
          {
            cond: canRevive,
            actions: assign({
              pendingRevive: true,
              revivePausedAt: () => Date.now(),
            }) as any,
          },
          {
            target: "gameOver",
            actions: gameOverActions,
          },
        ],
        PURCHASED_REVIVE: {
          cond: (context: Context, event: PurchaseReviveEvent) =>
            context.pendingRevive && event.sfl === REVIVE_FLOWER_COST,
          actions: assign(
            (
              context: Context,
              event: PurchaseReviveEvent,
            ): Partial<Context> => ({
              state: purchaseMinigameItem({
                state: context.state as GameState,
                action: {
                  id: PORTAL_NAME,
                  sfl: event.sfl,
                  type: "minigame.itemPurchased",
                  items: {},
                },
              }),
              endAt:
                context.endAt +
                (Date.now() - (context.revivePausedAt ?? Date.now())),
              lives: GAME_LIVES,
              score: getRevivedScore(context.score),
              pendingRevive: false,
              revivePausedAt: undefined,
              revivesUsed: context.revivesUsed + 1,
            }),
          ) as any,
        },
      },
    },

    freePlay: {
      // Same attempt accounting as the normal START (never used with isTraining)
      entry: assign({
        score: () => 0,
        state: (context: Context) => {
          startAttempt();
          return startMinigameAttempt({
            state: context.state as GameState,
            action: {
              type: "minigame.attemptStarted",
              id: PORTAL_NAME,
            },
          });
        },
        attemptsLeft: (context: Context) => context.attemptsLeft - 1,
      }),
      on: {
        GAIN_POINTS: {
          actions: assign({
            score: (context: Context, event: GainPointsEvent) => {
              const { points = 1 } = event;
              return context.score + points;
            },
          }),
        },
        // END_GAME_EARLY = "End game" button, GAME_OVER = page closed (beforeunload)
        END_GAME_EARLY: {
          target: "gameOver",
          actions: assign({
            lastScore: (context: Context) => context.score,
            state: (context: Context) => {
              submitScore({ score: context.score, ranked: false });
              return submitMinigameScore({
                state: context.state as GameState,
                action: {
                  type: "minigame.scoreSubmitted",
                  score: Math.round(context.score),
                  id: PORTAL_NAME,
                },
              });
            },
          }),
        },
        GAME_OVER: {
          target: "gameOver",
          actions: assign({
            lastScore: (context: Context) => context.score,
            state: (context: Context) => {
              submitScore({ score: context.score, ranked: false });
              return submitMinigameScore({
                state: context.state as GameState,
                action: {
                  type: "minigame.scoreSubmitted",
                  score: Math.round(context.score),
                  id: PORTAL_NAME,
                },
              });
            },
          }),
        },
      },
    },

    gameOver: {
      always: [
        {
          target: "introduction",
          cond: (context) => {
            return context.isTraining;
          },
        },
        {
          // they have already completed the mission before
          target: "complete",
          cond: () => {
            // const dateKey = new Date().toISOString().slice(0, 10);

            // const minigame = context.state?.minigames.games[PORTAL_NAME];
            // const history = minigame?.history ?? {};

            // return !!history[dateKey]?.prizeClaimedAt;
            return false;
          },
        },
        {
          target: "winner",
          cond: (context) => {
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
      on: resetGameTransition,
    },

    loser: {
      on: resetGameTransition,
    },

    complete: {
      on: resetGameTransition,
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
