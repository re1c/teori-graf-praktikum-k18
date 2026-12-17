import { useEffect, useMemo, useRef, useState } from 'react';
import {
  type All64BenchmarkSummary,
  algebraicToPosition,
  formatTourAsAlgebraic,
  formatTourAsCoordinates,
  type Position,
  positionToAlgebraic,
  runAll64Benchmark8x8,
  solveKnightsTour,
  type TourMode,
  verifyTour,
} from '../../core/knights-tour';
import {
  copyTextToClipboard,
  downloadSvgAsPng,
  downloadSvgElement,
} from '../../utils/exportUtils';
import { type BoardVisualStyle, ChessboardSvg } from './ChessboardSvg';

const BOARD_SIZES = [5, 6, 7, 8, 9, 10, 11, 12];

export function KnightsTourModule() {
  const [rows, setRows] = useState(8);
  const [cols, setCols] = useState(8);
  const [mode, setMode] = useState<TourMode>('open');
  const [start, setStart] = useState<Position>({ row: 0, col: 0 });
  const [notationInput, setNotationInput] = useState('a8');
  const [notationError, setNotationError] = useState<string | null>(null);
  const [visualStyle, setVisualStyle] = useState<BoardVisualStyle>('slide');

  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(140);
  const [currentStep, setCurrentStep] = useState(63);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [benchmarkSummary, setBenchmarkSummary] = useState<All64BenchmarkSummary | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const boardSize = useMemo(() => ({ rows, cols }), [rows, cols]);

  const result = useMemo(
    () => solveKnightsTour(boardSize, start, mode),
    [boardSize, start, mode],
  );

  const verification = useMemo(() => {
    if (!result.found) return null;
    return verifyTour(boardSize, result.tour, mode);
  }, [boardSize, result, mode]);

  // Sinkronkan langkah tampil ke akhir perjalanan setiap kali hasil baru dihitung
  useEffect(() => {
    setIsPlaying(false);
    setCurrentStep(result.found ? result.tour.length - 1 : 0);
  }, [result]);

  // Timer animasi langkah
  useEffect(() => {
    if (!isPlaying || !result.found) return;
    if (currentStep >= result.tour.length - 1) {
      setIsPlaying(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setCurrentStep((prev) => Math.min(result.tour.length - 1, prev + 1));
    }, speedMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, currentStep, speedMs, result]);

  const updateStart = (pos: Position, nextRows = rows, nextCols = cols) => {
    const clamped: Position = {
      row: Math.max(0, Math.min(nextRows - 1, pos.row)),
      col: Math.max(0, Math.min(nextCols - 1, pos.col)),
    };
    setStart(clamped);
    setNotationInput(positionToAlgebraic(clamped, nextRows));
    setNotationError(null);
  };

  const handleRowsChange = (nextRows: number) => {
    setRows(nextRows);
    updateStart(start, nextRows, cols);
  };

  const handleColsChange = (nextCols: number) => {
    setCols(nextCols);
    updateStart(start, rows, nextCols);
  };

  const handleNotationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = algebraicToPosition(notationInput, rows, cols);
    if (!parsed) {
      const maxFile = String.fromCharCode('a'.charCodeAt(0) + cols - 1);
      setNotationError(`Notasi tidak valid untuk papan ${rows}x${cols} (rentang a1–${maxFile}${rows}).`);
      return;
    }
    updateStart(parsed);
  };

  const handlePlayToggle = () => {
    if (!result.found) return;
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (currentStep >= result.tour.length - 1) {
        setCurrentStep(0);
      }
      setIsPlaying(true);
    }
  };

  const handleRunAll64 = () => {
    const summary = runAll64Benchmark8x8();
    setBenchmarkSummary(summary);
  };

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    downloadSvgElement(
      svgRef.current,
      `knights-tour-${rows}x${cols}-${mode}-${positionToAlgebraic(start, rows)}.svg`,
    );
  };

  const handleExportPng = () => {
    if (!svgRef.current) return;
    downloadSvgAsPng(
      svgRef.current,
      `knights-tour-${rows}x${cols}-${mode}-${positionToAlgebraic(start, rows)}.png`,
      2,
    );
  };

  const handleCopySequence = async (format: 'algebraic' | 'coords') => {
    if (!result.found) return;
    const text =
      format === 'algebraic'
        ? formatTourAsAlgebraic(result.tour, rows)
        : formatTourAsCoordinates(result.tour);
    const ok = await copyTextToClipboard(text);
    setCopyFeedback(
      ok
        ? format === 'algebraic'
          ? 'Urutan notasi catur disalin.'
          : 'Urutan koordinat disalin.'
        : 'Gagal menyalin ke clipboard.',
    );
    window.setTimeout(() => setCopyFeedback(null), 2200);
  };

  const totalSquares = rows * cols;
  const currentSquare = result.found ? result.tour[currentStep] : start;

  return (
    <div className="space-y-5">
      {/* Panel Konfigurasi */}
      <section className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] p-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Jenis Tour */}
          <div className="space-y-1.5 lg:col-span-4">
            <span className="block text-xs font-medium text-[#475569]">Jenis Perjalanan</span>
            <div className="inline-flex w-full rounded-md border border-[#e2e8f0] bg-[#f8fafc] p-0.5">
              <button
                type="button"
                onClick={() => setMode('open')}
                className={`flex-1 cursor-pointer rounded px-2.5 py-1.5 text-xs font-medium ${
                  mode === 'open'
                    ? 'bg-[#1e3a5f] text-white'
                    : 'text-[#334155] hover:bg-[#e2e8f0]/60'
                }`}
              >
                Open Tour (Path)
              </button>
              <button
                type="button"
                onClick={() => setMode('closed')}
                className={`flex-1 cursor-pointer rounded px-2.5 py-1.5 text-xs font-medium ${
                  mode === 'closed'
                    ? 'bg-[#1e3a5f] text-white'
                    : 'text-[#334155] hover:bg-[#e2e8f0]/60'
                }`}
              >
                Closed Tour (Cycle)
              </button>
            </div>
          </div>

          {/* Ukuran Papan */}
          <div className="space-y-1.5 lg:col-span-3">
            <span className="block text-xs font-medium text-[#475569]">Ukuran Papan (m x n)</span>
            <div className="flex items-center gap-2">
              <select
                aria-label="Jumlah baris"
                value={rows}
                onChange={(e) => handleRowsChange(Number(e.target.value))}
                className="rounded-md border border-[#cbd5e1] bg-[#ffffff] px-2.5 py-1.5 font-mono text-xs text-[#0f172a]"
              >
                {BOARD_SIZES.map((s) => (
                  <option key={`r-${s}`} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <span className="text-xs text-[#64748b]">x</span>
              <select
                aria-label="Jumlah kolom"
                value={cols}
                onChange={(e) => handleColsChange(Number(e.target.value))}
                className="rounded-md border border-[#cbd5e1] bg-[#ffffff] px-2.5 py-1.5 font-mono text-xs text-[#0f172a]"
              >
                {BOARD_SIZES.map((s) => (
                  <option key={`c-${s}`} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setRows(8);
                  setCols(8);
                  updateStart({ row: 0, col: 0 }, 8, 8);
                }}
                className="cursor-pointer rounded border border-[#cbd5e1] bg-[#ffffff] px-2 py-1.5 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc]"
              >
                8x8
              </button>
            </div>
          </div>

          {/* Posisi Awal (Notasi Catur & Koordinat) */}
          <div className="space-y-1.5 lg:col-span-5">
            <span className="block text-xs font-medium text-[#475569]">
              Posisi Awal (klik petak di papan, notasi catur, atau koordinat)
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <form onSubmit={handleNotationSubmit} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={notationInput}
                  onChange={(e) => {
                    setNotationInput(e.target.value);
                    setNotationError(null);
                  }}
                  aria-label="Notasi catur posisi awal"
                  className="w-16 rounded border border-[#cbd5e1] px-2 py-1.5 font-mono text-xs text-[#0f172a] focus:border-[#0284c7] focus:outline-none"
                />
                <button
                  type="submit"
                  className="cursor-pointer rounded border border-[#cbd5e1] bg-[#ffffff] px-2.5 py-1.5 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc]"
                >
                  Terapkan
                </button>
              </form>

              <span className="h-4 w-px bg-[#e2e8f0]" />

              <label className="flex items-center gap-1 text-xs text-[#475569]">
                Baris
                <input
                  type="number"
                  min={0}
                  max={rows - 1}
                  value={start.row}
                  onChange={(e) => updateStart({ row: Number(e.target.value), col: start.col })}
                  className="w-14 rounded border border-[#cbd5e1] px-2 py-1 font-mono text-xs text-[#0f172a]"
                />
              </label>
              <label className="flex items-center gap-1 text-xs text-[#475569]">
                Kolom
                <input
                  type="number"
                  min={0}
                  max={cols - 1}
                  value={start.col}
                  onChange={(e) => updateStart({ row: start.row, col: Number(e.target.value) })}
                  className="w-14 rounded border border-[#cbd5e1] px-2 py-1 font-mono text-xs text-[#0f172a]"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Baris Kedua: Gaya Visual + Uji Semua 64 Petak */}
        <div className="mt-4 flex flex-col gap-3 border-t border-[#e2e8f0] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#475569]">Gaya Visual SVG:</span>
            <div className="inline-flex rounded-md border border-[#e2e8f0] bg-[#f8fafc] p-0.5">
              <button
                type="button"
                onClick={() => setVisualStyle('slide')}
                className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium ${
                  visualStyle === 'slide'
                    ? 'bg-[#1e3a5f] text-white'
                    : 'text-[#334155] hover:bg-[#e2e8f0]/60'
                }`}
              >
                Gaya Slide (Rute Poliline)
              </button>
              <button
                type="button"
                onClick={() => setVisualStyle('interactive')}
                className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium ${
                  visualStyle === 'interactive'
                    ? 'bg-[#1e3a5f] text-white'
                    : 'text-[#334155] hover:bg-[#e2e8f0]/60'
                }`}
              >
                Papan Catur Interaktif
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRunAll64}
            className="cursor-pointer rounded-md bg-[#1e3a5f] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a]"
          >
            Uji Semua 64 Petak (8x8)
          </button>
        </div>

        {notationError && (
          <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {notationError}
          </div>
        )}

        {!result.found && result.reason && (
          <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <span className="font-semibold">Tidak Ada Solusi: </span>
            {result.reason}
          </div>
        )}

        {benchmarkSummary && (
          <div className="mt-3 rounded-md border border-[#bae6fd] bg-[#f0f9ff] px-3.5 py-2.5 text-xs text-[#0f172a]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#1e3a5f]">
                Hasil Pengujian Menyeluruh Papan 8x8 (Warnsdorff + Verifikasi Otomatis)
              </span>
              <span className="font-mono text-[#0284c7]">
                Total waktu: {benchmarkSummary.totalTimeMs.toFixed(2)} ms
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-4 font-mono text-xs text-[#334155]">
              <span>
                Open Tour: {benchmarkSummary.openPassed}/{benchmarkSummary.totalSquares} valid (
                {benchmarkSummary.openTimeMs.toFixed(2)} ms)
              </span>
              <span>
                Closed Tour: {benchmarkSummary.closedPassed}/{benchmarkSummary.totalSquares} valid (
                {benchmarkSummary.closedTimeMs.toFixed(2)} ms)
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Panel Metrik Ringkas */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] p-4">
          <div className="text-xs font-medium text-[#64748b]">Status &amp; Verifikasi</div>
          <div className="mt-1 text-lg font-semibold text-[#0f172a]">
            {result.found
              ? verification?.valid
                ? 'Valid (Terverifikasi)'
                : 'Gagal Verifikasi'
              : 'Tidak Layak / Gagal'}
          </div>
          <div className="mt-1 text-xs text-[#475569]">
            {mode === 'open' ? 'Hamiltonian Path' : 'Hamiltonian Cycle'} | Awal:{' '}
            <span className="font-mono">{positionToAlgebraic(start, rows)}</span>
          </div>
        </div>

        <div className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] p-4">
          <div className="text-xs font-medium text-[#64748b]">Progres Langkah</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-[#0f172a]">
            {result.found ? `${currentStep + 1} / ${totalSquares}` : `0 / ${totalSquares}`}
          </div>
          <div className="mt-1 text-xs text-[#475569]">
            Posisi aktif:{' '}
            <span className="font-mono">
              {positionToAlgebraic(currentSquare, rows)} ({currentSquare.row},{currentSquare.col})
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] p-4">
          <div className="text-xs font-medium text-[#64748b]">Simpul &amp; Backtrack</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[#0f172a]">
            {result.nodesVisited.toLocaleString('id-ID')} /{' '}
            {result.backtracks.toLocaleString('id-ID')}
          </div>
          <div className="mt-1 text-xs text-[#475569]">
            Heuristik Warnsdorff + dead-end pruning
          </div>
        </div>

        <div className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] p-4">
          <div className="text-xs font-medium text-[#64748b]">Waktu Eksekusi</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-[#0f172a]">
            {result.executionTimeMs.toFixed(2)} ms
          </div>
          <div className="mt-1 text-xs text-[#475569]">
            Papan {rows}x{cols} ({totalSquares} petak)
          </div>
        </div>
      </section>

      {/* Area Utama: Papan SVG + Kontrol Animasi & Ekspor */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] p-4 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#0f172a]">
                Visualisasi Papan {rows}x{cols} —{' '}
                {visualStyle === 'slide' ? 'Gaya Slide' : 'Papan Catur Interaktif'}
              </h3>
              <p className="text-xs text-[#64748b]">
                Klik sembarang petak untuk mengubah posisi awal kuda.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleExportSvg}
                className="cursor-pointer rounded border border-[#1e3a5f] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#1e3a5f] hover:bg-[#f8fafc]"
              >
                Ekspor SVG
              </button>
              <button
                type="button"
                onClick={handleExportPng}
                className="cursor-pointer rounded border border-[#cbd5e1] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc]"
              >
                Ekspor PNG
              </button>
            </div>
          </div>

          <ChessboardSvg
            ref={svgRef}
            boardSize={boardSize}
            start={start}
            tour={result.tour}
            currentStep={currentStep}
            mode={mode}
            visualStyle={visualStyle}
            onSelectSquare={(pos) => updateStart(pos)}
          />
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Kontrol Animasi */}
          <div className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] p-4">
            <h3 className="text-sm font-semibold text-[#0f172a]">Kontrol Animasi Langkah</h3>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!result.found}
                onClick={handlePlayToggle}
                className="cursor-pointer rounded-md bg-[#1e3a5f] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                disabled={!result.found || currentStep <= 0}
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStep((s) => Math.max(0, s - 1));
                }}
                className="cursor-pointer rounded border border-[#cbd5e1] bg-[#ffffff] px-2.5 py-1.5 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Step Back
              </button>
              <button
                type="button"
                disabled={!result.found || currentStep >= result.tour.length - 1}
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStep((s) => Math.min(result.tour.length - 1, s + 1));
                }}
                className="cursor-pointer rounded border border-[#cbd5e1] bg-[#ffffff] px-2.5 py-1.5 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Step Forward
              </button>
              <button
                type="button"
                disabled={!result.found}
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStep(0);
                }}
                className="cursor-pointer rounded border border-[#cbd5e1] bg-[#ffffff] px-2.5 py-1.5 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Reset
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-[#475569]">
                  <span>Progres Langkah</span>
                  <span className="font-mono">
                    {result.found ? `${currentStep + 1} / ${result.tour.length}` : '0 / 0'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, result.tour.length - 1)}
                  value={currentStep}
                  disabled={!result.found}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setCurrentStep(Number(e.target.value));
                  }}
                  className="w-full accent-[#0284c7]"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-[#475569]">
                  <span>Kecepatan Animasi (jeda per langkah)</span>
                  <span className="font-mono">{speedMs} ms</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={600}
                  step={10}
                  value={speedMs}
                  onChange={(e) => setSpeedMs(Number(e.target.value))}
                  className="w-full accent-[#1e3a5f]"
                />
              </div>
            </div>
          </div>

          {/* Urutan Langkah & Salin */}
          <div className="flex flex-1 flex-col rounded-lg border border-[#e2e8f0] bg-[#ffffff] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#0f172a]">Urutan Langkah</h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!result.found}
                  onClick={() => handleCopySequence('algebraic')}
                  className="cursor-pointer rounded border border-[#cbd5e1] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Salin Notasi
                </button>
                <button
                  type="button"
                  disabled={!result.found}
                  onClick={() => handleCopySequence('coords')}
                  className="cursor-pointer rounded border border-[#cbd5e1] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Salin Koordinat
                </button>
              </div>
            </div>

            {copyFeedback && (
              <div className="mt-2 text-xs font-medium text-[#0284c7]">{copyFeedback}</div>
            )}

            <div className="mt-3 max-h-[260px] flex-1 overflow-y-auto rounded border border-[#e2e8f0] bg-[#f8fafc] p-3 font-mono text-xs leading-relaxed text-[#334155]">
              {result.found ? (
                <div className="flex flex-wrap gap-1.5">
                  {result.tour.map((pos, idx) => {
                    const isCurrent = idx === currentStep;
                    const isVisited = idx <= currentStep;
                    return (
                      <button
                        key={`step-${idx}`}
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setCurrentStep(idx);
                        }}
                        className={`cursor-pointer rounded px-1.5 py-0.5 text-[11px] ${
                          isCurrent
                            ? 'bg-[#0284c7] font-semibold text-white'
                            : isVisited
                              ? 'bg-[#ffffff] text-[#0f172a] ring-1 ring-[#cbd5e1]'
                              : 'text-[#94a3b8]'
                        }`}
                      >
                        {idx + 1}.{positionToAlgebraic(pos, rows)}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[#64748b]">Belum ada urutan langkah yang valid.</p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
