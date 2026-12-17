import {
  buildNodeIdsFromIndices,
  type LmisSolution,
  type LmisTreeNode,
  type LmisTreeResult,
  type MonotonicMode,
  satisfiesRelation,
} from './types';

export const DEFAULT_MAX_TREE_NODES = 2000;

/**
 * Konstruksi explicit tree sesuai Slide 3 TG 02:
 * - Root kosong pada kedalaman 0.
 * - Setiap elemen deret menjadi anak dari root.
 * - Anak dari simpul indeks i adalah seluruh indeks j > i yang memenuhi relasi monoton.
 *
 * Konstruksi dilakukan secara BFS dengan batas pengaman maxNodes agar browser
 * tetap responsif pada deret panjang. Invariant pohon: e = v - 1.
 */
export function buildLmisTree(
  sequence: readonly number[],
  mode: MonotonicMode = 'strict',
  maxNodes: number = DEFAULT_MAX_TREE_NODES,
): LmisTreeResult {
  const start = performance.now();

  const root: LmisTreeNode = {
    id: 'root',
    index: -1,
    value: null,
    depth: 0,
    children: [],
  };

  if (sequence.length === 0) {
    return {
      root,
      nodeCount: 1,
      edgeCount: 0,
      height: 0,
      maxLength: 0,
      solutions: [],
      truncated: false,
      maxNodes,
      executionTimeMs: performance.now() - start,
    };
  }

  let nodeCount = 1;
  let height = 0;
  let truncated = false;

  // Antrean BFS menyimpan simpul dan prefiks ID jalur untuk pencocokan lintasan O(1)
  const queue: Array<{ node: LmisTreeNode; idPrefix: string }> = [{ node: root, idPrefix: 'n' }];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head++];
    const parent = current.node;
    const startIdx = parent.index + 1;

    for (let j = startIdx; j < sequence.length; j++) {
      if (parent.value !== null && !satisfiesRelation(parent.value, sequence[j], mode)) {
        continue;
      }

      if (nodeCount >= maxNodes) {
        truncated = true;
        break;
      }

      const nextPrefix = `${current.idPrefix}-${j}`;
      const child: LmisTreeNode = {
        id: nextPrefix,
        index: j,
        value: sequence[j],
        depth: parent.depth + 1,
        children: [],
      };

      parent.children.push(child);
      nodeCount++;
      if (child.depth > height) {
        height = child.depth;
      }
      queue.push({ node: child, idPrefix: nextPrefix });
    }

    if (truncated) {
      break;
    }
  }

  const solutions: LmisSolution[] = [];
  if (!truncated && height > 0) {
    const pathIndices: number[] = [];
    const pathValues: number[] = [];

    const collectMaxPaths = (node: LmisTreeNode): void => {
      if (node.depth === height) {
        solutions.push({
          indices: [...pathIndices],
          values: [...pathValues],
          nodeIds: buildNodeIdsFromIndices(pathIndices),
        });
        return;
      }
      for (const child of node.children) {
        pathIndices.push(child.index);
        pathValues.push(child.value as number);
        collectMaxPaths(child);
        pathIndices.pop();
        pathValues.pop();
      }
    };

    collectMaxPaths(root);
  }

  return {
    root,
    nodeCount,
    edgeCount: Math.max(0, nodeCount - 1),
    height,
    maxLength: height,
    solutions,
    truncated,
    maxNodes,
    executionTimeMs: performance.now() - start,
  };
}
