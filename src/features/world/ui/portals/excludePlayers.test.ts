import type { CompetitionPlayer } from "features/game/types/competitions";
import { excludePlayers } from "./excludePlayers";

const player = (id: number, rank: number): CompetitionPlayer =>
  ({ id, rank, points: 100 - rank }) as CompetitionPlayer;

describe("excludePlayers", () => {
  it("returns the lists untouched when nobody is excluded", () => {
    const list = [player(1, 1), player(2, 2)];

    expect(excludePlayers([list], [])).toEqual([list]);
  });

  it("removes excluded players and shifts the ranks below them up", () => {
    const list = [player(1, 1), player(2, 2), player(3, 3), player(4, 4)];

    const [result] = excludePlayers([list], [2]);

    // Rank 2 is removed, so ranks 3 and 4 become 2 and 3.
    expect(result.map((p) => [p.id, p.rank])).toEqual([
      [1, 1],
      [3, 2],
      [4, 3],
    ]);
  });

  it("shifts ranks in a miniboard using excluded players found in other lists", () => {
    const leaderboard = [player(1, 1), player(2, 2), player(3, 3)];
    const miniboard = [player(3, 3), player(4, 4)];

    const [, shiftedMiniboard] = excludePlayers([leaderboard, miniboard], [1]);

    // Player 1 only appears in the leaderboard but still moves everyone up one.
    expect(shiftedMiniboard.map((p) => [p.id, p.rank])).toEqual([
      [3, 2],
      [4, 3],
    ]);
  });

  it("treats a missing list as empty", () => {
    expect(excludePlayers([undefined], [5])).toEqual([[]]);
  });
});
