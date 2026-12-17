export type MonotonicMode = 'strict' | 'non-decreasing';

export interface LmisTreeNode {
  id: string;
  index: number;
  value: number | null;
  depth: number;
  children: LmisTreeNode[];
}

export interface LmisSolution {
  values: number[];
  indices: number[];
  nodeIds: string[];
}

export interface LmisTreeResult {
  root: LmisTreeNode;
  nodeCount: number;
  edgeCount: number;
  height: number;
  maxLength: number;
  solutions: LmisSolution[];
  truncated: boolean;
  maxNodes: number;
  executionTimeMs: number;
}

export interface LmisDpResult {
  maxLength: number;
  totalSolutionsCount: number;
  solutions: LmisSolution[];
  truncatedSolutions: boolean;
  maxSolutions: number;
  executionTimeMs: number;
}

export interface LmisValidationResult {
  valid: boolean;
  errors: string[];
}

export function satisfiesRelation(a: number, b: number, mode: MonotonicMode): boolean {
  return mode === 'strict' ? b > a : b >= a;
}

export function buildNodeIdsFromIndices(indices: number[]): string[] {
  const ids = ['root'];
  let current = 'n';
  for (const idx of indices) {
    current = `${current}-${idx}`;
    ids.push(current);
  }
  return ids;
}
