export type TourMode = 'open' | 'closed';

export interface BoardSize {
  rows: number;
  cols: number;
}

export interface Position {
  row: number;
  col: number;
}

export interface FeasibilityResult {
  feasible: boolean;
  reason: string | null;
}

export interface TourVerificationResult {
  valid: boolean;
  errors: string[];
}

export interface KnightsTourResult {
  found: boolean;
  mode: TourMode;
  boardSize: BoardSize;
  start: Position;
  tour: Position[];
  nodesVisited: number;
  backtracks: number;
  executionTimeMs: number;
  reason: string | null;
}

export interface All64BenchmarkSummary {
  openPassed: number;
  closedPassed: number;
  totalSquares: number;
  openTimeMs: number;
  closedTimeMs: number;
  totalTimeMs: number;
  failedCases: string[];
}

export const KNIGHT_OFFSETS: readonly (readonly [number, number])[] = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
];
