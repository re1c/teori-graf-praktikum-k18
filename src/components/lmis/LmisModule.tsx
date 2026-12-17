import { useMemo, useRef, useState } from 'react';
import {
  buildLmisTree,
  DEFAULT_MAX_DP_SOLUTIONS,
  DEFAULT_MAX_TREE_NODES,
  generateRandomSequence,
  type MonotonicMode,
  parseSequenceInput,
  SLIDE_3_PRESET_TEXT,
  solveLmisDp,
  validateLmisSolutions,
} from '../../core/lmis';
import { downloadJson } from '../../utils/exportUtils';
import { LmisTreeSvg } from './LmisTreeSvg';

export function LmisModule() {
  const [rawInput, setRawInput] = useState(SLIDE_3_PRESET_TEXT);
  const [mode, setMode] = useState<MonotonicMode>('strict');
  const [selectedSolutionIdx, setSelectedSolutionIdx] = useState<number | null>(0);

  const [randLen, setRandLen] = useState(10);
  const [randMin, setRandMin] = useState(0);
  const [randMax, setRandMax] = useState(20);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const parsed = useMemo(() => parseSequenceInput(rawInput), [rawInput]);

  const { treeResult, dpResult, validation } = useMemo(() => {
    if (parsed.error) {
      const emptyTree = buildLmisTree([], mode, DEFAULT_MAX_TREE_NODES);
      const emptyDp = solveLmisDp([], mode, DEFAULT_MAX_DP_SOLUTIONS);
      return {
        treeResult: emptyTree,
        dpResult: emptyDp,
        validation: { valid: true, errors: [] },
      };
    }

    const tree = buildLmisTree(parsed.values, mode, DEFAULT_MAX_TREE_NODES);
    const dp = solveLmisDp(parsed.values, mode, DEFAULT_MAX_DP_SOLUTIONS);
    const check = validateLmisSolutions(parsed.values, dp.solutions, dp.maxLength, mode);
    return { treeResult: tree, dpResult: dp, validation: check };
  }, [parsed, mode]);

  const activeSolutions = dpResult.solutions;
  const effectiveSelectedIdx =
    selectedSolutionIdx !== null && selectedSolutionIdx < activeSolutions.length
      ? selectedSolutionIdx
      : activeSolutions.length > 0
        ? 0
        : null;
  const selectedSolution =
    effectiveSelectedIdx !== null ? activeSolutions[effectiveSelectedIdx] : null;

  const handleLoadSlide3 = () => {
    setFileError(null);
    setRawInput(SLIDE_3_PRESET_TEXT);
    setMode('strict');
    setSelectedSolutionIdx(0);
  };

  const handleGenerateRandom = () => {
    setFileError(null);
    const seq = generateRandomSequence(randLen, randMin, randMax);
    setRawInput(seq.join(', '));
    setSelectedSolutionIdx(0);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileError(null);

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const check = parseSequenceInput(content);
      if (check.error) {
        setFileError(`Gagal membaca berkas "${file.name}": ${check.error}`);
      } else {
        setRawInput(content.trim());
        setSelectedSolutionIdx(0);
      }
    };
    reader.onerror = () => {
      setFileError(`Gagal membuka berkas "${file.name}".`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportJson = () => {
    downloadJson(
      {
        input: parsed.values,
        mode,
        maxLength: dpResult.maxLength,
        totalSolutionsCount: dpResult.totalSolutionsCount,
        solutions: dpResult.solutions.map((s) => ({
          values: s.values,
          indices: s.indices,
        })),
        treeMetrics: {
          vertices: treeResult.nodeCount,
          edges: treeResult.edgeCount,
          height: treeResult.height,
          truncated: treeResult.truncated,
          maxNodes: treeResult.maxNodes,
        },
        timingMs: {
          tree: Number(treeResult.executionTimeMs.toFixed(4)),
          dp: Number(dpResult.executionTimeMs.toFixed(4)),
        },
      },
      'lmis-result.json',
    );
  };

  return (
    <div className="space-y-5">
      {/* Panel Input & Konfigurasi */}
      <section className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-1.5">
            <label htmlFor="lmis-input" className="block text-sm font-medium text-[#0f172a]">
              Deret Bilangan (dipisahkan koma atau spasi; mendukung negatif dan desimal)
            </label>
            <input
              id="lmis-input"
              type="text"
              value={rawInput}
              onChange={(e) => {
                setFileError(null);
                setRawInput(e.target.value);
                setSelectedSolutionIdx(0);
              }}
              placeholder="Contoh: 4, 1, 13, 7, 0, 2, 8, 11, 3"
              className="w-full rounded-md border border-[#cbd5e1] bg-[#ffffff] px-3 py-2 font-mono text-sm text-[#0f172a] focus:border-[#0284c7] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSlide3}
              className="cursor-pointer rounded-md bg-[#1e3a5f] px-3 py-2 text-xs font-medium text-white hover:bg-[#162d4a]"
            >
              Preset Slide 3
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer rounded-md border border-[#cbd5e1] bg-[#ffffff] px-3 py-2 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc]"
            >
              Unggah .txt / .csv
            </button>
          </div>
        </div>

        {/* Baris kedua: Mode monoton + Generator acak */}
        <div className="mt-4 flex flex-col gap-3 border-t border-[#e2e8f0] pt-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#475569]">Mode Monoton:</span>
            <div className="inline-flex rounded-md border border-[#e2e8f0] bg-[#f8fafc] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setMode('strict');
                  setSelectedSolutionIdx(0);
                }}
                className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium ${
                  mode === 'strict'
                    ? 'bg-[#1e3a5f] text-white'
                    : 'text-[#334155] hover:bg-[#e2e8f0]/60'
                }`}
              >
                Strictly Increasing (&lt;)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('non-decreasing');
                  setSelectedSolutionIdx(0);
                }}
                className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium ${
                  mode === 'non-decreasing'
                    ? 'bg-[#1e3a5f] text-white'
                    : 'text-[#334155] hover:bg-[#e2e8f0]/60'
                }`}
              >
                Non-Decreasing (&lt;=)
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-[#475569]">Generator Acak:</span>
            <label className="flex items-center gap-1 text-[#475569]">
              N
              <input
                type="number"
                min={1}
                max={60}
                value={randLen}
                onChange={(e) => setRandLen(Number(e.target.value))}
                className="w-14 rounded border border-[#cbd5e1] px-2 py-1 font-mono text-xs text-[#0f172a]"
              />
            </label>
            <label className="flex items-center gap-1 text-[#475569]">
              Min
              <input
                type="number"
                value={randMin}
                onChange={(e) => setRandMin(Number(e.target.value))}
                className="w-16 rounded border border-[#cbd5e1] px-2 py-1 font-mono text-xs text-[#0f172a]"
              />
            </label>
            <label className="flex items-center gap-1 text-[#475569]">
              Max
              <input
                type="number"
                value={randMax}
                onChange={(e) => setRandMax(Number(e.target.value))}
                className="w-16 rounded border border-[#cbd5e1] px-2 py-1 font-mono text-xs text-[#0f172a]"
              />
            </label>
            <button
              type="button"
              onClick={handleGenerateRandom}
              className="cursor-pointer rounded border border-[#cbd5e1] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc]"
            >
              Acak Deret
            </button>
          </div>
        </div>

        {(parsed.error || fileError) && (
          <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {parsed.error ?? fileError}
          </div>
        )}

        {treeResult.truncated && (
          <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Konstruksi explicit tree dihentikan pada batas pengaman{' '}
            <span className="font-mono font-semibold">
              {treeResult.maxNodes.toLocaleString('id-ID')}
            </span>{' '}
            simpul agar peramban tetap responsif. Panjang dan daftar solusi optimal di bawah
            dihitung secara eksak menggunakan algoritma Dynamic Programming O(N^2).
          </div>
        )}
      </section>

      {/* Panel Metrik Ringkas */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] p-4">
          <div className="text-xs font-medium text-[#64748b]">Panjang LMIS</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-[#0f172a]">
            {dpResult.maxLength}
          </div>
          <div className="mt-1 text-xs text-[#475569]">
            Dari {parsed.values.length} elemen input ({validation.valid ? 'tervalidasi' : 'tidak valid'})
          </div>
        </div>

        <div className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] p-4">
          <div className="text-xs font-medium text-[#64748b]">Jumlah Solusi Optimal</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-[#0f172a]">
            {dpResult.totalSolutionsCount.toLocaleString('id-ID')}
          </div>
          <div className="mt-1 text-xs text-[#475569]">
            {dpResult.truncatedSolutions
              ? `Menampilkan ${dpResult.solutions.length} pertama`
              : 'Seluruh solusi ditampilkan'}
          </div>
        </div>

        <div className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] p-4">
          <div className="text-xs font-medium text-[#64748b]">Properti Explicit Tree</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[#0f172a]">
            v = {treeResult.nodeCount}, e = {treeResult.edgeCount}
          </div>
          <div className="mt-1 text-xs text-[#475569]">
            Invariant e = v - 1 | Tinggi tree = {treeResult.height}
          </div>
        </div>

        <div className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] p-4">
          <div className="text-xs font-medium text-[#64748b]">Waktu Eksekusi (Tree vs DP)</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[#0f172a]">
            {treeResult.executionTimeMs.toFixed(2)} ms / {dpResult.executionTimeMs.toFixed(2)} ms
          </div>
          <div className="mt-1 text-xs text-[#475569]">
            Explicit Tree vs Dynamic Programming O(N^2)
          </div>
        </div>
      </section>

      {/* Area Utama: Daftar Solusi Optimal + Visualisasi SVG Tree */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] lg:col-span-4">
          <div className="border-b border-[#e2e8f0] px-4 py-3">
            <h3 className="text-sm font-semibold text-[#0f172a]">
              Daftar Solusi Optimal ({activeSolutions.length})
            </h3>
            <p className="text-xs text-[#64748b]">
              Pilih salah satu solusi untuk menyorot lintasan root-ke-daun pada diagram.
            </p>
          </div>

          <div className="max-h-[460px] divide-y divide-[#e2e8f0] overflow-y-auto">
            {activeSolutions.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#64748b]">
                Tidak ada solusi (deret kosong atau input tidak valid).
              </div>
            ) : (
              activeSolutions.map((sol, idx) => {
                const isSelected = idx === effectiveSelectedIdx;
                return (
                  <button
                    key={`${sol.indices.join('-')}`}
                    type="button"
                    onClick={() => setSelectedSolutionIdx(idx)}
                    className={`flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-[#e0f2fe]/60 text-[#0f172a]'
                        : 'bg-[#ffffff] text-[#334155] hover:bg-[#f8fafc]'
                    }`}
                  >
                    <div>
                      <div className="font-mono text-sm font-medium text-[#0f172a]">
                        [{sol.values.join(', ')}]
                      </div>
                      <div className="font-mono text-[11px] text-[#64748b]">
                        indeks: ({sol.indices.join(', ')})
                      </div>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[11px] font-medium ${
                        isSelected
                          ? 'bg-[#0284c7] text-white'
                          : 'bg-[#f1f5f9] text-[#475569]'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-8">
          <LmisTreeSvg
            root={treeResult.root}
            selectedSolution={selectedSolution}
            onExportJson={handleExportJson}
          />
        </div>
      </section>
    </div>
  );
}
