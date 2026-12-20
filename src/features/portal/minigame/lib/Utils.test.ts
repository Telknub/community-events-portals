import type { Minigame, Wardrobe } from "features/game/types/game";

jest.mock("../constants", () => ({
  ATTEMPTS_BETA_TESTERS: 0,
  ATTEMPTS_PRE_LAUNCH: 10,
  ATTEMPTS_PURCHASED_BY_MISTAKE: [],
  BETA_TESTERS: [],
  EXTRA_FREE_ATTEMPTS_BY_DAY: {
    "2025-12-31": 5,
    "2026-01-02": 2,
    "2026-01-04": 3,
  },
  FREE_ATTEMPT_DAYS: 7,
  FREE_DAILY_ATTEMPTS: 1,
  INITIAL_DATE: "2026-01-01",
  RESTOCK_ATTEMPTS: [],
  UNLIMITED_ATTEMPTS_DISCOUNT_SFL: 150,
  UNLIMITED_ATTEMPTS_DISCOUNT: ["Sky Tearer Wings", "Bat Aura"],
  UNLIMITED_ATTEMPTS_SFL: 200,
}));

/* eslint-disable @typescript-eslint/no-require-imports */
const {
  getAttemptsLeft,
  getUnlimitedAttemptsSfl,
  hasUnlimitedAttemptsDiscount,
} = require("./Utils");
/* eslint-enable @typescript-eslint/no-require-imports */

describe("portal minigame attempts utils", () => {
  it("discounts unlimited attempts when the player owns an eligible aura", () => {
    const wardrobe: Wardrobe = {
      "Bat Aura": 1,
    };

    expect(hasUnlimitedAttemptsDiscount(wardrobe)).toBe(true);
    expect(getUnlimitedAttemptsSfl(wardrobe)).toBe(150);
  });

  it("uses the full unlimited attempts price without an eligible aura", () => {
    expect(hasUnlimitedAttemptsDiscount({})).toBe(false);
    expect(getUnlimitedAttemptsSfl({})).toBe(200);
  });

  it("treats discounted unlimited attempts purchases as unlimited attempts", () => {
    const minigame: Minigame = {
      highscore: 0,
      history: {},
      purchases: [
        {
          purchasedAt: Date.now(),
          sfl: 150,
          items: {},
        },
      ],
    };

    expect(getAttemptsLeft(minigame)).toBe(Infinity);
  });

  it("adds extra free attempts only for configured days within the event", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-01-03T12:00:00Z"));

    const minigame: Minigame = {
      highscore: 0,
      history: {},
      purchases: [],
    };

    expect(getAttemptsLeft(minigame)).toBe(3 + 2);

    jest.useRealTimers();
  });

  it("stops the free daily attempts after FREE_ATTEMPT_DAYS days", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-01-10T12:00:00Z"));

    const minigame: Minigame = {
      highscore: 0,
      history: { "2026-01-02": { attempts: 2, highscore: 0 } },
      purchases: [],
    };

    // Day 10 of the event: 7 free daily (capped, not 10) + 5 extra (Jan 2 and Jan 4) - 2 used
    expect(getAttemptsLeft(minigame)).toBe(7 + 5 - 2);

    jest.useRealTimers();
  });

  it("gives every player the pre-launch attempts before INITIAL_DATE", () => {
    jest.useFakeTimers().setSystemTime(new Date("2025-12-31T12:00:00Z"));

    const minigame: Minigame = {
      highscore: 0,
      history: { "2025-12-30": { attempts: 4, highscore: 0 } },
      purchases: [],
    };

    // 0 free daily + 10 pre-launch - 4 used
    expect(getAttemptsLeft(minigame)).toBe(10 - 4);

    jest.useRealTimers();
  });

  it("drops the pre-launch attempts and spent history from INITIAL_DATE", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-01-01T12:00:00Z"));

    const minigame: Minigame = {
      highscore: 0,
      history: { "2025-12-30": { attempts: 4, highscore: 0 } },
      purchases: [],
    };

    // 1 free daily, history before INITIAL_DATE ignored
    expect(getAttemptsLeft(minigame)).toBe(1);

    jest.useRealTimers();
  });
});
