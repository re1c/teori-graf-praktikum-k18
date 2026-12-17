import { useMemo, useRef, useState } from 'react';
import type { LmisSolution, LmisTreeNode } from '../../core/lmis';
import { downloadSvgElement } from '../../utils/exportUtils';

interface LmisTreeSvgProps {
  root: LmisTreeNode;
  selectedSolution: LmisSolution | null;
  onExportJson: () => void;
}

interface PositionedNode {
  id: string;
  value: number | null;
  index: number;
  depth: number;
  x: number;
  y: number;
}

interface PositionedEdge {
  id: string;
  fromId: string;
  toId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const NODE_RADIUS = 16;
const HORIZONTAL_GAP = 48;
const VERTICAL_GAP = 76;
const PADDING = 40;

function computeTidyTreeLayout(root: LmisTreeNode): {
  nodes: PositionedNode[];
  edges: PositionedEdge[];
  width: number;
  height: number;
} {
  const nodes: PositionedNode[] = [];
  const edges: PositionedEdge[] = [];
  let nextLeafSlot = 0;
  let maxDepth = 0;

  // Penempatan bottom-up: tiap daun mendapat slot horizontal unik,
  // simpul induk diletakkan di titik tengah anak pertama dan terakhir (bebas tumpang tindih).
  const assignCoordinates = (node: LmisTreeNode): { x: number; y: number } => {
    if (node.depth > maxDepth) {
      maxDepth = node.depth;
    }

    const y = PADDING + node.depth * VERTICAL_GAP;
    let x: number;

    if (node.children.length === 0) {
      x = PADDING + nextLeafSlot * HORIZONTAL_GAP;
      nextLeafSlot++;
    } else {
      const childCoords = node.children.map((child) => ({
        child,
        pos: assignCoordinates(child),
      }));
      const firstX = childCoords[0].pos.x;
      const lastX = childCoords[childCoords.length - 1].pos.x;
      x = (firstX + lastX) / 2;

      for (const { child, pos } of childCoords) {
        edges.push({
          id: `${node.id}->${child.id}`,
          fromId: node.id,
          toId: child.id,
          x1: x,
          y1: y,
          x2: pos.x,
          y2: pos.y,
        });
      }
    }

    nodes.push({
      id: node.id,
      value: node.value,
      index: node.index,
      depth: node.depth,
      x,
      y,
    });

    return { x, y };
  };

  assignCoordinates(root);

  const width = Math.max(480, PADDING * 2 + Math.max(0, nextLeafSlot - 1) * HORIZONTAL_GAP);
  const height = Math.max(260, PADDING * 2 + maxDepth * VERTICAL_GAP);

  return { nodes, edges, width, height };
}

export function LmisTreeSvg({ root, selectedSolution, onExportJson }: LmisTreeSvgProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragOriginRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const layout = useMemo(() => computeTidyTreeLayout(root), [root]);

  const highlightedNodeIds = useMemo(() => {
    return new Set(selectedSolution?.nodeIds ?? []);
  }, [selectedSolution]);

  const highlightedEdgeIds = useMemo(() => {
    const set = new Set<string>();
    const ids = selectedSolution?.nodeIds ?? [];
    for (let i = 0; i < ids.length - 1; i++) {
      set.add(`${ids[i]}->${ids[i + 1]}`);
    }
    return set;
  }, [selectedSolution]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    setDragging(true);
    dragOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    const dx = e.clientX - dragOriginRef.current.x;
    const dy = e.clientY - dragOriginRef.current.y;
    setPan({
      x: dragOriginRef.current.panX + dx,
      y: dragOriginRef.current.panY + dy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    setDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const handleZoomIn = () => setZoom((z) => Math.min(3, Number((z * 1.25).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.25, Number((z / 1.25).toFixed(2))));
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    const clone = svgRef.current.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('viewBox', `0 0 ${layout.width} ${layout.height}`);
    clone.setAttribute('width', String(layout.width));
    clone.setAttribute('height', String(layout.height));
    const innerGroup = clone.querySelector('g[data-viewport-transform="true"]');
    if (innerGroup) {
      innerGroup.removeAttribute('transform');
    }
    downloadSvgElement(clone, 'lmis-tree.svg');
  };

  return (
    <div className="rounded-lg border border-[#e2e8f0] bg-[#ffffff]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e8f0] px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-[#0f172a]">
            Diagram Explicit Tree LMIS
          </h3>
          <p className="text-xs text-[#64748b]">
            Seret kanvas untuk menggeser (pan). Klik solusi optimal di panel samping untuk menyorot lintasan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleZoomOut}
            className="cursor-pointer rounded border border-[#e2e8f0] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc]"
          >
            Zoom Out
          </button>
          <span className="min-w-[46px] text-center font-mono text-xs text-[#475569]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            className="cursor-pointer rounded border border-[#e2e8f0] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc]"
          >
            Zoom In
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="cursor-pointer rounded border border-[#e2e8f0] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc]"
          >
            Reset
          </button>
          <span className="mx-1 h-4 w-px bg-[#e2e8f0]" />
          <button
            type="button"
            onClick={handleExportSvg}
            className="cursor-pointer rounded border border-[#1e3a5f] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#1e3a5f] hover:bg-[#f8fafc]"
          >
            Ekspor SVG
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="cursor-pointer rounded border border-[#e2e8f0] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc]"
          >
            Ekspor JSON
          </button>
        </div>
      </div>

      <div className="relative h-[460px] w-full overflow-hidden bg-[#f8fafc]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          className={`h-full w-full select-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          <rect width={layout.width} height={layout.height} fill="#f8fafc" />
          <g
            data-viewport-transform="true"
            transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}
          >
            {/* Sisi pohon (non-sorotan digambar lebih dulu agar jalur sorotan selalu di atas) */}
            {layout.edges.map((edge) => {
              const isHighlighted = highlightedEdgeIds.has(edge.id);
              if (isHighlighted) return null;
              return (
                <line
                  key={edge.id}
                  x1={edge.x1}
                  y1={edge.y1}
                  x2={edge.x2}
                  y2={edge.y2}
                  stroke="#cbd5e1"
                  strokeWidth={1.25}
                />
              );
            })}

            {layout.edges.map((edge) => {
              const isHighlighted = highlightedEdgeIds.has(edge.id);
              if (!isHighlighted) return null;
              return (
                <line
                  key={edge.id}
                  x1={edge.x1}
                  y1={edge.y1}
                  x2={edge.x2}
                  y2={edge.y2}
                  stroke="#0284c7"
                  strokeWidth={2.75}
                />
              );
            })}

            {/* Simpul pohon */}
            {layout.nodes.map((node) => {
              const isRoot = node.value === null;
              const isHighlighted = highlightedNodeIds.has(node.id);
              const label = isRoot ? '' : String(node.value);

              return (
                <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                  <circle
                    r={NODE_RADIUS}
                    fill={
                      isHighlighted
                        ? isRoot
                          ? '#e0f2fe'
                          : '#0284c7'
                        : isRoot
                          ? '#ffffff'
                          : '#ffffff'
                    }
                    stroke={isHighlighted ? '#0284c7' : isRoot ? '#1e3a5f' : '#475569'}
                    strokeWidth={isHighlighted ? 2.25 : 1.5}
                    strokeDasharray={isRoot ? '3 2' : undefined}
                  />
                  {!isRoot && (
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={label.length > 3 ? 10 : 12}
                      fontWeight={isHighlighted ? 600 : 500}
                      fill={isHighlighted ? '#ffffff' : '#0f172a'}
                    >
                      {label}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}
