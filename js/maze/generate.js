/**
 * Recursive-backtracking maze (odd sizes only).
 * Start near geometric center; exit on the outer ring.
 * options.complexity 0~1：越高越曲折、出口越远、越少捷径。
 */

const DIRS = [
  { x: 0, y: -2 },
  { x: 2, y: 0 },
  { x: 0, y: 2 },
  { x: -2, y: 0 }
];

function shuffle(items) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = arr[i];
    arr[i] = arr[j];
    arr[j] = t;
  }
  return arr;
}

function clamp01(n) {
  return Math.max(0, Math.min(1, Number(n) || 0));
}

function inBounds(x, y, width, height) {
  return x > 0 && y > 0 && x < width - 1 && y < height - 1;
}

function dist(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function pickExit(grid, width, height, start, complexity) {
  const candidates = [];

  for (let x = 1; x < width - 1; x += 2) {
    if (grid[1][x] === 0) candidates.push({ x, y: 1 });
    if (grid[height - 2][x] === 0) candidates.push({ x, y: height - 2 });
  }
  for (let y = 1; y < height - 1; y += 2) {
    if (grid[y][1] === 0) candidates.push({ x: 1, y });
    if (grid[y][width - 2] === 0) candidates.push({ x: width - 2, y });
  }

  candidates.sort((a, b) => dist(b, start) - dist(a, start));
  // 低难度可选较近出口；高难度只取最远一档
  const keepRatio = 0.45 - complexity * 0.35;
  const top = candidates.slice(0, Math.max(2, Math.ceil(candidates.length * keepRatio)));
  return top[Math.floor(Math.random() * top.length)] || { x: 1, y: 1 };
}

/** 低难度打通少量墙形成捷径；高难度保持完美迷宫 */
function braidMaze(grid, width, height, complexity) {
  const braidChance = Math.max(0, 0.22 * (1 - complexity));
  if (braidChance <= 0.01) return;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (grid[y][x] !== 1) continue;
      // 只打穿两侧皆为通路的墙
      const horiz = grid[y][x - 1] === 0 && grid[y][x + 1] === 0;
      const vert = grid[y - 1][x] === 0 && grid[y + 1][x] === 0;
      if ((horiz || vert) && Math.random() < braidChance) {
        grid[y][x] = 0;
      }
    }
  }
}

/**
 * @param {number} size
 * @param {{ complexity?: number }} [options]
 */
export function generateMaze(size = 21, options = {}) {
  // 未指定时用中等复杂度，保持普通模式手感；闯关会显式传入
  const complexity =
    options.complexity == null ? 0.5 : clamp01(options.complexity);
  const n = size % 2 === 0 ? size + 1 : size;
  const width = n;
  const height = n;

  const grid = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => 1)
  );

  let startX = Math.floor(width / 2);
  let startY = Math.floor(height / 2);
  if (startX % 2 === 0) startX -= 1;
  if (startY % 2 === 0) startY -= 1;

  const stack = [{ x: startX, y: startY }];
  grid[startY][startX] = 0;
  let lastDir = null;

  while (stack.length) {
    const current = stack[stack.length - 1];
    let neighbors = DIRS.map((d) => ({
      x: current.x + d.x,
      y: current.y + d.y,
      dir: d
    })).filter((p) => inBounds(p.x, p.y, width, height) && grid[p.y][p.x] === 1);

    if (!neighbors.length) {
      stack.pop();
      lastDir = null;
      continue;
    }

    neighbors = shuffle(neighbors);

    // 高难度更爱拐弯；低难度更爱直行走廊（更好认路）
    if (lastDir && neighbors.length > 1) {
      const preferTurn = Math.random() < 0.25 + complexity * 0.65;
      neighbors.sort((a, b) => {
        const aStraight = a.dir.x === lastDir.x && a.dir.y === lastDir.y;
        const bStraight = b.dir.x === lastDir.x && b.dir.y === lastDir.y;
        if (aStraight === bStraight) return 0;
        if (preferTurn) return aStraight ? 1 : -1;
        return aStraight ? -1 : 1;
      });
    }

    const next = neighbors[0];
    const wallX = current.x + (next.x - current.x) / 2;
    const wallY = current.y + (next.y - current.y) / 2;
    grid[wallY][wallX] = 0;
    grid[next.y][next.x] = 0;
    lastDir = next.dir;
    stack.push(next);
  }

  braidMaze(grid, width, height, complexity);

  const exit = pickExit(grid, width, height, { x: startX, y: startY }, complexity);

  if (exit.y === 1) grid[0][exit.x] = 0;
  else if (exit.y === height - 2) grid[height - 1][exit.x] = 0;
  else if (exit.x === 1) grid[exit.y][0] = 0;
  else if (exit.x === width - 2) grid[exit.y][width - 1] = 0;

  const borderExit = { x: exit.x, y: exit.y };
  if (exit.y === 1) borderExit.y = 0;
  else if (exit.y === height - 2) borderExit.y = height - 1;
  else if (exit.x === 1) borderExit.x = 0;
  else borderExit.x = width - 1;

  return {
    width,
    height,
    grid,
    start: { x: startX, y: startY },
    exit: borderExit,
    complexity
  };
}

export function canWalk(grid, x, y) {
  return (
    y >= 0
    && x >= 0
    && y < grid.length
    && x < (grid[0] ? grid[0].length : 0)
    && grid[y][x] === 0
  );
}
