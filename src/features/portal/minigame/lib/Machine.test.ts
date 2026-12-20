jest.mock("features/auth/actions/login", () => ({
  decodeToken: () => ({ farmId: 1 }),
}));

jest.mock("features/portal/actions/loadPortal", () => ({
  getUrl: () => undefined,
  loadPortal: jest.fn(),
}));

jest.mock("features/portal/lib/portalUtil", () => ({
  startAttempt: jest.fn(),
  submitScore: jest.fn(),
}));

jest.mock("features/game/events/minigames/startMinigameAttempt", () => ({
  startMinigameAttempt: ({ state }: { state: unknown }) => state,
}));

jest.mock("features/game/events/minigames/submitMinigameScore", () => ({
  submitMinigameScore: jest.fn(({ state }: { state: unknown }) => state),
}));

jest.mock("features/game/events/minigames/purchaseMinigameItem", () => ({
  purchaseMinigameItem: jest.fn(({ state }: { state: unknown }) => state),
}));

jest.mock("../constants", () => ({
  ATTEMPTS_BETA_TESTERS: 0,
  ATTEMPTS_PRE_LAUNCH: 0,
  ATTEMPTS_PURCHASED_BY_MISTAKE: [],
  BETA_TESTERS: [],
  EXTRA_FREE_ATTEMPTS_BY_DAY: {},
  FREE_ATTEMPT_DAYS: 7,
  FREE_DAILY_ATTEMPTS: 1,
  GAME_LIVES: 5,
  GAME_SECONDS: 300,
  INITIAL_DATE: "2026-01-01",
  PORTAL_NAME: "holiday-puzzle-2026",
  RESET_ATTEMPTS: 3,
  RESTOCK_ATTEMPTS: [],
  REVIVE_FLOWER_COST: 4,
  REVIVE_MAX_PER_RUN: 1,
  REVIVE_SCORE_MULTIPLIER: 0.5,
  UNLIMITED_ATTEMPTS_DISCOUNT: [],
  UNLIMITED_ATTEMPTS_DISCOUNT_SFL: 150,
  UNLIMITED_ATTEMPTS_SFL: 150,
}));

if (!global.structuredClone) {
  global.structuredClone = (value) => JSON.parse(JSON.stringify(value));
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { createActor } = require("xstate");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { portalMachine, getRevivedScore } = require("./Machine");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { submitScore } = require("features/portal/lib/portalUtil");

const startPlaying = (overrides: Record<string, unknown> = {}) => {
  const service = createActor(portalMachine, {
    snapshot: portalMachine.resolveState({
      value: "ready",
      context: {
        ...portalMachine.config.context,
        attemptsLeft: 1,
        ...overrides,
      },
    }),
  });
  service.start();

  service.send({ type: "START" });

  return service;
};

describe("portalMachine revive", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    (submitScore as jest.Mock).mockClear();
  });

  it("scales the score by the revive multiplier", () => {
    expect(getRevivedScore(10)).toBe(5);
    expect(getRevivedScore(7)).toBe(3.5);
  });

  it("asks for a revive instead of ending the run when the player dies", () => {
    jest.spyOn(Date, "now").mockReturnValue(5000);
    const service = startPlaying();

    service.send({ type: "PLAYER_DIED" });

    expect(service.getSnapshot().matches("playing")).toBe(true);
    expect(service.getSnapshot().context.pendingRevive).toBe(true);
    expect(service.getSnapshot().context.revivePausedAt).toBe(5000);
    expect(submitScore).not.toHaveBeenCalled();

    service.stop();
  });

  it("restores lives, shifts the timer and cuts the score after the purchase", () => {
    const now = jest.spyOn(Date, "now").mockReturnValue(1000);
    const service = startPlaying();
    service.send({ type: "GAIN_POINTS", points: 10 });
    const endAt = service.getSnapshot().context.endAt;

    service.send({ type: "LOSE_LIFE" });
    now.mockReturnValue(1000);
    service.send({ type: "PLAYER_DIED" });
    now.mockReturnValue(4000);
    service.send({ type: "PURCHASED_REVIVE", sfl: 4 });

    const { context } = service.getSnapshot();
    expect(context.pendingRevive).toBe(false);
    expect(context.revivePausedAt).toBeUndefined();
    expect(context.revivesUsed).toBe(1);
    expect(context.lives).toBe(5);
    expect(context.endAt).toBe(endAt + 3000);
    // 10 points x 0.5 multiplier
    expect(context.score).toBe(5);

    service.stop();
  });

  it("ignores a revive purchase when no revive is pending", () => {
    const service = startPlaying();

    service.send({ type: "PURCHASED_REVIVE", sfl: 4 });

    expect(service.getSnapshot().context.revivesUsed).toBe(0);

    service.stop();
  });

  it("ignores a revive purchase with the wrong amount", () => {
    const service = startPlaying();
    service.send({ type: "PLAYER_DIED" });

    service.send({ type: "PURCHASED_REVIVE", sfl: 3 });

    expect(service.getSnapshot().context.pendingRevive).toBe(true);
    expect(service.getSnapshot().context.revivesUsed).toBe(0);

    service.stop();
  });

  it("ends the run on the next death once the revive limit is reached", () => {
    const service = startPlaying();
    service.send({ type: "PLAYER_DIED" });
    service.send({ type: "PURCHASED_REVIVE", sfl: 4 });

    service.send({ type: "PLAYER_DIED" });

    expect(service.getSnapshot().matches("playing")).toBe(false);
    expect(submitScore).toHaveBeenCalledTimes(1);

    service.stop();
  });

  it("submits the score and clears the revive state when the player declines", () => {
    const service = startPlaying();
    service.send({ type: "PLAYER_DIED" });

    service.send({ type: "GAME_OVER" });

    expect(service.getSnapshot().matches("playing")).toBe(false);
    expect(service.getSnapshot().context.pendingRevive).toBe(false);
    expect(service.getSnapshot().context.revivePausedAt).toBeUndefined();
    expect(submitScore).toHaveBeenCalledTimes(1);

    service.stop();
  });

  it("submits the score as ranked when the run ends in the map mode", () => {
    const service = startPlaying();
    service.send({ type: "GAIN_POINTS", points: 3 });

    service.send({ type: "GAME_OVER" });

    expect(submitScore).toHaveBeenCalledWith({ score: 3, ranked: true });

    service.stop();
  });

  it("submits the score as ranked when the map run is ended early", () => {
    const service = startPlaying();
    service.send({ type: "GAIN_POINTS", points: 2 });

    service.send({ type: "END_GAME_EARLY" });

    expect(submitScore).toHaveBeenCalledWith({ score: 2, ranked: true });

    service.stop();
  });

  it("submits the score as not ranked in free play", () => {
    const service = createActor(portalMachine, {
      snapshot: portalMachine.resolveState({
        value: "freePlay",
        context: {
          ...portalMachine.config.context,
          attemptsLeft: 1,
          isFreePlay: true,
        },
      }),
    });
    service.start();
    service.send({ type: "GAIN_POINTS", points: 4 });

    service.send({ type: "END_GAME_EARLY" });

    expect(submitScore).toHaveBeenCalledWith({ score: 4, ranked: false });

    service.stop();
  });

  it("never offers a revive in training mode", () => {
    const service = startPlaying({ isTraining: true });

    service.send({ type: "PLAYER_DIED" });

    expect(service.getSnapshot().context.pendingRevive).toBe(false);
    expect(service.getSnapshot().matches("playing")).toBe(false);

    service.stop();
  });
});
