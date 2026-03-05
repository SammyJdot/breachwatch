export type SudokuGrid = number[][];
export type Difficulty = 'easy' | 'medium' | 'hard';

const DIFFICULTY_CLUES: Record<Difficulty, number> = {
  easy: 40,
  medium: 32,
  hard: 26
};

function cloneGrid(grid: SudokuGrid): SudokuGrid {
  return grid.map((row) => [...row]);
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), t | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function validate(grid: SudokuGrid, row: number, col: number, val: number): boolean {
  if (val < 1 || val > 9) return false;

  for (let i = 0; i < 9; i += 1) {
    if (i !== col && grid[row][i] === val) return false;
    if (i !== row && grid[i][col] === val) return false;
  }

  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r += 1) {
    for (let c = boxCol; c < boxCol + 3; c += 1) {
      if ((r !== row || c !== col) && grid[r][c] === val) return false;
    }
  }

  return true;
}

function solveInPlace(grid: SudokuGrid): boolean {
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      if (grid[row][col] !== 0) continue;
      for (let val = 1; val <= 9; val += 1) {
        grid[row][col] = val;
        if (validate(grid, row, col, val) && solveInPlace(grid)) return true;
      }
      grid[row][col] = 0;
      return false;
    }
  }
  return true;
}

export function solve(grid: SudokuGrid): SudokuGrid | null {
  const copy = cloneGrid(grid);
  return solveInPlace(copy) ? copy : null;
}

function fillGrid(grid: SudokuGrid, rng: () => number): boolean {
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      if (grid[row][col] !== 0) continue;
      const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
      for (const val of nums) {
        grid[row][col] = val;
        if (validate(grid, row, col, val) && fillGrid(grid, rng)) return true;
      }
      grid[row][col] = 0;
      return false;
    }
  }
  return true;
}

export function generateSolvedBoard(seed = Date.now()): SudokuGrid {
  const rng = mulberry32(seed);
  const grid = Array.from({ length: 9 }, () => Array(9).fill(0));
  fillGrid(grid, rng);
  return grid;
}

export function maskPuzzle(solution: SudokuGrid, clues: number, seed = Date.now()): SudokuGrid {
  const rng = mulberry32(seed);
  const puzzle = cloneGrid(solution);
  const total = 81;
  const removeCount = Math.max(0, Math.min(81, total - clues));
  const cells = shuffle(Array.from({ length: total }, (_, i) => i), rng);

  for (let i = 0; i < removeCount; i += 1) {
    const idx = cells[i];
    const row = Math.floor(idx / 9);
    const col = idx % 9;
    puzzle[row][col] = 0;
  }

  return puzzle;
}

export function generate(difficulty: Difficulty, seed = Date.now()): { puzzle: SudokuGrid; solution: SudokuGrid } {
  const solution = generateSolvedBoard(seed);
  const clues = DIFFICULTY_CLUES[difficulty];
  const puzzle = maskPuzzle(solution, clues, seed + 1337);
  return { puzzle, solution };
}

export function findConflicts(grid: SudokuGrid): Set<string> {
  const conflicts = new Set<string>();

  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      const val = grid[row][col];
      if (val === 0) continue;
      grid[row][col] = 0;
      if (!validate(grid, row, col, val)) conflicts.add(`${row}-${col}`);
      grid[row][col] = val;
    }
  }

  return conflicts;
}

export function isComplete(grid: SudokuGrid): boolean {
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      const val = grid[row][col];
      if (val === 0) return false;
      if (!validate(grid, row, col, val)) return false;
    }
  }
  return true;
}


