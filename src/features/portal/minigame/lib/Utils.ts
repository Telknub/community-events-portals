import type { BumpkinItem } from "features/game/types/bumpkin";
import type { Minigame, Wardrobe } from "features/game/types/game";
import {
  UNLIMITED_ATTEMPTS_SFL,
  UNLIMITED_ATTEMPTS_DISCOUNT_SFL,
  UNLIMITED_ATTEMPTS_DISCOUNT,
  FREE_DAILY_ATTEMPTS,
  FREE_ATTEMPT_DAYS,
  EXTRA_FREE_ATTEMPTS_BY_DAY,
  RESTOCK_ATTEMPTS,
  BETA_TESTERS,
  INITIAL_DATE,
  ATTEMPTS_BETA_TESTERS,
  ATTEMPTS_PRE_LAUNCH,
  ATTEMPTS_PURCHASED_BY_MISTAKE,
} from "../constants";

export const hasUnlimitedAttemptsDiscount = (wardrobe?: Wardrobe) =>
  UNLIMITED_ATTEMPTS_DISCOUNT.some(
    (item: BumpkinItem) => (wardrobe?.[item] ?? 0) > 0,
  );

export const getUnlimitedAttemptsSfl = (wardrobe?: Wardrobe) =>
  hasUnlimitedAttemptsDiscount(wardrobe)
    ? UNLIMITED_ATTEMPTS_DISCOUNT_SFL
    : UNLIMITED_ATTEMPTS_SFL;

export const isUnlimitedAttemptsSfl = (sfl: number) =>
  [UNLIMITED_ATTEMPTS_SFL, UNLIMITED_ATTEMPTS_DISCOUNT_SFL].includes(sfl);

/**
 * Gets the number of attempts left for the minigame.
 * @param minigame The minigame.
 * @returns The number of attempts left.
 */
export const getAttemptsLeft = (minigame?: Minigame, farmId = 0) => {
  const dateKey = new Date().toISOString().slice(0, 10);

  const history = minigame?.history ?? {};
  const purchases = minigame?.purchases ?? [];

  // const now = new Date();
  // const startOfTodayUTC = getStartOfUTCDay(now);
  // const endOfTodayUTC = startOfTodayUTC + 24 * 60 * 60 * 1000; // 24 hours later

  // Unlimited attempts
  const hasUnlimitedAttempts = hasRecentUnlimitedAttempts(purchases);
  if (hasUnlimitedAttempts) return Infinity;

  // Restock attempts
  const restockAttempts = hasRecentRestockAttempts(purchases);

  // Total attempts used
  const totalAttemptsUsed = getTotalAttemptsInSurroundingMonths(history);

  // Free daily attempts, granted only for the first FREE_ATTEMPT_DAYS days
  const freeDays = Math.min(
    getDaysPassedSince(INITIAL_DATE),
    FREE_ATTEMPT_DAYS,
  );
  const freeTotalAttempts =
    freeDays * FREE_DAILY_ATTEMPTS + getExtraFreeAttempts(dateKey);

  // Total attempts
  let attemptsLeft = freeTotalAttempts - totalAttemptsUsed + restockAttempts;

  // +Pre-launch attempts
  if (dateKey < INITIAL_DATE) {
    attemptsLeft += ATTEMPTS_PRE_LAUNCH;
  }

  // +Beta attemtps
  if (BETA_TESTERS.includes(farmId) && dateKey < INITIAL_DATE) {
    attemptsLeft += ATTEMPTS_BETA_TESTERS;
  }

  // Attempts purchased by mistake
  const purchasedByMistake = ATTEMPTS_PURCHASED_BY_MISTAKE.find(
    (item) => item.id === farmId,
  );

  if (purchasedByMistake) {
    if (purchasedByMistake.attempts === "unlimited") {
      return Infinity;
    }
    attemptsLeft += purchasedByMistake.attempts;
  }

  return attemptsLeft;
};

/**
 * Sums the extra free attempts of every configured day from INITIAL_DATE up to today.
 * @param dateKey Today's UTC date in the format "YYYY-MM-DD".
 * @returns The total extra free attempts unlocked so far.
 */
const getExtraFreeAttempts = (dateKey: string) =>
  Object.entries(EXTRA_FREE_ATTEMPTS_BY_DAY).reduce(
    (sum, [day, attempts]) =>
      day >= INITIAL_DATE && day <= dateKey ? sum + attempts : sum,
    0,
  );

/**
 * Checks if there are any recent purchases of unlimited attempts.
 * @param purchases The list of purchases made in the minigame.
 * @returns True if there are recent purchases of unlimited attempts, false otherwise.
 */
const hasRecentUnlimitedAttempts = (
  purchases: { purchasedAt: number; sfl: number }[],
): boolean => {
  return purchases.some((purchase) => {
    const isPurchaseWithinRange = isWithinRange(purchase.purchasedAt);
    return isPurchaseWithinRange && isUnlimitedAttemptsSfl(purchase.sfl);
  });
};

/**
 * Calculates the number of restock attempts made recently.
 * @param purchases The list of purchases made in the minigame.
 * @returns The total number of restock attempts made.
 */
const hasRecentRestockAttempts = (
  purchases: { purchasedAt: number; sfl: number }[],
): number => {
  let restockAttempts = 0;
  RESTOCK_ATTEMPTS.forEach((option) => {
    const restockedCount = purchases.filter(
      (purchase) =>
        purchase.sfl === option.sfl && isWithinRange(purchase.purchasedAt),
    ).length;

    restockAttempts += option.attempts * restockedCount;
  });
  return restockAttempts;
};

/**
 * Calculates the total number of attempts used in the current month, previous month, and next month.
 * @param history The history of attempts, where keys are date strings and values are objects with an `attempts` property.
 * @returns The total number of attempts used in the surrounding months.
 */
const getTotalAttemptsInSurroundingMonths = (
  history: Record<string, { attempts: number }>,
) => {
  return Object.entries(history).reduce((sum, [dateString, entry]) => {
    return isWithinRange(dateString) ? sum + entry.attempts : sum;
  }, 0);
};

/**
 * Checks if a given date is within the range of the current month, the previous month, or the next month.
 * @param date The date to check, can be a string or a number (timestamp).
 * @returns True if the date is within the range, false otherwise.
 */
export const isWithinRange = (date: string | number) => {
  const now = new Date();
  const entryDate = new Date(date);
  const dateKey = now.toISOString().slice(0, 10);
  let lowerLimit;

  if (dateKey >= INITIAL_DATE) {
    lowerLimit = new Date(INITIAL_DATE);
  } else {
    lowerLimit = new Date(now);
    lowerLimit.setMonth(lowerLimit.getMonth() - 1);
  }

  const upperLimit = new Date(now);
  upperLimit.setMonth(upperLimit.getMonth() + 1);

  return entryDate >= lowerLimit && entryDate <= upperLimit;
};

/**
 * Calculates the number of days passed since a given UTC start date.s
 * @param utcStartDate The UTC start date in the format "YYYY-MM-DD".
 * @returns The number of days passed since the start date, including today as day 1.
 */
export const getDaysPassedSince = (utcStartDate: string): number => {
  const start = new Date(utcStartDate); // ej: "2025-04-21"
  const now = new Date();

  const startUTC = Date.UTC(
    start.getUTCFullYear(),
    start.getUTCMonth(),
    start.getUTCDate(),
  );
  const nowUTC = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );

  const msPerDay = 1000 * 60 * 60 * 24;

  const diffInDays = Math.floor((nowUTC - startUTC) / msPerDay);

  return Math.max(0, diffInDays + 1);
};

export const onAnimationComplete = (
  object: Phaser.GameObjects.Sprite,
  animKey: string,
  callback: () => void,
) => {
  object?.once(
    Phaser.Animations.Events.ANIMATION_COMPLETE,
    (anim: Phaser.Animations.Animation) => {
      if (anim.key === animKey) {
        callback();
      }
    },
  );
};
