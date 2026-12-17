import { describe, expect, it } from 'vitest';
import {
  checkFeasibility,
  solveKnightsTour,
  verifyTour,
} from '../core/knights-tour';

describe("Praktikum 2 — The Knight's Tour", () => {
  it('lulus 64/64 petak awal pada papan 8x8 untuk Open Tour', () => {
    const boardSize = { rows: 8, cols: 8 };
    let passed = 0;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const res = solveKnightsTour(boardSize, { row: r, col: c }, 'open');
        expect(res.found, `Open Tour gagal dari (${r}, ${c})`).toBe(true);
        const check = verifyTour(boardSize, res.tour, 'open');
        expect(check.valid, `Open Tour tidak valid dari (${r}, ${c}): ${check.errors.join('; ')}`).toBe(true);
        passed++;
      }
    }

    expect(passed).toBe(64);
  });

  it('lulus 64/64 petak awal pada papan 8x8 untuk Closed Tour', () => {
    const boardSize = { rows: 8, cols: 8 };
    let passed = 0;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const res = solveKnightsTour(boardSize, { row: r, col: c }, 'closed');
        expect(res.found, `Closed Tour gagal dari (${r}, ${c})`).toBe(true);
        const check = verifyTour(boardSize, res.tour, 'closed');
        expect(check.valid, `Closed Tour tidak valid dari (${r}, ${c}): ${check.errors.join('; ')}`).toBe(true);
        passed++;
      }
    }

    expect(passed).toBe(64);
  });

  it('memvalidasi Teorema Schwenk untuk Closed Tour (5x5 ditolak, 6x6 berhasil)', () => {
    const check5x5 = checkFeasibility({ rows: 5, cols: 5 }, { row: 0, col: 0 }, 'closed');
    expect(check5x5.feasible).toBe(false);
    expect(check5x5.reason).toContain('Teorema Schwenk');

    const res5x5 = solveKnightsTour({ rows: 5, cols: 5 }, { row: 0, col: 0 }, 'closed');
    expect(res5x5.found).toBe(false);

    expect(checkFeasibility({ rows: 4, cols: 8 }, { row: 0, col: 0 }, 'closed').feasible).toBe(false);
    expect(checkFeasibility({ rows: 3, cols: 6 }, { row: 0, col: 0 }, 'closed').feasible).toBe(false);

    const res6x6 = solveKnightsTour({ rows: 6, cols: 6 }, { row: 0, col: 0 }, 'closed');
    expect(res6x6.found).toBe(true);
    expect(verifyTour({ rows: 6, cols: 6 }, res6x6.tour, 'closed').valid).toBe(true);
  });

  it('memvalidasi paritas bipartit pada papan ganjil 5x5 untuk Open Tour', () => {
    const resMajority = solveKnightsTour({ rows: 5, cols: 5 }, { row: 0, col: 0 }, 'open');
    expect(resMajority.found).toBe(true);
    expect(verifyTour({ rows: 5, cols: 5 }, resMajority.tour, 'open').valid).toBe(true);

    const checkMinority = checkFeasibility({ rows: 5, cols: 5 }, { row: 0, col: 1 }, 'open');
    expect(checkMinority.feasible).toBe(false);
    expect(checkMinority.reason).toContain('Paritas bipartit');

    const resMinority = solveKnightsTour({ rows: 5, cols: 5 }, { row: 0, col: 1 }, 'open');
    expect(resMinority.found).toBe(false);
  });

  it('mendeteksi tour tidak valid melalui verifyTour', () => {
    const invalidOpen = verifyTour(
      { rows: 5, cols: 5 },
      [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
      ],
      'open',
    );
    expect(invalidOpen.valid).toBe(false);
    expect(invalidOpen.errors.length).toBeGreaterThan(0);
  });
});
