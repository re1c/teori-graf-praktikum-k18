import {
  buildNodeIdsFromIndices,
  type LmisDpResult,
  type LmisSolution,
  type MonotonicMode,
  satisfiesRelation,
} from './types';

export const DEFAULT_MAX_DP_SOLUTIONS = 200;

/**
 * Dynamic Programming O(N^2) dengan rekonstruksi DAG.
 *
 * Invariant:
 * - dp[i] menyimpan panjang subsekuens monoton terpanjang yang dimulai dari indeks i.
 * - nextIndices[i] menyimpan semua indeks j > i yang memenuhi relasi monoton dan dp[j] = dp[i] - 1.
 * - ways[i] menghitung total lintasan optimal dari i agar jumlah solusi tetap akurat
 *   meskipun tampilan solusi dibatasi hingga maxSolutions.
 */
export function solveLmisDp(
  sequence: readonly number[],
  mode: MonotonicMode = 'strict',
  maxSolutions: number = DEFAULT_MAX_DP_SOLUTIONS,
): LmisDpResult {
  const start = performance.now();
  const n = sequence.length;

  if (n === 0) {
    return {
      maxLength: 0,
      totalSolutionsCount: 0,
      solutions: [],
      truncatedSolutions: false,
      maxSolutions,
      executionTimeMs: performance.now() - start,
    };
  }

  const dp = new Int32Array(n);
  const nextIndices: number[][] = Array.from({ length: n }, () => []);
  const ways = new Float64Array(n);

  let maxLength = 0;

  for (let i = n - 1; i >= 0; i--) {
    let bestLen = 1;
    const bestNext: number[] = [];

    for (let j = i + 1; j < n; j++) {
      if (!satisfiesRelation(sequence[i], sequence[j], mode)) {
        continue;
      }
      const candidateLen = dp[j] + 1;
      if (candidateLen > bestLen) {
        bestLen = candidateLen;
        bestNext.length = 0;
        bestNext.push(j);
      } else if (candidateLen === bestLen) {
        bestNext.push(j);
      }
    }

    dp[i] = bestLen;
    nextIndices[i] = bestNext;

    if (bestLen === 1) {
      ways[i] = 1;
    } else {
      let count = 0;
      for (const nxt of bestNext) {
        count = Math.min(Number.MAX_SAFE_INTEGER, count + ways[nxt]);
      }
      ways[i] = count;
    }

    if (bestLen > maxLength) {
      maxLength = bestLen;
    }
  }

  let totalSolutionsCount = 0;
  const startIndices: number[] = [];
  for (let i = 0; i < n; i++) {
    if (dp[i] === maxLength) {
      startIndices.push(i);
      totalSolutionsCount = Math.min(Number.MAX_SAFE_INTEGER, totalSolutionsCount + ways[i]);
    }
  }

  const solutions: LmisSolution[] = [];
  const pathIndices: number[] = [];
  const pathValues: number[] = [];

  const reconstruct = (idx: number): void => {
    if (solutions.length >= maxSolutions) {
      return;
    }

    pathIndices.push(idx);
    pathValues.push(sequence[idx]);

    if (dp[idx] === 1) {
      solutions.push({
        indices: [...pathIndices],
        values: [...pathValues],
        nodeIds: buildNodeIdsFromIndices(pathIndices),
      });
    } else {
      for (const nxt of nextIndices[idx]) {
        reconstruct(nxt);
        if (solutions.length >= maxSolutions) {
          break;
        }
      }
    }

    pathIndices.pop();
    pathValues.pop();
  };

  for (const s of startIndices) {
    reconstruct(s);
    if (solutions.length >= maxSolutions) {
      break;
    }
  }

  return {
    maxLength,
    totalSolutionsCount,
    solutions,
    truncatedSolutions: totalSolutionsCount > solutions.length,
    maxSolutions,
    executionTimeMs: performance.now() - start,
  };
}
