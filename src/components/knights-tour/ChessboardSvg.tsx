import { forwardRef, useMemo } from 'react';
import type { BoardSize, Position, TourMode } from '../../core/knights-tour';

export type BoardVisualStyle = 'slide' | 'interactive';

interface ChessboardSvgProps {
  boardSize: BoardSize;
  start: Position;
  tour: readonly Position[];
  currentStep: number;
  mode: TourMode;
  visualStyle: BoardVisualStyle;
  onSelectSquare: (pos: Position) => void;
}

const CELL_SIZE = 56;
const MARGIN_LEFT = 28;
const MARGIN_TOP = 16;
const MARGIN_RIGHT = 16;
const MARGIN_BOTTOM = 28;

export const ChessboardSvg = forwardRef<SVGSVGElement, ChessboardSvgProps>(
  function ChessboardSvg(
    { boardSize, start, tour, currentStep, mode, visualStyle, onSelectSquare },
    ref,
  ) {
    const { rows, cols } = boardSize;
    const boardWidth = cols * CELL_SIZE;
    const boardHeight = rows * CELL_SIZE;
    const totalWidth = MARGIN_LEFT + boardWidth + MARGIN_RIGHT;
    const totalHeight = MARGIN_TOP + boardHeight + MARGIN_BOTTOM;

    const visibleTour = useMemo(() => {
      if (tour.length === 0) return [];
      const endIdx = Math.min(tour.length - 1, Math.max(0, currentStep));
      return tour.slice(0, endIdx + 1);
    }, [tour, currentStep]);

    const stepMap = useMemo(() => {
      const map = new Map<string, number>();
      visibleTour.forEach((pos, idx) => {
        map.set(`${pos.row},${pos.col}`, idx + 1);
      });
      return map;
    }, [visibleTour]);

    const centerOf = (pos: Position) => ({
      x: MARGIN_LEFT + pos.col * CELL_SIZE + CELL_SIZE / 2,
      y: MARGIN_TOP + pos.row * CELL_SIZE + CELL_SIZE / 2,
    });

    const isComplete = tour.length > 0 && visibleTour.length === tour.length;
    const activePos = visibleTour.length > 0 ? visibleTour[visibleTour.length - 1] : start;

    // Polyline utama (kecuali segmen terakhir pada gaya slide yang memakai kepala panah)
    const bodyPoints = useMemo(() => {
      if (visibleTour.length < 2) return '';
      const sliceEnd = visualStyle === 'slide' ? visibleTour.length - 1 : visibleTour.length;
      if (sliceEnd < 2) return '';
      return visibleTour
        .slice(0, sliceEnd)
        .map((p) => {
          const pt = centerOf(p);
          return `${pt.x},${pt.y}`;
        })
        .join(' ');
    }, [visibleTour, visualStyle]);

    const lastSegment = useMemo(() => {
      if (visibleTour.length < 2) return null;
      const from = centerOf(visibleTour[visibleTour.length - 2]);
      const to = centerOf(visibleTour[visibleTour.length - 1]);
      return { from, to };
    }, [visibleTour]);

    const closingSegment = useMemo(() => {
      if (mode !== 'closed' || !isComplete || visibleTour.length < 2) return null;
      const from = centerOf(visibleTour[visibleTour.length - 1]);
      const to = centerOf(visibleTour[0]);
      return { from, to };
    }, [mode, isComplete, visibleTour]);

    return (
      <svg
        ref={ref}
        viewBox={`0 0 ${totalWidth} ${totalHeight}`}
        className="mx-auto block h-auto max-h-[560px] w-full max-w-[560px] select-none"
        role="img"
        aria-label={`Papan catur ${rows}x${cols} Knight's Tour`}
      >
        <defs>
          <marker
            id="kt-arrow-main"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#0f172a" />
          </marker>
          <marker
            id="kt-arrow-close"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#0284c7" />
          </marker>
        </defs>

        <rect width={totalWidth} height={totalHeight} fill="#ffffff" />

        {/* Label rank (baris catur di kiri) */}
        {Array.from({ length: rows }, (_, r) => (
          <text
            key={`rank-${r}`}
            x={MARGIN_LEFT - 10}
            y={MARGIN_TOP + r * CELL_SIZE + CELL_SIZE / 2}
            textAnchor="end"
            dominantBaseline="central"
            fontSize={11}
            fill="#64748b"
            className="font-mono"
          >
            {rows - r}
          </text>
        ))}

        {/* Label file (kolom catur di bawah) */}
        {Array.from({ length: cols }, (_, c) => (
          <text
            key={`file-${c}`}
            x={MARGIN_LEFT + c * CELL_SIZE + CELL_SIZE / 2}
            y={MARGIN_TOP + boardHeight + 17}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={11}
            fill="#64748b"
            className="font-mono"
          >
            {String.fromCharCode('a'.charCodeAt(0) + c)}
          </text>
        ))}

        {/* Petak papan */}
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => {
            const x = MARGIN_LEFT + c * CELL_SIZE;
            const y = MARGIN_TOP + r * CELL_SIZE;
            const isLight = (r + c) % 2 === 0;
            const isStart = r === start.row && c === start.col;
            const isActive = r === activePos.row && c === activePos.col && visibleTour.length > 0;
            const stepNum = stepMap.get(`${r},${c}`);

            let fill = '#ffffff';
            if (visualStyle === 'interactive') {
              if (isActive) {
                fill = '#0284c7';
              } else {
                fill = isLight ? '#f8fafc' : '#e2e8f0';
              }
            }

            return (
              <g
                key={`cell-${r}-${c}`}
                onClick={() => onSelectSquare({ row: r, col: c })}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={CELL_SIZE}
                  height={CELL_SIZE}
                  fill={fill}
                  stroke={visualStyle === 'slide' ? '#94a3b8' : '#cbd5e1'}
                  strokeWidth={1}
                />

                {visualStyle === 'interactive' && isStart && !isActive && (
                  <rect
                    x={x + 2}
                    y={y + 2}
                    width={CELL_SIZE - 4}
                    height={CELL_SIZE - 4}
                    fill="none"
                    stroke="#1e3a5f"
                    strokeWidth={2}
                  />
                )}

                {visualStyle === 'interactive' && stepNum !== undefined && (
                  <text
                    x={x + CELL_SIZE / 2}
                    y={y + CELL_SIZE / 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={rows > 9 || cols > 9 ? 11 : 13}
                    fontWeight={isActive || isStart ? 700 : 500}
                    fill={isActive ? '#ffffff' : isStart ? '#1e3a5f' : '#0f172a'}
                    className="font-mono pointer-events-none"
                  >
                    {stepNum}
                  </text>
                )}

                {visualStyle === 'interactive' && tour.length === 0 && isStart && (
                  <circle
                    cx={x + CELL_SIZE / 2}
                    cy={y + CELL_SIZE / 2}
                    r={7}
                    fill="#1e3a5f"
                    className="pointer-events-none"
                  />
                )}
              </g>
            );
          }),
        )}

        {/* Bingkai luar papan */}
        <rect
          x={MARGIN_LEFT}
          y={MARGIN_TOP}
          width={boardWidth}
          height={boardHeight}
          fill="none"
          stroke="#1e3a5f"
          strokeWidth={2}
          className="pointer-events-none"
        />

        {/* Lapisan jalur perjalanan */}
        <g className="pointer-events-none">
          {bodyPoints && (
            <polyline
              points={bodyPoints}
              fill="none"
              stroke={visualStyle === 'slide' ? '#0f172a' : '#1e3a5f'}
              strokeWidth={visualStyle === 'slide' ? 2.2 : 1.75}
              strokeOpacity={visualStyle === 'slide' ? 1 : 0.45}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Segmen terakhir dengan kepala panah pada Gaya Slide */}
          {visualStyle === 'slide' && lastSegment && (
            <line
              x1={lastSegment.from.x}
              y1={lastSegment.from.y}
              x2={lastSegment.to.x}
              y2={lastSegment.to.y}
              stroke="#0f172a"
              strokeWidth={2.2}
              markerEnd="url(#kt-arrow-main)"
            />
          )}

          {/* Garis penutup putus-putus untuk Closed Tour */}
          {closingSegment && (
            <line
              x1={closingSegment.from.x}
              y1={closingSegment.from.y}
              x2={closingSegment.to.x}
              y2={closingSegment.to.y}
              stroke="#0284c7"
              strokeWidth={2.2}
              strokeDasharray="6 4"
              markerEnd="url(#kt-arrow-close)"
            />
          )}

          {/* Titik hitam petak awal pada Gaya Slide */}
          {visualStyle === 'slide' && (
            <circle
              cx={centerOf(start).x}
              cy={centerOf(start).y}
              r={5.5}
              fill="#0f172a"
            />
          )}
        </g>
      </svg>
    );
  },
);
