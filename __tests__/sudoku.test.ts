import { generate, maskPuzzle, solve, validate } from '@/lib/sudoku';

describe('sudoku utils', () => {
  test('generate returns deterministic puzzle for seed', () => {
    const a = generate('medium', 42);
    const b = generate('medium', 42);
    expect(a.puzzle).toEqual(b.puzzle);
    expect(a.solution).toEqual(b.solution);
  });

  test('solve resolves generated puzzle', () => {
    const { puzzle, solution } = generate('easy', 123);
    const solved = solve(puzzle);
    expect(solved).not.toBeNull();
    expect(solved).toEqual(solution);
  });

  test('validate catches row conflict', () => {
    const grid = Array.from({ length: 9 }, () => Array(9).fill(0));
    grid[0][0] = 5;
    expect(validate(grid, 0, 1, 5)).toBe(false);
  });

  test('maskPuzzle keeps clue count', () => {
    const { solution } = generate('hard', 99);
    const masked = maskPuzzle(solution, 26, 99);
    const clues = masked.flat().filter((x) => x !== 0).length;
    expect(clues).toBe(26);
  });
});

