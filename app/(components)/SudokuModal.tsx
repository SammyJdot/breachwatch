'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { findConflicts, generate, isComplete, type Difficulty, type SudokuGrid } from '@/lib/sudoku';
import styles from './SudokuModal.module.css';

interface SudokuModalProps {
  open: boolean;
  onClose: () => void;
}

function playGlitch() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 180;
    gain.gain.value = 0.03;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  } catch {
    // Audio is optional.
  }
}

function clone(grid: SudokuGrid): SudokuGrid {
  return grid.map((row) => [...row]);
}

export function SudokuModal({ open, onClose }: SudokuModalProps) {
  const [booting, setBooting] = useState(true);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [seed, setSeed] = useState<number>(20260305);
  const [puzzle, setPuzzle] = useState<SudokuGrid>(Array.from({ length: 9 }, () => Array(9).fill(0)));
  const [solution, setSolution] = useState<SudokuGrid>(Array.from({ length: 9 }, () => Array(9).fill(0)));
  const [board, setBoard] = useState<SudokuGrid>(Array.from({ length: 9 }, () => Array(9).fill(0)));
  const [hintsLeft, setHintsLeft] = useState(3);

  useEffect(() => {
    if (!open) return;

    const timer = setTimeout(() => setBooting(false), 1600);
    const created = generate(difficulty, seed);
    setPuzzle(created.puzzle);
    setSolution(created.solution);
    setBoard(clone(created.puzzle));
    setHintsLeft(3);

    return () => clearTimeout(timer);
  }, [open, difficulty, seed]);

  const conflicts = useMemo(() => findConflicts(clone(board)), [board]);
  const complete = useMemo(() => isComplete(clone(board)), [board]);

  if (!open) return null;

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Cyber Sudoku">
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2>ARCHIVE NODE :: CYBER SUDOKU</h2>
          <Button variant="ghost" onClick={onClose}>Exit</Button>
        </div>

        {booting ? (
          <div className={styles.boot}>ACCESSING ARCHIVE NODE...</div>
        ) : (
          <>
            <div className={styles.controls}>
              <label>
                Difficulty
                <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
                  <option value="easy">easy</option>
                  <option value="medium">medium</option>
                  <option value="hard">hard</option>
                </select>
              </label>
              <label>
                Seed
                <input
                  type="number"
                  value={seed}
                  onChange={(e) => setSeed(Number(e.target.value) || 1)}
                  aria-label="Sudoku seed"
                />
              </label>
              <Button
                onClick={() => {
                  const s = Date.now();
                  setSeed(s);
                }}
              >
                New Puzzle
              </Button>
              <Button
                onClick={() => {
                  if (hintsLeft <= 0) return;
                  const empty: Array<{ r: number; c: number }> = [];
                  for (let r = 0; r < 9; r += 1) {
                    for (let c = 0; c < 9; c += 1) {
                      if (board[r][c] === 0) empty.push({ r, c });
                    }
                  }
                  if (!empty.length) return;
                  const pick = empty[Math.floor(Math.random() * empty.length)];
                  setBoard((prev) => {
                    const next = clone(prev);
                    next[pick.r][pick.c] = solution[pick.r][pick.c];
                    return next;
                  });
                  setHintsLeft((prev) => prev - 1);
                }}
              >
                Hint ({hintsLeft})
              </Button>
            </div>

            <div className={styles.board}>
              {board.map((row, r) =>
                row.map((value, c) => {
                  const fixed = puzzle[r][c] !== 0;
                  const key = `${r}-${c}`;
                  return (
                    <input
                      key={key}
                      className={`${styles.cell} ${fixed ? styles.fixed : ''} ${conflicts.has(key) ? styles.conflict : ''}`}
                      value={value || ''}
                      maxLength={1}
                      inputMode="numeric"
                      disabled={fixed}
                      aria-label={`Sudoku cell row ${r + 1} column ${c + 1}`}
                      onChange={(event) => {
                        const digit = Number(event.target.value.replace(/[^1-9]/g, '')) || 0;
                        setBoard((prev) => {
                          const next = clone(prev);
                          next[r][c] = digit;
                          if (digit && digit !== solution[r][c]) {
                            playGlitch();
                          }
                          return next;
                        });
                      }}
                    />
                  );
                })
              )}
            </div>

            {complete ? (
              <div className={styles.complete}>
                SYSTEM BREACH SIMULATION COMPLETE — ARCHIVE NODE UNLOCKED
                <div className={styles.badgeRow}>
                  <code>BW-ARCHIVE-9X9-UNLOCK</code>
                  <Button onClick={() => navigator.clipboard.writeText('BW-ARCHIVE-9X9-UNLOCK')}>Copy Badge</Button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}


