import type { CompetitionPlayer } from "features/game/types/competitions";

/**
 * Removes excluded players and shifts the remaining ranks up by the number of
 * excluded players ranked above them across all the given lists.
 */
export const excludePlayers = (
  lists: (CompetitionPlayer[] | undefined)[],
  excludedFarmIds: number[],
): CompetitionPlayer[][] => {
  if (excludedFarmIds.length === 0) return lists.map((list) => list ?? []);

  const excludedRanks = new Map<number, number>();
  lists.forEach((list) =>
    list?.forEach((player) => {
      if (excludedFarmIds.includes(player.id)) {
        excludedRanks.set(player.id, player.rank);
      }
    }),
  );
  const ranks = [...excludedRanks.values()];

  return lists.map((list) =>
    (list ?? [])
      .filter((player) => !excludedFarmIds.includes(player.id))
      .map((player) => ({
        ...player,
        rank: player.rank - ranks.filter((rank) => rank < player.rank).length,
      })),
  );
};
