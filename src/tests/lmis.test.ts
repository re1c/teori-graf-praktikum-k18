import { describe, expect, it } from 'vitest';
import {
  buildLmisTree,
  parseSequenceInput,
  SLIDE_3_PRESET,
  solveLmisDp,
  validateLmisSolutions,
} from '../core/lmis';

describe('Praktikum 1 — LMIS', () => {
  it('menghasilkan nilai eksak untuk preset Slide 3 TG 02', () => {
    const tree = buildLmisTree(SLIDE_3_PRESET, 'strict');
    const dp = solveLmisDp(SLIDE_3_PRESET, 'strict');

    expect(tree.truncated).toBe(false);
    expect(tree.nodeCount).toBe(49);
    expect(tree.edgeCount).toBe(48);
    expect(tree.edgeCount).toBe(tree.nodeCount - 1);
    expect(tree.height).toBe(4);
    expect(tree.maxLength).toBe(4);
    expect(dp.maxLength).toBe(4);
    expect(dp.totalSolutionsCount).toBe(4);
    expect(tree.solutions).toHaveLength(4);
    expect(dp.solutions).toHaveLength(4);

    const expectedSolutions = [
      [4, 7, 8, 11],
      [1, 7, 8, 11],
      [1, 2, 8, 11],
      [0, 2, 8, 11],
    ];

    expect(tree.solutions.map((s) => s.values)).toEqual(expectedSolutions);
    expect(dp.solutions.map((s) => s.values)).toEqual(expectedSolutions);

    const checkTree = validateLmisSolutions(SLIDE_3_PRESET, tree.solutions, 4, 'strict');
    const checkDp = validateLmisSolutions(SLIDE_3_PRESET, dp.solutions, 4, 'strict');
    expect(checkTree.valid).toBe(true);
    expect(checkDp.valid).toBe(true);
  });

  it('konsisten antara Explicit Tree dan DP pada berbagai edge case', () => {
    const cases: Array<{ name: string; seq: number[]; expectedLenStrict: number }> = [
      { name: 'array kosong', seq: [], expectedLenStrict: 0 },
      { name: '1 elemen', seq: [42], expectedLenStrict: 1 },
      { name: 'terurut naik', seq: [1, 2, 3, 4, 5], expectedLenStrict: 5 },
      { name: 'terurut turun', seq: [9, 7, 5, 3, 1], expectedLenStrict: 1 },
      { name: 'angka negatif dan desimal', seq: [-5, -2.5, -10, 0, -1, 3.5], expectedLenStrict: 4 },
    ];

    for (const tc of cases) {
      const tree = buildLmisTree(tc.seq, 'strict');
      const dp = solveLmisDp(tc.seq, 'strict');

      expect(tree.truncated, tc.name).toBe(false);
      expect(tree.edgeCount, tc.name).toBe(tree.nodeCount - 1);
      expect(tree.maxLength, tc.name).toBe(tc.expectedLenStrict);
      expect(dp.maxLength, tc.name).toBe(tc.expectedLenStrict);
      expect(tree.solutions.map((s) => s.values), tc.name).toEqual(
        dp.solutions.map((s) => s.values),
      );
      expect(validateLmisSolutions(tc.seq, dp.solutions, dp.maxLength, 'strict').valid).toBe(true);
    }
  });

  it('membedakan mode Strictly Increasing (<) dan Non-Decreasing (<=) pada angka duplikat', () => {
    const seq = [3, 1, 2, 2, 4, 2];

    const treeStrict = buildLmisTree(seq, 'strict');
    const dpStrict = solveLmisDp(seq, 'strict');
    expect(treeStrict.maxLength).toBe(3);
    expect(dpStrict.maxLength).toBe(3);
    expect(treeStrict.solutions.map((s) => s.values)).toEqual(
      dpStrict.solutions.map((s) => s.values),
    );
    expect(validateLmisSolutions(seq, dpStrict.solutions, 3, 'strict').valid).toBe(true);

    const treeNonDec = buildLmisTree(seq, 'non-decreasing');
    const dpNonDec = solveLmisDp(seq, 'non-decreasing');
    expect(treeNonDec.maxLength).toBe(4);
    expect(dpNonDec.maxLength).toBe(4);
    expect(treeNonDec.solutions.map((s) => s.values)).toEqual(
      dpNonDec.solutions.map((s) => s.values),
    );
    expect(dpNonDec.solutions.map((s) => s.values)).toEqual([
      [1, 2, 2, 4],
      [1, 2, 2, 2],
    ]);
    expect(validateLmisSolutions(seq, dpNonDec.solutions, 4, 'non-decreasing').valid).toBe(true);
  });

  it('menerapkan batas pengaman maxNodes saat tree terlalu besar dan parser mendukung berbagai pemisah', () => {
    const longAsc = Array.from({ length: 15 }, (_, i) => i + 1);
    const tree = buildLmisTree(longAsc, 'strict', 100);
    expect(tree.truncated).toBe(true);
    expect(tree.nodeCount).toBe(100);
    expect(tree.edgeCount).toBe(99);

    const dp = solveLmisDp(longAsc, 'strict');
    expect(dp.maxLength).toBe(15);

    const parsed = parseSequenceInput('4, -1.5; 2\n 8\t0');
    expect(parsed.error).toBeNull();
    expect(parsed.values).toEqual([4, -1.5, 2, 8, 0]);
  });
});
