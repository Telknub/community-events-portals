import type { BumpkinItem, Equipped } from "features/game/types/bumpkin";
import { NPC_WEARABLES } from "lib/npcs";

// Game config
export const GAME_SECONDS = 300;
export const GAME_LIVES = 5;

// Player
export const WALKING_SPEED = 80;

// Attempts
export const INITIAL_DATE = "2026-12-21"; // YYYY-MM-DD
export const INITIAL_DATE_LEADERBOARD = "2026-12-24"; // YYYY-MM-DD
export const FINAL_DATE_LEADERBOARD = "2027-01-04"; // YYYY-MM-DD
export const ATTEMPTS_BETA_TESTERS = 100;
// Extra free attempts for every player while the date is before INITIAL_DATE
export const ATTEMPTS_PRE_LAUNCH = 10;
export const UNLIMITED_ATTEMPTS_SFL = 150; // If this value is less than 0, the option disappears
// Price paid by players holding a wearable from UNLIMITED_ATTEMPTS_DISCOUNT.
// Must differ from every RESTOCK_ATTEMPTS price: purchases are told apart by price.
export const UNLIMITED_ATTEMPTS_DISCOUNT_SFL = 125;
export const UNLIMITED_ATTEMPTS_DISCOUNT: BumpkinItem[] = [
  "Sky Tearer Wings",
  "Bat Aura",
];
export const FREE_DAILY_ATTEMPTS = 1;
// Free daily attempts are only granted for the first FREE_ATTEMPT_DAYS days from INITIAL_DATE
export const FREE_ATTEMPT_DAYS = 7;
// Extra free attempts granted on top of FREE_DAILY_ATTEMPTS for a specific day
export const EXTRA_FREE_ATTEMPTS_BY_DAY: Record<string, number> = {
  // "2026-12-25": 2, // YYYY-MM-DD: extra attempts
};
export const RESTOCK_ATTEMPTS = [
  { attempts: 1, sfl: 5 },
  { attempts: 3, sfl: 14 },
  { attempts: 5, sfl: 23 },
  { attempts: 10, sfl: 44 },
];

// Revive (paid retry after losing every life). Disabled while the cost is 0
export const REVIVE_FLOWER_COST = 0;
export const REVIVE_MAX_PER_RUN = 3;
export const REVIVE_SCORE_MULTIPLIER = 0.85;

// Beta testers
// export const BETA_TESTERS: number[] = [
//   29, 9609, 49035, 155026, 1181, 151471, 49035, 86, 79871, 2299, 21303, 206876,
//   9239, 36214, 55626, 3249, 128122,
// ];
export const BETA_TESTERS: number[] = [];

// Manual attempt compensations, e.g. purchases made by mistake
export const ATTEMPTS_PURCHASED_BY_MISTAKE: {
  id: number;
  attempts: number | "unlimited";
}[] = [
  // { id: {FarmId}, attempts: 1 },
  // { id: {FarmId}, attempts: "unlimited" },
  { id: 381, attempts: 1 },
  { id: 8299507526165859, attempts: 2 },
  { id: 179672, attempts: 2 },
  { id: 6376551985291457, attempts: 1 },
  { id: 4853596029483864, attempts: 1 },
  { id: 6301314910309109, attempts: 1 },
  { id: 5047741665447228, attempts: 1 },
];

// Banned players are hidden from the leaderboard
export const BANNED_FARM_IDS: number[] = [
  // 12345, // FarmId
  1868039189546931, 1972633659300319, 4822458212743812, 151476,
  6244355290545444, 7490674948564639, 6626890272041490, 7834007254255250,
  6767323268066110, 3477479637978685, 3328932371360605,
];

// Panel
export const PANEL_NPC_WEARABLES: Equipped = NPC_WEARABLES["elf"];
