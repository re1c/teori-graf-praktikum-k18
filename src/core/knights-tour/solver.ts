import {
  type All64BenchmarkSummary,
  type BoardSize,
  KNIGHT_OFFSETS,
  type KnightsTourResult,
  type Position,
  type TourMode,
} from './types';
import { positionToAlgebraic } from './notation';
import { checkFeasibility, verifyTour } from './validator';

export const DEFAULT_MAX_SEARCH_NODES = 250_000;

interface SearchOutcome {
  found: boolean;
  path: Int32Array;
  nodesVisited: number;
  backtracks: number;
}

/**
 * Menjalankan pencarian Warnsdorff + dead-end pruning + bounded backtracking.
 * - Tie-breaker 'center-far': pilih petak dengan jarak kuadrat terjauh dari pusat papan.
 * - Tie-breaker 'second-order': aturan Pohl (minimum jumlah derajat tetangga) lalu jarak pusat.
 */
function runWarnsdorffSearch(
  rows: number,
  cols: number,
  startCell: number,
  mode: TourMode,
  maxNodes: number,
  tieBreaker: 'center-far' | 'second-order',
): SearchOutcome {
  const total = rows * cols;
  const adj: number[][] = Array.from({ length: total }, () => []);
  const distSq = new Float64Array(total);
  const centerR = (rows - 1) / 2;
  const centerC = (cols - 1) / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      distSq[idx] = (r - centerR) * (r - centerR) + (c - centerC) * (c - centerC);
      for (const [dr, dc] of KNIGHT_OFFSETS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          adj[idx].push(nr * cols + nc);
        }
      }
    }
  }

  const visited = new Uint8Array(total);
  const degree = new Int8Array(total);
  for (let i = 0; i < total; i++) {
    degree[i] = adj[i].length;
  }

  const isStartNeighbor = new Uint8Array(total);
  let unvisitedStartNeighbors = 0;
  for (const nb of adj[startCell]) {
    isStartNeighbor[nb] = 1;
    unvisitedStartNeighbors++;
  }

  const path = new Int32Array(total);
  let nodesVisited = 0;
  let backtracks = 0;
  let budgetExhausted = false;

  const markVisited = (cell: number): void => {
    visited[cell] = 1;
    if (isStartNeighbor[cell] === 1) {
      unvisitedStartNeighbors--;
    }
    const neighbors = adj[cell];
    for (let i = 0; i < neighbors.length; i++) {
      degree[neighbors[i]]--;
    }
  };

  const unmarkVisited = (cell: number): void => {
    visited[cell] = 0;
    if (isStartNeighbor[cell] === 1) {
      unvisitedStartNeighbors++;
    }
    const neighbors = adj[cell];
    for (let i = 0; i < neighbors.length; i++) {
      degree[neighbors[i]]++;
    }
  };

  const secondOrderScore = (cell: number): number => {
    let sum = 0;
    const neighbors = adj[cell];
    for (let i = 0; i < neighbors.length; i++) {
      const nb = neighbors[i];
      if (visited[nb] === 0) {
        sum += degree[nb];
      }
    }
    return sum;
  };

  const dfs = (curr: number, step: number): boolean => {
    nodesVisited++;
    if (nodesVisited > maxNodes) {
      budgetExhausted = true;
      return false;
    }

    path[step] = curr;

    if (step === total - 1) {
      return mode === 'open' || isStartNeighbor[curr] === 1;
    }

    // Closed Tour invariant: petak awal wajib masih memiliki minimal 1 tetangga belum dikunjungi
    if (mode === 'closed' && unvisitedStartNeighbors === 0) {
      return false;
    }

    const neighbors = adj[curr];
    const candidates: number[] = [];

    for (let i = 0; i < neighbors.length; i++) {
      const next = neighbors[i];
      if (visited[next] === 1) {
        continue;
      }

      // Dead-end pruning: jika ada tetangga dengan derajat 0 sebelum langkah terakhir,
      // cabang ini pasti gagal karena petak tersebut menjadi terisolasi.
      if (degree[next] === 0 && step < total - 2) {
        return false;
      }

      // Untuk Closed Tour, jangan habiskan tetangga terakhir dari petak awal sebelum langkah terakhir.
      if (
        mode === 'closed' &&
        step < total - 2 &&
        isStartNeighbor[next] === 1 &&
        unvisitedStartNeighbors === 1
      ) {
        continue;
      }

      candidates.push(next);
    }

    if (candidates.length === 0) {
      return false;
    }

    // Urutkan kandidat berdasarkan Warnsdorff's Rule + tie-breaking deterministik
    candidates.sort((a, b) => {
      const degDiff = degree[a] - degree[b];
      if (degDiff !== 0) {
        return degDiff;
      }
      if (tieBreaker === 'second-order') {
        const secDiff = secondOrderScore(a) - secondOrderScore(b);
        if (secDiff !== 0) {
          return secDiff;
        }
      }
      const distDiff = distSq[b] - distSq[a];
      if (distDiff !== 0) {
        return distDiff;
      }
      return a - b;
    });

    for (let i = 0; i < candidates.length; i++) {
      const next = candidates[i];
      markVisited(next);
      if (dfs(next, step + 1)) {
        return true;
      }
      unmarkVisited(next);
      backtracks++;
      if (budgetExhausted) {
        return false;
      }
    }

    return false;
  };

  markVisited(startCell);
  const found = dfs(startCell, 0);

  return {
    found,
    path,
    nodesVisited,
    backtracks,
  };
}

export function solveKnightsTour(
  boardSize: BoardSize,
  start: Position,
  mode: TourMode = 'open',
  maxNodes: number = DEFAULT_MAX_SEARCH_NODES,
): KnightsTourResult {
  const t0 = performance.now();
  const feasibility = checkFeasibility(boardSize, start, mode);

  if (!feasibility.feasible) {
    return {
      found: false,
      mode,
      boardSize,
      start,
      tour: [],
      nodesVisited: 0,
      backtracks: 0,
      executionTimeMs: performance.now() - t0,
      reason: feasibility.reason,
    };
  }

  const { rows, cols } = boardSize;
  const startCell = start.row * cols + start.col;

  let outcome = runWarnsdorffSearch(rows, cols, startCell, mode, maxNodes, 'center-far');
  let totalNodes = outcome.nodesVisited;
  let totalBacktracks = outcome.backtracks;

  // Fallback tie-breaker kedua jika batas node tercapai pada papan besar/persegi panjang
  if (!outcome.found) {
    const fallback = runWarnsdorffSearch(rows, cols, startCell, mode, maxNodes, 'second-order');
    totalNodes += fallback.nodesVisited;
    totalBacktracks += fallback.backtracks;
    if (fallback.found) {
      outcome = fallback;
    }
  }

  if (!outcome.found) {
    return {
      found: false,
      mode,
      boardSize,
      start,
      tour: [],
      nodesVisited: totalNodes,
      backtracks: totalBacktracks,
      executionTimeMs: performance.now() - t0,
      reason: `Solusi tidak ditemukan dalam batas ${maxNodes.toLocaleString('id-ID')} simpul pencarian.`,
    };
  }

  const tour: Position[] = new Array(outcome.path.length);
  for (let i = 0; i < outcome.path.length; i++) {
    const cell = outcome.path[i];
    tour[i] = {
      row: Math.floor(cell / cols),
      col: cell % cols,
    };
  }

  return {
    found: true,
    mode,
    boardSize,
    start,
    tour,
    nodesVisited: totalNodes,
    backtracks: totalBacktracks,
    executionTimeMs: performance.now() - t0,
    reason: null,
  };
}

export function runAll64Benchmark8x8(): All64BenchmarkSummary {
  const boardSize: BoardSize = { rows: 8, cols: 8 };
  const failedCases: string[] = [];

  let openPassed = 0;
  const tOpenStart = performance.now();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const start = { row: r, col: c };
      const res = solveKnightsTour(boardSize, start, 'open');
      const check = res.found ? verifyTour(boardSize, res.tour, 'open') : { valid: false, errors: [] };
      if (res.found && check.valid) {
        openPassed++;
      } else {
        failedCases.push(`Open ${positionToAlgebraic(start, 8)} (${r},${c})`);
      }
    }
  }
  const openTimeMs = performance.now() - tOpenStart;

  let closedPassed = 0;
  const tClosedStart = performance.now();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const start = { row: r, col: c };
      const res = solveKnightsTour(boardSize, start, 'closed');
      const check = res.found ? verifyTour(boardSize, res.tour, 'closed') : { valid: false, errors: [] };
      if (res.found && check.valid) {
        closedPassed++;
      } else {
        failedCases.push(`Closed ${positionToAlgebraic(start, 8)} (${r},${c})`);
      }
    }
  }
  const closedTimeMs = performance.now() - tClosedStart;

  return {
    openPassed,
    closedPassed,
    totalSquares: 64,
    openTimeMs,
    closedTimeMs,
    totalTimeMs: openTimeMs + closedTimeMs,
    failedCases,
  };
}
