import type { Cell } from "../Types";

export const getRepeatedLevels = (
  name: string,
  value: number | Record<string, Cell[][]>,
  amount: number,
  decrement = 0,
  increment = 0,
) => {
  const levels: Record<string, number | Record<string, Cell[][]>> = {};

  for (let i = 1; i <= amount; i++) {
    levels[`${name} ${i}`] = value;
    if (typeof value === "number") {
      value -= decrement;
      value += increment;
    }
  }

  return levels;
};
