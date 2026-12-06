/**
 * Pure puzzle logic (generators, solvers, rules). No React / Phaser imports,
 * so it can be unit-tested with plain node and reused by a free-play mode.
 *
 * Every generator builds the puzzle from a SOLVED state (or verifies it with a
 * solver), so every board handed to the player is solvable.
 */
import { MAGIC_SQUARES_4 } from "./MagicSquares";

export const rand = (n: number) => Math.floor(Math.random() * n);
export const randInt = (a: number, b: number) => a + rand(b - a + 1);
export const pick = <T>(arr: T[]): T => arr[rand(arr.length)];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const shuffle = <T>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** 4-neighbours of a cell in a w x h grid (up, right, down, left). */
export const neighbors = (i: number, w: number, h: number): number[] => {
  const x = i % w;
  const y = Math.floor(i / w);
  const r: number[] = [];
  if (y > 0) r.push(i - w);
  if (x < w - 1) r.push(i + 1);
  if (y < h - 1) r.push(i + w);
  if (x > 0) r.push(i - 1);
  return r;
};

export const DIRS: [number, number][] = [
  [0, -1], // up
  [1, 0], // right
  [0, 1], // down
  [-1, 0], // left
];

// ===========================================================================
// LIGHTS OUT
// ===========================================================================
export const lightsToggle = (
  cells: boolean[],
  size: number,
  idx: number,
): boolean[] => {
  const next = [...cells];
  const x = idx % size;
  const y = Math.floor(idx / size);
  const flip = (xx: number, yy: number) => {
    if (xx >= 0 && yy >= 0 && xx < size && yy < size)
      next[yy * size + xx] = !next[yy * size + xx];
  };
  flip(x, y);
  flip(x - 1, y);
  flip(x + 1, y);
  flip(x, y - 1);
  flip(x, y + 1);
  return next;
};

/** Starts from "all off" and presses `presses` distinct cells => always solvable. */
export const generateLights = (size: number, presses: number): boolean[] => {
  for (let attempt = 0; attempt < 50; attempt++) {
    let cells: boolean[] = Array(size * size).fill(false);
    shuffle(range(size * size))
      .slice(0, presses)
      .forEach((i) => {
        cells = lightsToggle(cells, size, i);
      });
    if (cells.some(Boolean)) return cells;
  }
  return lightsToggle(Array(size * size).fill(false), size, 0);
};

// ===========================================================================
// COLOR SORT (water-sort style)
// ===========================================================================
export type Tubes = number[][];

export const tubesSolved = (tubes: Tubes, cap: number) =>
  tubes.every(
    (t) => t.length === 0 || (t.length === cap && t.every((c) => c === t[0])),
  );

export const canPour = (
  tubes: Tubes,
  from: number,
  to: number,
  cap: number,
) => {
  if (from === to) return false;
  const a = tubes[from];
  const b = tubes[to];
  if (!a.length || b.length >= cap) return false;
  return !b.length || b[b.length - 1] === a[a.length - 1];
};

/** Moves the whole run of same-coloured balls on top (as many as fit). */
export const pour = (
  tubes: Tubes,
  from: number,
  to: number,
  cap: number,
): Tubes => {
  const next = tubes.map((t) => [...t]);
  while (canPour(next, from, to, cap))
    next[to].push(next[from].pop() as number);
  return next;
};

/** Returns true when the tubes can be solved (bounded search). */
export const solveTubes = (
  tubes: Tubes,
  cap: number,
  nodeCap = 50000,
): boolean => {
  const key = (t: Tubes) =>
    t
      .map((x) => x.join(""))
      .sort()
      .join("|");
  const seen = new Set<string>([key(tubes)]);
  const stack: Tubes[] = [tubes];
  while (stack.length && seen.size < nodeCap) {
    const s = stack.pop() as Tubes;
    if (tubesSolved(s, cap)) return true;
    for (let i = 0; i < s.length; i++) {
      for (let j = 0; j < s.length; j++) {
        if (!canPour(s, i, j, cap)) continue;
        // pointless: pouring a pure tube into an empty tube
        if (
          !s[j].length &&
          s[i].every((c) => c === s[i][0]) &&
          s[i].length === cap
        )
          continue;
        const n = pour(s, i, j, cap);
        const k = key(n);
        if (!seen.has(k)) {
          seen.add(k);
          stack.push(n);
        }
      }
    }
  }
  return false;
};

export const generateColorSort = (
  colors: number,
  empty: number,
  cap: number,
): Tubes => {
  for (let attempt = 0; attempt < 100; attempt++) {
    const balls = shuffle(
      range(colors).flatMap((c) => Array(cap).fill(c) as number[]),
    );
    const tubes: Tubes = range(colors).map((i) =>
      balls.slice(i * cap, (i + 1) * cap),
    );
    if (tubes.some((t) => t.every((c) => c === t[0]))) continue;
    return [...tubes, ...range(empty).map(() => [] as number[])];
  }
  // fallback: a trivial-but-valid board
  const tubes: Tubes = range(colors).map((c) => Array(cap).fill(c) as number[]);
  [tubes[0][cap - 1], tubes[1][cap - 1]] = [
    tubes[1][cap - 1],
    tubes[0][cap - 1],
  ];
  return [...tubes, ...range(empty).map(() => [] as number[])];
};

// ===========================================================================
// CODEBREAKER (Mastermind)
// ===========================================================================
export const generateSecret = (
  pegs: number,
  colors: number,
  unique: boolean,
): number[] =>
  unique
    ? shuffle(range(colors)).slice(0, pegs)
    : range(pegs).map(() => rand(colors));

export const scoreGuess = (secret: number[], guess: number[]) => {
  let exact = 0;
  const restSecret: number[] = [];
  const restGuess: number[] = [];
  secret.forEach((s, i) => {
    if (guess[i] === s) exact++;
    else {
      restSecret.push(s);
      restGuess.push(guess[i]);
    }
  });
  let partial = 0;
  restGuess.forEach((g) => {
    const k = restSecret.indexOf(g);
    if (k >= 0) {
      partial++;
      restSecret.splice(k, 1);
    }
  });
  return { exact, partial };
};

// ===========================================================================
// FLOW / NUMBERLINK
// ===========================================================================
export interface FlowPuzzle {
  size: number;
  pairs: [number, number][]; // endpoints (cell indexes) of each colour
  solution: number[][]; // one valid full-board solution (for tests / hints)
}

/** Random Hamiltonian path on a size x size grid (Warnsdorff-style DFS). */
const hamiltonianPath = (size: number, maxSteps = 20000): number[] | null => {
  const N = size * size;
  const visited: boolean[] = Array(N).fill(false);
  const path: number[] = [];
  let steps = 0;
  const free = (n: number) =>
    neighbors(n, size, size).filter((m) => !visited[m]).length;
  const dfs = (i: number): boolean => {
    if (++steps > maxSteps) return false;
    visited[i] = true;
    path.push(i);
    if (path.length === N) return true;
    const cand = shuffle(
      neighbors(i, size, size).filter((n) => !visited[n]),
    ).sort((a, b) => free(a) - free(b));
    for (const n of cand) {
      if (dfs(n)) return true;
      if (steps > maxSteps) break;
    }
    visited[i] = false;
    path.pop();
    return false;
  };
  return dfs(rand(N)) ? path : null;
};

export const generateFlow = (size: number, pairs: number): FlowPuzzle => {
  const N = size * size;
  for (let attempt = 0; attempt < 300; attempt++) {
    const path = hamiltonianPath(size);
    if (!path) continue;
    // pick (pairs - 1) cut points so every segment has >= 3 cells
    const cuts: number[] = [];
    let tries = 0;
    while (cuts.length < pairs - 1 && tries++ < 100) {
      const c = randInt(3, N - 3);
      if (cuts.every((o) => Math.abs(o - c) >= 3)) cuts.push(c);
    }
    if (cuts.length < pairs - 1) continue;
    cuts.sort((a, b) => a - b);
    const bounds = [0, ...cuts, N];
    const solution: number[][] = [];
    for (let i = 0; i < bounds.length - 1; i++)
      solution.push(path.slice(bounds[i], bounds[i + 1]));
    if (solution.some((s) => s.length < 3)) continue;
    return {
      size,
      pairs: solution.map((s) => [s[0], s[s.length - 1]] as [number, number]),
      solution,
    };
  }
  // fallback (placeholder): snake path cut in equal parts
  const snake = range(N).map((i) => {
    const y = Math.floor(i / size);
    const x = i % size;
    return y * size + (y % 2 === 0 ? x : size - 1 - x);
  });
  const per = Math.floor(N / pairs);
  const solution = range(pairs).map((p) =>
    snake.slice(p * per, p === pairs - 1 ? N : (p + 1) * per),
  );
  return {
    size,
    pairs: solution.map((s) => [s[0], s[s.length - 1]] as [number, number]),
    solution,
  };
};

export const flowSolved = (
  paths: Record<number, number[]>,
  pairs: [number, number][],
) =>
  pairs.every(([a, b], k) => {
    const p = paths[k];
    if (!p || p.length < 2) return false;
    const first = p[0];
    const last = p[p.length - 1];
    return (first === a && last === b) || (first === b && last === a);
  });

// ===========================================================================
// UNBLOCK (Rush Hour)  - 6x6 board, car 0 is the red one on row 2, exit on the right
// ===========================================================================
export interface Car {
  x: number;
  y: number;
  len: number;
  horiz: boolean;
}
export const UNBLOCK_N = 6;

const occupancy = (cars: Car[], skip = -1): number[] => {
  const g: number[] = Array(UNBLOCK_N * UNBLOCK_N).fill(-1);
  cars.forEach((c, i) => {
    if (i === skip) return;
    for (let k = 0; k < c.len; k++) {
      const x = c.horiz ? c.x + k : c.x;
      const y = c.horiz ? c.y : c.y + k;
      g[y * UNBLOCK_N + x] = i;
    }
  });
  return g;
};

/** Positions (along the car's axis) the car can slide to. */
export const unblockReach = (cars: Car[], i: number): number[] => {
  const g = occupancy(cars, i);
  const c = cars[i];
  const pos = c.horiz ? c.x : c.y;
  const res: number[] = [];
  for (let p = pos + 1; p + c.len - 1 < UNBLOCK_N; p++) {
    const end = p + c.len - 1;
    const cell = c.horiz ? c.y * UNBLOCK_N + end : end * UNBLOCK_N + c.x;
    if (g[cell] !== -1) break;
    res.push(p);
  }
  for (let p = pos - 1; p >= 0; p--) {
    const cell = c.horiz ? c.y * UNBLOCK_N + p : p * UNBLOCK_N + c.x;
    if (g[cell] !== -1) break;
    res.push(p);
  }
  return res;
};

export const unblockSet = (cars: Car[], i: number, p: number): Car[] =>
  cars.map((c, j) => (j !== i ? c : c.horiz ? { ...c, x: p } : { ...c, y: p }));

export const unblockWon = (cars: Car[]) =>
  cars[0].x + cars[0].len === UNBLOCK_N;

/** BFS: minimum number of moves (sliding any distance = 1 move). -1 if unsolvable / too big. */
export const solveUnblock = (cars: Car[], cap = 40000): number => {
  const n = cars.length;
  const horiz = cars.map((c) => c.horiz);
  const len = cars.map((c) => c.len);
  const fixed = cars.map((c) => (c.horiz ? c.y : c.x)); // the coordinate that never changes
  const key = (s: number[]) => s.reduce((acc, v) => acc * UNBLOCK_N + v, 0);
  const startState = cars.map((c) => (c.horiz ? c.x : c.y));
  const seen = new Set<number>([key(startState)]);
  let frontier: number[][] = [startState];
  let d = 0;
  const occ = new Int8Array(UNBLOCK_N * UNBLOCK_N);
  const cellAt = (i: number, p: number) =>
    horiz[i] ? fixed[i] * UNBLOCK_N + p : p * UNBLOCK_N + fixed[i];
  while (frontier.length) {
    const next: number[][] = [];
    for (const s of frontier) {
      if (s[0] + len[0] === UNBLOCK_N) return d;
      occ.fill(-1);
      for (let i = 0; i < n; i++)
        for (let k = 0; k < len[i]; k++) occ[cellAt(i, s[i] + k)] = i;
      for (let i = 0; i < n; i++) {
        for (let p = s[i] + 1; p + len[i] - 1 < UNBLOCK_N; p++) {
          if (occ[cellAt(i, p + len[i] - 1)] !== -1) break;
          const ns = s.slice();
          ns[i] = p;
          const k = key(ns);
          if (!seen.has(k)) {
            seen.add(k);
            next.push(ns);
          }
        }
        for (let p = s[i] - 1; p >= 0; p--) {
          if (occ[cellAt(i, p)] !== -1) break;
          const ns = s.slice();
          ns[i] = p;
          const k = key(ns);
          if (!seen.has(k)) {
            seen.add(k);
            next.push(ns);
          }
        }
      }
    }
    if (seen.size > cap) return -1;
    frontier = next;
    d++;
  }
  return -1;
};

/**
 * Boards (lib/UnblockLevels.ts) are stored as 36-char strings, row by row: "." = empty, "A" = Santa (red car), other
 * letters = one car each.
 */
export const parseUnblock = (board: string): Car[] => {
  const cells = new Map<string, number[]>();
  for (let i = 0; i < UNBLOCK_N * UNBLOCK_N; i++) {
    const ch = board[i];
    if (ch === ".") continue;
    cells.set(ch, [...(cells.get(ch) ?? []), i]);
  }
  const toCar = (idx: number[]): Car => {
    const x = idx[0] % UNBLOCK_N;
    const y = Math.floor(idx[0] / UNBLOCK_N);
    const horiz = idx.length > 1 && Math.floor(idx[1] / UNBLOCK_N) === y;
    return { x, y, len: idx.length, horiz };
  };
  const letters = [...cells.keys()].sort();
  return letters.map((l) => toCar(cells.get(l) as number[]));
};

/** Inverse of parseUnblock (car i gets letter A + i). */
export const encodeUnblock = (cars: Car[]): string => {
  const g: string[] = Array(UNBLOCK_N * UNBLOCK_N).fill(".");
  cars.forEach((c, i) => {
    for (let k = 0; k < c.len; k++) {
      const x = c.horiz ? c.x + k : c.x;
      const y = c.horiz ? c.y : c.y + k;
      g[y * UNBLOCK_N + x] = String.fromCharCode(65 + i);
    }
  });
  return g.join("");
};

/** Mirror top <-> bottom. Same puzzle (same shortest solution), different look. */
export const flipUnblock = (cars: Car[]): Car[] =>
  cars.map((c) => ({
    ...c,
    y: c.horiz ? UNBLOCK_N - 1 - c.y : UNBLOCK_N - c.len - c.y,
  }));

/**
 * Picks a random board of the list and varies it: random top/bottom mirror and
 * random order of the other cars (so their colours change). Santa stays car 0.
 */
export const pickUnblock = (boards: string[]): Car[] => {
  const cars = parseUnblock(pick(boards));
  const [santa, ...others] = Math.random() < 0.5 ? flipUnblock(cars) : cars;
  return [santa, ...shuffle(others)];
};

// ===========================================================================
// ICE SLIDE (boards in lib/IceLevels.ts)
// ===========================================================================
export const ICE_EMPTY = 0;
export const ICE_ROCK = 1;
/** ICE_ARROW + DIRS index (0 up, 1 right, 2 down, 3 left) */
export const ICE_ARROW = 2;

export interface IcePuzzle {
  size: number;
  /** ICE_EMPTY / ICE_ROCK / ICE_ARROW + direction, row by row */
  cells: number[];
  start: number;
  goal: number;
}

export const isIceArrow = (v: number) => v >= ICE_ARROW && v < ICE_ARROW + 4;

/**
 * Cells the player slides through from `pos` going `dir` (pos not included), so the last one
 * is where they stop. Stops before a tree / the edge and on the goal. Entering an arrow sends
 * the player the arrow's way, whatever way they came from.
 * [] = can't move that way; null = the arrows send the player round in an endless loop.
 */
export const icePath = (
  p: IcePuzzle,
  pos: number,
  dir: number,
): number[] | null => {
  const { size, cells, goal } = p;
  let x = pos % size;
  let y = Math.floor(pos / size);
  let d = dir;
  const path: number[] = [];
  const seen = new Set<number>();
  for (;;) {
    const nx = x + DIRS[d][0];
    const ny = y + DIRS[d][1];
    if (nx < 0 || ny < 0 || nx >= size || ny >= size) break;
    if (cells[ny * size + nx] === ICE_ROCK) break;
    x = nx;
    y = ny;
    const i = y * size + x;
    path.push(i);
    if (i === goal) break;
    if (isIceArrow(cells[i])) {
      d = cells[i] - ICE_ARROW;
      if (seen.has(i * 4 + d)) return null;
      seen.add(i * 4 + d);
    }
  }
  return path;
};

/** Where the player stops (pos itself when the move is impossible). */
export const iceSlide = (p: IcePuzzle, pos: number, dir: number): number => {
  const path = icePath(p, pos, dir);
  return path && path.length ? path[path.length - 1] : pos;
};

/**
 * Shortest solution (in moves) by BFS over the cells the player can stop on.
 *  - moves = -1 when the goal can't be reached
 *  - arrows = arrows crossed by that shortest solution
 *  - loop = some reachable move sends the player round forever (such boards are not used)
 *  - stops = cells the player can stop on
 */
export const solveIce = (p: IcePuzzle) => {
  const prev = new Map<number, { from: number; arrows: number }>();
  prev.set(p.start, { from: -1, arrows: 0 });
  const queue = [p.start];
  const dist = new Map<number, number>([[p.start, 0]]);
  let loop = false;
  for (let h = 0; h < queue.length; h++) {
    const pos = queue[h];
    if (pos === p.goal) continue;
    for (let d = 0; d < 4; d++) {
      const path = icePath(p, pos, d);
      if (path === null) {
        loop = true;
        continue;
      }
      if (!path.length) continue;
      const next = path[path.length - 1];
      if (dist.has(next)) continue;
      dist.set(next, (dist.get(pos) as number) + 1);
      prev.set(next, {
        from: pos,
        arrows: path.filter((i) => isIceArrow(p.cells[i])).length,
      });
      queue.push(next);
    }
  }
  const moves = dist.get(p.goal) ?? -1;
  let arrows = 0;
  if (moves > 0)
    for (let c = p.goal; c !== p.start; ) {
      const s = prev.get(c) as { from: number; arrows: number };
      arrows += s.arrows;
      c = s.from;
    }
  return { moves, arrows, loop, stops: dist.size };
};

/** Board as text: "start,goal,cells" with one digit per cell (see IcePuzzle). */
export const parseIce = (board: string): IcePuzzle => {
  const [start, goal, cells] = board.split(",");
  return {
    size: Math.round(Math.sqrt(cells.length)),
    cells: cells.split("").map(Number),
    start: Number(start),
    goal: Number(goal),
  };
};

export const encodeIce = (p: IcePuzzle): string =>
  `${p.start},${p.goal},${p.cells.join("")}`;

/** t = 0..7: bit 0 mirrors left / right, then t >> 1 quarter turns clockwise. */
export const transformIce = (p: IcePuzzle, t: number): IcePuzzle => {
  const n = p.size;
  const map = (i: number) => {
    let x = i % n;
    let y = Math.floor(i / n);
    if (t & 1) x = n - 1 - x;
    for (let r = 0; r < t >> 1; r++) [x, y] = [n - 1 - y, x];
    return y * n + x;
  };
  const turn = (v: number) => {
    if (!isIceArrow(v)) return v;
    let d = v - ICE_ARROW;
    if (t & 1 && d % 2 === 1) d = 4 - d; // right <-> left
    d = (d + (t >> 1)) % 4; // a clockwise turn: up -> right -> down -> left
    return ICE_ARROW + d;
  };
  const cells: number[] = Array(n * n).fill(ICE_EMPTY);
  p.cells.forEach((v, i) => (cells[map(i)] = turn(v)));
  return { size: n, cells, start: map(p.start), goal: map(p.goal) };
};

/** Random board of the list, randomly rotated / mirrored for more variety. */
export const pickIce = (boards: string[]): IcePuzzle =>
  transformIce(parseIce(pick(boards)), rand(8));

// ===========================================================================
// SOKOBAN (boards in lib/SokobanLevels.ts)
// ===========================================================================
export interface SokobanPuzzle {
  size: number;
  walls: boolean[];
  boxes: number[];
  targets: number[];
  player: number;
}

export interface SokobanState {
  boxes: number[];
  player: number;
}

/** Applies a move; returns null when blocked. */
export const sokobanMove = (
  walls: boolean[],
  size: number,
  s: SokobanState,
  dir: [number, number],
): SokobanState | null => {
  const px = (s.player % size) + dir[0];
  const py = Math.floor(s.player / size) + dir[1];
  const inside = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < size && y < size;
  if (!inside(px, py) || walls[py * size + px]) return null;
  const target = py * size + px;
  const bi = s.boxes.indexOf(target);
  if (bi < 0) return { boxes: s.boxes, player: target };
  const bx = px + dir[0];
  const by = py + dir[1];
  if (
    !inside(bx, by) ||
    walls[by * size + bx] ||
    s.boxes.includes(by * size + bx)
  )
    return null;
  const boxes = [...s.boxes];
  boxes[bi] = by * size + bx;
  return { boxes, player: target };
};

export const sokobanSolved = (boxes: number[], targets: number[]) =>
  boxes.every((b) => targets.includes(b));

/**
 * Boards (lib/SokobanLevels.ts) are stored as size*size chars, row by row, in the usual Sokoban notation:
 * "#" tree (wall), "-" floor, "$" gift, "." target, "*" gift on target, "@" Santa, "+" Santa on target.
 */
export const parseSokoban = (board: string): SokobanPuzzle => {
  const size = Math.round(Math.sqrt(board.length));
  const walls: boolean[] = [];
  const boxes: number[] = [];
  const targets: number[] = [];
  let player = 0;
  [...board].forEach((ch, i) => {
    walls.push(ch === "#");
    if (ch === "$" || ch === "*") boxes.push(i);
    if (ch === "." || ch === "*" || ch === "+") targets.push(i);
    if (ch === "@" || ch === "+") player = i;
  });
  return { size, walls, boxes, targets, player };
};

export const encodeSokoban = (p: SokobanPuzzle): string =>
  range(p.size * p.size)
    .map((i) => {
      if (p.walls[i]) return "#";
      const box = p.boxes.includes(i);
      const target = p.targets.includes(i);
      if (i === p.player) return target ? "+" : "@";
      if (box) return target ? "*" : "$";
      return target ? "." : "-";
    })
    .join("");

/**
 * The 8 rotations / mirrors of a square board are the same puzzle (same shortest solution).
 * `t` = 0..7: bit 0 mirrors, bits 1-2 rotate 0 / 90 / 180 / 270 degrees.
 */
export const transformSokoban = (
  p: SokobanPuzzle,
  t: number,
): SokobanPuzzle => {
  const n = p.size;
  const map = (i: number) => {
    let x = i % n;
    let y = Math.floor(i / n);
    if (t & 1) x = n - 1 - x;
    for (let r = 0; r < t >> 1; r++) [x, y] = [n - 1 - y, x];
    return y * n + x;
  };
  const walls: boolean[] = Array(n * n).fill(false);
  p.walls.forEach((w, i) => (walls[map(i)] = w));
  return {
    size: n,
    walls,
    boxes: p.boxes.map(map),
    targets: p.targets.map(map),
    player: map(p.player),
  };
};

/** Random board of the list, randomly rotated / mirrored for more variety. */
export const pickSokoban = (boards: string[]): SokobanPuzzle =>
  transformSokoban(parseSokoban(pick(boards)), rand(8));

/** Cells Santa can walk to without pushing anything. */
export const sokobanReach = (
  walls: boolean[],
  size: number,
  boxes: number[],
  from: number,
): Set<number> => {
  const seen = new Set<number>([from]);
  const stack = [from];
  while (stack.length) {
    const c = stack.pop() as number;
    for (const nb of neighbors(c, size, size)) {
      if (!seen.has(nb) && !walls[nb] && !boxes.includes(nb)) {
        seen.add(nb);
        stack.push(nb);
      }
    }
  }
  return seen;
};

/** BFS: minimum number of pushes to solve (walking is free). -1 if unsolvable / too big. */
export const solveSokoban = (p: SokobanPuzzle, cap = 500000): number => {
  const { size, walls, targets } = p;
  const key = (boxes: number[], reach: Set<number>) =>
    `${[...boxes].sort((a, b) => a - b).join(",")}|${Math.min(...reach)}`;
  type Node = { boxes: number[]; player: number };
  const startReach = sokobanReach(walls, size, p.boxes, p.player);
  const seen = new Set<string>([key(p.boxes, startReach)]);
  let frontier: Node[] = [{ boxes: p.boxes, player: p.player }];
  for (let d = 0; frontier.length; d++) {
    const next: Node[] = [];
    for (const s of frontier) {
      if (sokobanSolved(s.boxes, targets)) return d;
      const reach = sokobanReach(walls, size, s.boxes, s.player);
      s.boxes.forEach((b, bi) => {
        DIRS.forEach(([dx, dy]) => {
          const bx = b % size;
          const by = Math.floor(b / size);
          const from = (by - dy) * size + (bx - dx); // where Santa stands to push
          const to = (by + dy) * size + (bx + dx); // where the gift goes
          const inside = (x: number, y: number) =>
            x >= 0 && y >= 0 && x < size && y < size;
          if (!inside(bx - dx, by - dy) || !reach.has(from)) return;
          if (!inside(bx + dx, by + dy) || walls[to] || s.boxes.includes(to))
            return;
          const boxes = s.boxes.map((x, j) => (j === bi ? to : x));
          const k = key(boxes, sokobanReach(walls, size, boxes, b));
          if (seen.has(k)) return;
          seen.add(k);
          next.push({ boxes, player: b });
        });
      });
    }
    if (seen.size > cap) return -1;
    frontier = next;
  }
  return -1;
};

// ===========================================================================
// FLOOD IT
// ===========================================================================
export const floodFill = (
  grid: number[],
  size: number,
  color: number,
): number[] => {
  const old = grid[0];
  if (old === color) return grid;
  const next = [...grid];
  const stack = [0];
  const seen = new Set<number>([0]);
  while (stack.length) {
    const i = stack.pop() as number;
    next[i] = color;
    for (const n of neighbors(i, size, size)) {
      if (!seen.has(n) && grid[n] === old) {
        seen.add(n);
        stack.push(n);
      }
    }
  }
  return next;
};

export const floodDone = (grid: number[]) => grid.every((c) => c === grid[0]);

const floodRegion = (grid: number[], size: number) => {
  let n = 0;
  const seen = new Set<number>([0]);
  const stack = [0];
  while (stack.length) {
    const i = stack.pop() as number;
    n++;
    for (const m of neighbors(i, size, size))
      if (!seen.has(m) && grid[m] === grid[0]) {
        seen.add(m);
        stack.push(m);
      }
  }
  return n;
};

/** Greedy solver (pick the colour that grows the flooded area the most). */
export const greedyFlood = (
  grid: number[],
  size: number,
  colors: number,
): number => {
  let g = grid;
  let moves = 0;
  while (!floodDone(g) && moves < 200) {
    let bestColor = 0;
    let bestSize = -1;
    for (let c = 0; c < colors; c++) {
      if (c === g[0]) continue;
      const s = floodRegion(floodFill(g, size, c), size);
      if (s > bestSize) {
        bestSize = s;
        bestColor = c;
      }
    }
    g = floodFill(g, size, bestColor);
    moves++;
  }
  return moves;
};

export const generateFlood = (size: number, colors: number, slack: number) => {
  for (let attempt = 0; attempt < 20; attempt++) {
    const grid = range(size * size).map(() => rand(colors));
    if (floodDone(grid)) continue;
    return { grid, limit: greedyFlood(grid, size, colors) + slack };
  }
  const grid = range(size * size).map((i) => i % colors);
  return { grid, limit: greedyFlood(grid, size, colors) + slack };
};

// ===========================================================================
// SPINNING RINGS
// ===========================================================================
export const ringsMove = (
  offsets: number[],
  ring: number,
  dir: 1 | -1,
  coupled: boolean,
  seg: number,
): number[] => {
  const o = [...offsets];
  o[ring] = (o[ring] + dir + seg) % seg;
  if (coupled) {
    const partner = ring < o.length - 1 ? ring + 1 : ring - 1;
    o[partner] = (o[partner] - dir + seg) % seg;
  }
  return o;
};

export const ringsSolved = (offsets: number[]) =>
  offsets.every((o) => o === offsets[0]);

export const generateRings = (
  rings: number,
  seg: number,
  coupled: boolean,
  scramble: number,
): number[] => {
  for (let attempt = 0; attempt < 50; attempt++) {
    let o: number[] = Array(rings).fill(0);
    for (let i = 0; i < scramble; i++)
      o = ringsMove(o, rand(rings), Math.random() < 0.5 ? 1 : -1, coupled, seg);
    if (!ringsSolved(o)) return o;
  }
  return ringsMove(Array(rings).fill(0), 0, 1, coupled, seg);
};

// ===========================================================================
// WATER JUGS
// ===========================================================================
export const jugActions = (state: number[], caps: number[]): number[][] => {
  const res: number[][] = [];
  for (let i = 0; i < caps.length; i++) {
    if (state[i] < caps[i]) {
      const s = [...state];
      s[i] = caps[i];
      res.push(s);
    }
    if (state[i] > 0) {
      const s = [...state];
      s[i] = 0;
      res.push(s);
    }
    for (let j = 0; j < caps.length; j++) {
      if (i === j || state[i] === 0 || state[j] === caps[j]) continue;
      const amt = Math.min(state[i], caps[j] - state[j]);
      const s = [...state];
      s[i] -= amt;
      s[j] += amt;
      res.push(s);
    }
  }
  return res;
};

export const jugPour = (
  state: number[],
  caps: number[],
  from: number,
  to: number,
): number[] => {
  const amt = Math.min(state[from], caps[to] - state[to]);
  const s = [...state];
  s[from] -= amt;
  s[to] += amt;
  return s;
};

export interface JugsPuzzle {
  caps: number[];
  target: number;
  min: number;
}

export const generateJugs = (
  jugs: number,
  maxCap: number,
  min: number,
  max: number,
): JugsPuzzle => {
  for (let attempt = 0; attempt < 200; attempt++) {
    const caps = shuffle(range(maxCap - 1).map((i) => i + 2))
      .slice(0, jugs)
      .sort((a, b) => a - b);
    if (Math.max(...caps) < maxCap - 2) continue;
    // BFS over all states, remember the first distance at which each amount shows up
    const key = (s: number[]) => s.join(",");
    const dist = new Map<string, number>([[key(caps.map(() => 0)), 0]]);
    const queue: number[][] = [caps.map(() => 0)];
    const firstSeen = new Map<number, number>();
    for (let h = 0; h < queue.length; h++) {
      const s = queue[h];
      const d = dist.get(key(s)) as number;
      s.forEach((v) => {
        if (v > 0 && !firstSeen.has(v)) firstSeen.set(v, d);
      });
      for (const n of jugActions(s, caps)) {
        if (!dist.has(key(n))) {
          dist.set(key(n), d + 1);
          queue.push(n);
        }
      }
    }
    const targets = [...firstSeen.entries()].filter(
      ([v, d]) => !caps.includes(v) && d >= min && d <= max,
    );
    if (targets.length) {
      const [target, d] = pick(targets);
      return { caps, target, min: d };
    }
  }
  return { caps: [3, 5], target: 4, min: 6 };
};

// ===========================================================================
// LASER & MIRRORS
// ===========================================================================
/**
 * Cell values:
 *  0          empty
 *  1 / 2      two-sided mirror "/" or "\" (a tap flips it)
 *  3 4 5 6    one-sided mirror, rotated 0 / 90 / 180 / 270 degrees (a tap turns it 90 degrees):
 *             3 = "/" reflecting top-left,  4 = "\" reflecting top-right,
 *             5 = "/" reflecting bottom-right, 6 = "\" reflecting bottom-left.
 *             The other side (brown) stops the beam.
 *  7          block: stops the beam (can't be touched)
 *  8 9 10 11  one-way gate: the beam only goes through moving up / right / down / left
 *             (same order as DIRS); any other way stops it (can't be touched)
 */
export const LASER_EMPTY = 0;
export const LASER_BLOCK = 7;
export const LASER_GATE = 8; // + direction index

export interface LaserPuzzle {
  size: number;
  row: number; // the beam enters from the left edge on this row
  mirrors: number[]; // cell values (see above), starting state
  target: number;
}

export const isLaserMirror = (v: number) => v >= 1 && v <= 6;
export const isOneSided = (v: number) => v >= 3 && v <= 6;
export const isLaserGate = (v: number) => v >= LASER_GATE && v < LASER_GATE + 4;

/** Next state when the player taps a mirror. */
export const turnMirror = (v: number) =>
  v === 1 ? 2 : v === 2 ? 1 : isOneSided(v) ? 3 + ((v - 3 + 1) % 4) : v;

/** All the states a mirror can be turned into (its own included). */
export const mirrorStates = (v: number) =>
  isOneSided(v) ? [3, 4, 5, 6] : isLaserMirror(v) ? [1, 2] : [v];

/** Taps needed to turn mirror `from` into `to`. */
export const mirrorTaps = (from: number, to: number) =>
  isOneSided(from) ? (to - from + 4) % 4 : from === to ? 0 : 1;

/**
 * What a cell does to a beam moving (dx, dy): the new direction, or null when it stops there.
 * "/" sends right->up, down->left, left->down, up->right. "\" sends right->down, up->left,
 * left->up, down->right.
 */
export const laserStep = (
  v: number,
  dx: number,
  dy: number,
): [number, number] | null => {
  if (v === LASER_EMPTY) return [dx, dy];
  if (v === LASER_BLOCK) return null;
  if (isLaserGate(v)) {
    const [gx, gy] = DIRS[v - LASER_GATE];
    return gx === dx && gy === dy ? [dx, dy] : null;
  }
  const slash = v === 1 || v === 3 || v === 5; // "/"
  if (isOneSided(v)) {
    // which face the beam hits: 0 top-left, 1 top-right, 2 bottom-right, 3 bottom-left
    const face = slash
      ? dx === 1 || dy === 1
        ? 0
        : 2
      : dx === 1 || dy === -1
        ? 3
        : 1;
    if (face !== v - 3) return null; // brown side
  }
  return slash ? [-dy, -dx] : [dy, dx];
};

export const traceLaser = (
  mirrors: number[],
  size: number,
  row: number,
  target: number,
) => {
  const pts: [number, number][] = [[0, row + 0.5]];
  let x = 0;
  let y = row;
  let dx = 1;
  let dy = 0;
  let hit = false;
  for (let s = 0; s < size * size * 4; s++) {
    const idx = y * size + x;
    const turn = laserStep(mirrors[idx], dx, dy);
    if (!turn) {
      // stopped: a block / gate stops it at the cell's edge, a mirror's back at its centre
      const centre = isLaserMirror(mirrors[idx]);
      pts.push(
        centre ? [x + 0.5, y + 0.5] : [x + 0.5 - dx * 0.5, y + 0.5 - dy * 0.5],
      );
      break;
    }
    pts.push([x + 0.5, y + 0.5]);
    if (idx === target) {
      hit = true;
      break;
    }
    [dx, dy] = turn;
    x += dx;
    y += dy;
    if (x < 0 || y < 0 || x >= size || y >= size) {
      pts.push([x - dx * 0.5 + 0.5, y - dy * 0.5 + 0.5]);
      break;
    }
  }
  return { pts, hit };
};

/**
 * Tries every orientation of the mirrors the beam meets (mirrors it never reaches don't matter).
 * Returns the solutions found (each: the state of the mirrors on the beam's way), up to `cap`.
 */
export const solveLaser = (p: LaserPuzzle, cap = 2): Map<number, number>[] => {
  const { size, row, target, mirrors } = p;
  const solutions: Map<number, number>[] = [];
  const fixed = new Map<number, number>();
  const run = (x: number, y: number, dx: number, dy: number, steps: number) => {
    for (; steps < size * size * 4; steps++) {
      if (solutions.length >= cap) return;
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      const idx = y * size + x;
      const v = mirrors[idx];
      if (isLaserMirror(v) && !fixed.has(idx)) {
        for (const state of mirrorStates(v)) {
          const turn = laserStep(state, dx, dy);
          if (!turn) continue;
          fixed.set(idx, state);
          if (idx === target) solutions.push(new Map(fixed));
          else run(x + turn[0], y + turn[1], turn[0], turn[1], steps + 1);
          fixed.delete(idx);
          if (solutions.length >= cap) return;
        }
        return;
      }
      const turn = laserStep(
        isLaserMirror(v) ? (fixed.get(idx) as number) : v,
        dx,
        dy,
      );
      if (!turn) return;
      if (idx === target) {
        solutions.push(new Map(fixed));
        return;
      }
      [dx, dy] = turn;
      x += dx;
      y += dy;
    }
  };
  run(0, row, 1, 0, 0);
  return solutions;
};

/**
 * Boards (lib/LaserLevels.ts):
 * "row,target,cells" where cells has one character per cell, row by row: the cell value in
 * base 12 ("0"-"9", "a" = 10, "b" = 11).
 */
export const parseLaser = (board: string): LaserPuzzle => {
  const [row, target, cells] = board.split(",");
  return {
    size: Math.round(Math.sqrt(cells.length)),
    row: Number(row),
    target: Number(target),
    mirrors: [...cells].map((c) => parseInt(c, 12)),
  };
};

export const encodeLaser = (p: LaserPuzzle): string =>
  `${p.row},${p.target},${p.mirrors.map((v) => v.toString(12)).join("")}`;

/**
 * Mirror top <-> bottom: same puzzle, different look. "/" <-> "\", one-sided mirrors keep
 * their brown side on the mirrored side, gates up <-> down.
 */
export const flipLaser = (p: LaserPuzzle): LaserPuzzle => {
  const { size } = p;
  const flipValue = (v: number) => {
    if (v === 1 || v === 2) return 3 - v;
    if (isOneSided(v)) return 9 - v; // 3 <-> 6, 4 <-> 5
    if (v === LASER_GATE || v === LASER_GATE + 2) return 2 * LASER_GATE + 2 - v;
    return v;
  };
  const flipCell = (i: number) =>
    (size - 1 - Math.floor(i / size)) * size + (i % size);
  const mirrors: number[] = Array(size * size).fill(LASER_EMPTY);
  p.mirrors.forEach((v, i) => (mirrors[flipCell(i)] = flipValue(v)));
  return {
    size,
    row: size - 1 - p.row,
    target: flipCell(p.target),
    mirrors,
  };
};

/** Random board of the list, randomly mirrored top <-> bottom. */
export const pickLaser = (boards: string[]): LaserPuzzle => {
  const p = parseLaser(pick(boards));
  return Math.random() < 0.5 ? flipLaser(p) : p;
};

// ===========================================================================
// TANGRAM (polyomino version - TODO: swap for real tangram shapes)
// ===========================================================================
export type Cells = [number, number][];

export const normalizeCells = (cells: Cells): Cells => {
  const mx = Math.min(...cells.map((c) => c[0]));
  const my = Math.min(...cells.map((c) => c[1]));
  return cells
    .map(([x, y]) => [x - mx, y - my] as [number, number])
    .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
export const rotateCells = (cells: Cells): Cells =>
  normalizeCells(cells.map(([x, y]) => [-y, x] as [number, number]));

export interface TangramData {
  w: number;
  h: number;
  pieces: { id: number; cells: Cells }[]; // shown rotated randomly
  solution: number[]; // piece id per board cell
}

export const generateTangram = (
  w: number,
  h: number,
  size: number,
): TangramData => {
  const N = w * h;
  const id: number[] = Array(N).fill(-1);
  let next = 0;
  for (const start of shuffle(range(N))) {
    if (id[start] !== -1) continue;
    id[start] = next;
    const cells = [start];
    while (cells.length < size) {
      const frontier = cells
        .flatMap((c) => neighbors(c, w, h))
        .filter((n) => id[n] === -1);
      if (!frontier.length) break;
      const n = pick(frontier);
      id[n] = next;
      cells.push(n);
    }
    next++;
  }
  // merge pieces made of a single cell into a neighbour
  for (let p = 0; p < next; p++) {
    const cells = range(N).filter((i) => id[i] === p);
    if (cells.length !== 1) continue;
    const nb = neighbors(cells[0], w, h).find((n) => id[n] !== p);
    if (nb !== undefined) id[cells[0]] = id[nb];
  }
  const ids = [...new Set(id)];
  const pieces = ids.map((pid, k) => {
    let cells = normalizeCells(
      range(N)
        .filter((i) => id[i] === pid)
        .map((i) => [i % w, Math.floor(i / w)] as [number, number]),
    );
    for (let r = rand(4); r > 0; r--) cells = rotateCells(cells);
    return { id: k, cells };
  });
  const remap = new Map(ids.map((pid, k) => [pid, k]));
  return { w, h, pieces, solution: id.map((pid) => remap.get(pid) as number) };
};

/** Anchor = the piece's first cell (top-left-most) lands on (ax, ay). */
export const tangramCells = (cells: Cells, ax: number, ay: number): Cells =>
  cells.map(
    ([x, y]) =>
      [x - cells[0][0] + ax, y - cells[0][1] + ay] as [number, number],
  );

export const tangramCanPlace = (
  board: number[],
  w: number,
  h: number,
  cells: Cells,
  ax: number,
  ay: number,
) =>
  tangramCells(cells, ax, ay).every(
    ([x, y]) => x >= 0 && y >= 0 && x < w && y < h && board[y * w + x] === -1,
  );

// ===========================================================================
// SUM 10
// ===========================================================================
export interface Sum10Puzzle {
  cells: number[];
  rects: { x: number; y: number; w: number; h: number }[]; // the intended solution
}

const composition10 = (k: number): number[] => {
  const parts: number[] = Array(k).fill(1);
  let left = 10 - k;
  while (left > 0) {
    const i = rand(k);
    if (parts[i] < 9) {
      parts[i]++;
      left--;
    }
  }
  return parts;
};

export const generateSum10 = (w: number, h: number): Sum10Puzzle => {
  const SHAPES: [number, number][] = [
    [2, 1],
    [1, 2],
    [3, 1],
    [1, 3],
    [2, 2],
    [4, 1],
    [1, 4],
    [3, 2],
    [2, 3],
  ];
  for (let attempt = 0; attempt < 50; attempt++) {
    const taken: boolean[] = Array(w * h).fill(false);
    const rects: Sum10Puzzle["rects"] = [];
    const fill = (pos: number): boolean => {
      while (pos < w * h && taken[pos]) pos++;
      if (pos >= w * h) return true;
      const x = pos % w;
      const y = Math.floor(pos / w);
      for (const [rw, rh] of shuffle(SHAPES)) {
        if (x + rw > w || y + rh > h) continue;
        let free = true;
        for (let j = 0; j < rh && free; j++)
          for (let i = 0; i < rw; i++)
            if (taken[(y + j) * w + x + i]) free = false;
        if (!free) continue;
        for (let j = 0; j < rh; j++)
          for (let i = 0; i < rw; i++) taken[(y + j) * w + x + i] = true;
        rects.push({ x, y, w: rw, h: rh });
        if (fill(pos + 1)) return true;
        rects.pop();
        for (let j = 0; j < rh; j++)
          for (let i = 0; i < rw; i++) taken[(y + j) * w + x + i] = false;
      }
      return false;
    };
    if (!fill(0)) continue;
    const cells: number[] = Array(w * h).fill(0);
    rects.forEach((r) => {
      const digits = shuffle(composition10(r.w * r.h));
      let k = 0;
      for (let j = 0; j < r.h; j++)
        for (let i = 0; i < r.w; i++)
          cells[(r.y + j) * w + r.x + i] = digits[k++];
    });
    return { cells, rects };
  }
  return { cells: range(w * h).map((i) => (i % 2 === 0 ? 4 : 6)), rects: [] };
};

// ===========================================================================
// EQUATION
// ===========================================================================
/** Evaluates with normal precedence (* and / first). NaN if a division is not exact. */
export const evalExpr = (nums: number[], ops: string[]): number => {
  let sum = 0;
  let sign = 1;
  let term = nums[0];
  for (let i = 0; i < ops.length; i++) {
    const n = nums[i + 1];
    const op = ops[i];
    if (op === "*") term *= n;
    else if (op === "/") {
      if (term % n !== 0) return NaN;
      term /= n;
    } else {
      sum += sign * term;
      term = n;
      sign = op === "+" ? 1 : -1;
    }
  }
  return sum + sign * term;
};

export interface EquationPuzzle {
  nums: number[];
  start: string[]; // operators the player starts with
  target: number;
  solution: string[];
}

export const generateEquation = (
  count: number,
  allowed: string[],
): EquationPuzzle => {
  for (let attempt = 0; attempt < 300; attempt++) {
    const nums = range(count).map(() => randInt(1, 9));
    const solution = range(count - 1).map(() => pick(allowed));
    const target = evalExpr(nums, solution);
    if (!Number.isInteger(target) || target < 1 || target > 99) continue;
    const start = range(count - 1).map(() => allowed[0]);
    if (evalExpr(nums, start) === target) continue;
    return { nums, start, target, solution };
  }
  return {
    nums: [2, 3, 4],
    start: ["+", "+"],
    target: 14,
    solution: ["+", "*"],
  };
};

// ===========================================================================
// SEQUENCE
// ===========================================================================
export interface SequencePuzzle {
  kind: string;
  terms: number[]; // shown
  answer: number;
  options: number[];
}

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];

/**
 * Every kind returns the shown terms followed by the answer (the last value).
 * Pools below pick which kinds each level can draw.
 */
export const SEQ_KINDS: Record<string, () => number[]> = {
  // +d
  arith: () => {
    const a = randInt(1, 20);
    const d = randInt(2, 9);
    return range(6).map((i) => a + d * i);
  },
  // -d
  arithDown: () => {
    const d = randInt(2, 9);
    const a = d * 5 + randInt(1, 20);
    return range(6).map((i) => a - d * i);
  },
  // x2 / x3
  geom: () => {
    const a = randInt(1, 3);
    const r = randInt(2, 3);
    return range(6).map((i) => a * r ** i);
  },
  // halving
  geomDown: () => {
    const a = randInt(1, 3);
    return range(6).map((i) => a * 2 ** (5 - i));
  },
  squares: () => {
    const k = randInt(1, 4);
    return range(6).map((i) => (i + k) ** 2);
  },
  // n² + c
  squaresPlus: () => {
    const k = randInt(1, 4);
    // subtract only what keeps the first term positive
    const c =
      k > 1 && Math.random() < 0.5
        ? -randInt(1, Math.min(5, k * k - 1))
        : randInt(1, 5);
    return range(6).map((i) => (i + k) ** 2 + c);
  },
  cubes: () => {
    const k = randInt(1, 2);
    return range(6).map((i) => (i + k) ** 3);
  },
  fib: () => {
    const t = [randInt(1, 4), randInt(1, 6)];
    for (let i = 2; i < 6; i++) t.push(t[i - 1] + t[i - 2]);
    return t;
  },
  // each term = sum of the previous three
  tribonacci: () => {
    const t = [randInt(1, 2), randInt(1, 2), randInt(1, 3)];
    for (let i = 3; i < 6; i++) t.push(t[i - 1] + t[i - 2] + t[i - 3]);
    return t;
  },
  triangular: () => {
    const k = randInt(1, 3);
    return range(6).map((i) => ((i + k) * (i + k + 1)) / 2);
  },
  // +a, +b, +a, +b ...
  altadd: () => {
    const a = randInt(1, 5);
    const b = randInt(6, 12);
    const t = [randInt(1, 10)];
    for (let i = 0; i < 5; i++) t.push(t[i] + (i % 2 === 0 ? a : b));
    return t;
  },
  // +a, -b, +a, -b ...
  altSub: () => {
    const a = randInt(5, 9);
    const b = randInt(1, 4);
    const t = [randInt(5, 15)];
    for (let i = 0; i < 5; i++) t.push(t[i] + (i % 2 === 0 ? a : -b));
    return t;
  },
  // x2, +c, x2, +c ...
  altMul: () => {
    const c = randInt(1, 5);
    const t = [randInt(1, 4)];
    for (let i = 0; i < 5; i++) t.push(i % 2 === 0 ? t[i] * 2 : t[i] + c);
    return t;
  },
  // the step grows by 1 each time (+d, +d+e, +d+2e ...)
  quadratic: () => {
    const c = randInt(1, 6);
    const d = randInt(0, 4);
    const e = randInt(1, 3);
    return range(6).map((i) => c + d * i + (e * i * (i - 1)) / 2);
  },
  // the step doubles (+d, +2d, +4d ...)
  doubleDiff: () => {
    const a = randInt(1, 10);
    const d = randInt(1, 3);
    return range(6).map((i) => a + d * (2 ** i - 1));
  },
  // x2 + c
  muladd: () => {
    const c = randInt(1, 3);
    const t = [randInt(1, 3)];
    for (let i = 0; i < 5; i++) t.push(t[i] * 2 + c);
    return t;
  },
  primes: () => {
    const s = randInt(0, PRIMES.length - 6);
    return PRIMES.slice(s, s + 6);
  },
  // two sequences woven together: a, b, a+d, b+e, a+2d, b+2e, ?
  interleave: () => {
    const a = randInt(1, 10);
    const b = randInt(20, 30);
    const d = randInt(2, 6);
    const e = randInt(2, 6) * (Math.random() < 0.5 ? 1 : -1);
    return range(7).map((i) =>
      i % 2 === 0 ? a + d * (i / 2) : b + e * ((i - 1) / 2),
    );
  },
};

export const SEQ_POOLS: string[][] = [
  ["arith", "arithDown", "geom"],
  ["arith", "arithDown", "geom", "geomDown", "squares", "altadd"],
  [
    "geom",
    "geomDown",
    "squares",
    "squaresPlus",
    "altadd",
    "triangular",
    "fib",
    "doubleDiff",
  ],
  [
    "squaresPlus",
    "fib",
    "triangular",
    "altadd",
    "altSub",
    "quadratic",
    "doubleDiff",
    "primes",
  ],
  [
    "fib",
    "quadratic",
    "muladd",
    "cubes",
    "altMul",
    "altSub",
    "interleave",
    "primes",
    "doubleDiff",
  ],
  [
    "quadratic",
    "muladd",
    "cubes",
    "altMul",
    "interleave",
    "tribonacci",
    "squaresPlus",
    "primes",
  ],
];

export const generateSequence = (level: number): SequencePuzzle => {
  const kind = pick(SEQ_POOLS[Math.min(level, SEQ_POOLS.length - 1)]);
  const all = SEQ_KINDS[kind]();
  const terms = all.slice(0, -1);
  const answer = all[all.length - 1];
  const [a, b] = terms.slice(-2);
  const step = b - a;
  // tempting wrong answers first: "same step again", off by one step, off by one
  const tempting = [b + step, answer + step, answer + 1, answer - 1];
  const spread = Math.max(2, Math.round(Math.abs(answer - b) / 3));
  const options = new Set<number>([answer]);
  // never offer a number already in the sequence
  const add = (v: number) => {
    if (v > 0 && !terms.includes(v)) options.add(v);
  };
  for (const v of shuffle(tempting)) {
    if (options.size >= 3) break;
    add(v);
  }
  let guard = 0;
  while (options.size < 4 && guard++ < 50)
    add(answer + randInt(1, 3) * spread * (Math.random() < 0.5 ? -1 : 1));
  for (let extra = 1; options.size < 4; extra++) add(answer + extra);
  return { kind, terms, answer, options: shuffle([...options]) };
};

// ===========================================================================
// ODD ONE OUT
// ===========================================================================
export const ODD_SHAPES = [
  "circle",
  "square",
  "triangle",
  "star",
  "hexagon",
  "diamond",
  "pentagon",
  "cross",
];
export interface OddCell {
  shape: string;
  /** colour of the round: the same on every tile, never the difference */
  hue: number;
  rot: number;
  /** size, 1 = full */
  scale: number;
  /** "dots" tiles: positions (0-8) taken in a 3x3 layout */
  dots: number[];
}
export interface OddRound {
  cells: OddCell[];
  odd: number;
  kind: string;
}

/**
 * One tile differs from the rest by `kind`:
 *  - shape, size, rot (rotation)
 *  - dots: every tile has `dots` dots in a random layout, the odd one has one more or one less
 * `delta` is how big the size / rotation difference is (smaller = harder).
 */
export const generateOdd = (
  size: number,
  delta: number,
  kinds: string[],
  dots: [number, number],
): OddRound => {
  const kind = pick(kinds);
  const odd = rand(size * size);
  const hue = rand(360);
  const tile = (o: Partial<OddCell>): OddCell => ({
    shape: "circle",
    hue,
    rot: 0,
    scale: 1,
    dots: [],
    ...o,
  });
  const cells = (make: (isOdd: boolean) => OddCell) =>
    range(size * size).map((i) => make(i === odd));

  if (kind === "dots") {
    const n = randInt(dots[0], dots[1]);
    const other = n <= 1 || (n < 9 && Math.random() < 0.5) ? n + 1 : n - 1;
    return {
      cells: cells((isOdd) =>
        tile({
          shape: "dots",
          dots: shuffle(range(9)).slice(0, isOdd ? other : n),
        }),
      ),
      odd,
      kind,
    };
  }
  const shapes =
    kind === "rot" ? ODD_SHAPES.filter((s) => s !== "circle") : ODD_SHAPES;
  const base = tile({ shape: pick(shapes) });
  const sign = Math.random() < 0.5 ? 1 : -1;
  let oddCell: OddCell;
  if (kind === "shape")
    oddCell = {
      ...base,
      shape: pick(ODD_SHAPES.filter((s) => s !== base.shape)),
    };
  else if (kind === "size")
    oddCell = { ...base, scale: Math.max(0.6, 1 - delta / 150) };
  else oddCell = { ...base, rot: Math.max(10, delta) * sign };
  return { cells: cells((isOdd) => (isOdd ? oddCell : base)), odd, kind };
};

// ===========================================================================
// TRACE MAZE   (open bits: 1 = north, 2 = east, 4 = south, 8 = west)
// ===========================================================================
export interface Maze {
  size: number;
  open: number[];
}

export const generateMaze = (size: number): Maze => {
  const N = size * size;
  const open: number[] = Array(N).fill(0);
  const visited: boolean[] = Array(N).fill(false);
  const stack = [0];
  visited[0] = true;
  while (stack.length) {
    const c = stack[stack.length - 1];
    const x = c % size;
    const y = Math.floor(c / size);
    const opts: [number, number, number][] = [];
    if (y > 0 && !visited[c - size]) opts.push([c - size, 1, 4]);
    if (x < size - 1 && !visited[c + 1]) opts.push([c + 1, 2, 8]);
    if (y < size - 1 && !visited[c + size]) opts.push([c + size, 4, 1]);
    if (x > 0 && !visited[c - 1]) opts.push([c - 1, 8, 2]);
    if (!opts.length) {
      stack.pop();
      continue;
    }
    const [n, a, b] = pick(opts);
    open[c] |= a;
    open[n] |= b;
    visited[n] = true;
    stack.push(n);
  }
  return { size, open };
};

export const mazeCanMove = (m: Maze, from: number, to: number): boolean => {
  const d = to - from;
  const sameRow = Math.floor(from / m.size) === Math.floor(to / m.size);
  if (d === -m.size) return (m.open[from] & 1) !== 0;
  if (d === 1) return sameRow && (m.open[from] & 2) !== 0;
  if (d === m.size) return (m.open[from] & 4) !== 0;
  if (d === -1) return sameRow && (m.open[from] & 8) !== 0;
  return false;
};

// ===========================================================================
// MAGIC SQUARE
// ===========================================================================
const LOSHU = [
  [2, 7, 6],
  [9, 5, 1],
  [4, 3, 8],
];

const rotateGrid = (g: number[][]): number[][] =>
  g.map((_, r) => g.map((__, c) => g[g.length - 1 - c][r]));
const flipGrid = (g: number[][]): number[][] =>
  g.map((row) => [...row].reverse());

/** Sum of every line of a magic square made of 1 ... n². */
export const magicConstant = (n: number) => (n * (n * n + 1)) / 2;

/** Sums of every row, column and both diagonals (0 counts as empty). */
export const magicLines = (cells: number[], n: number) => {
  const line = (idx: number[]) => ({
    sum: idx.reduce((s, i) => s + cells[i], 0),
    full: idx.every((i) => cells[i] !== 0),
  });
  return {
    rows: range(n).map((r) => line(range(n).map((c) => r * n + c))),
    cols: range(n).map((c) => line(range(n).map((r) => r * n + c))),
    diag: line(range(n).map((i) => i * n + i)),
    anti: line(range(n).map((i) => i * n + (n - 1 - i))),
  };
};

export const isMagic = (cells: number[], n: number, target: number) => {
  if (cells.some((c) => c === 0)) return false;
  if (new Set(cells).size !== n * n) return false;
  const { rows, cols, diag, anti } = magicLines(cells, n);
  return [...rows, ...cols, diag, anti].every((l) => l.sum === target);
};

/** A random 4x4 magic square of 1 ... 16: one of the 880 families, turned / mirrored at random. */
export const randomMagic4 = (): number[] => {
  let g = pick(MAGIC_SQUARES_4)
    .split("")
    .map((d) => parseInt(d, 16) + 1);
  const rows = () => range(4).map((r) => g.slice(r * 4, r * 4 + 4));
  for (let r = rand(4); r > 0; r--) g = rotateGrid(rows()).flat();
  if (Math.random() < 0.5) g = flipGrid(rows()).flat();
  return g;
};

export interface MagicPuzzle {
  n: number;
  /** numbers the player places, sorted */
  numbers: number[];
  /** sum of every line */
  target: number;
  solution: number[];
  given: boolean[];
}

/**
 * 3x3: the Lo Shu (the only one, up to rotation / mirror) with the numbers
 * start, start + step, ... start + 8 step, so the target changes too.
 * 4x4: any of the 7040 squares of 1 ... 16.
 */
export const generateMagic = (
  n: number,
  givens: number,
  start = 1,
  step = 1,
): MagicPuzzle => {
  let base: number[];
  if (n === 3) {
    let g = LOSHU;
    for (let r = rand(4); r > 0; r--) g = rotateGrid(g);
    if (Math.random() < 0.5) g = flipGrid(g);
    base = g.flat();
  } else base = randomMagic4();
  const solution = base.map((v) => start + step * (v - 1));
  const reveal = new Set(shuffle(range(n * n)).slice(0, givens));
  return {
    n,
    numbers: [...solution].sort((a, b) => a - b),
    target: solution.slice(0, n).reduce((s, v) => s + v, 0),
    solution,
    given: solution.map((_, i) => reveal.has(i)),
  };
};
