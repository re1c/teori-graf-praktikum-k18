import type {
  BoardSize,
  FeasibilityResult,
  Position,
  TourMode,
  TourVerificationResult,
} from './types';

export function isKnightMove(a: Position, b: Position): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr * dc === 2;
}

/**
 * Validasi kelayakan matematis sebelum menjalankan solver:
 * 1) Closed Tour (Teorema Schwenk, 1991) untuk papan m x n dengan m <= n:
 *    Siklus Hamiltonian tidak ada jika dan hanya jika:
 *    - m dan n keduanya ganjil, atau
 *    - m in {1, 2, 4}, atau
 *    - m = 3 dan n in {4, 6, 8}.
 * 2) Open Tour pada papan berjumlah petak ganjil (m dan n ganjil):
 *    Graf kuda bersifat bipartit; karena jumlah simpul ganjil, lintasan Hamiltonian
 *    harus diawali dan diakhiri pada warna mayoritas: (row + col) % 2 === 0.
 */
export function checkFeasibility(
  boardSize: BoardSize,
  start: Position,
  mode: TourMode,
): FeasibilityResult {
  const { rows, cols } = boardSize;

  if (rows < 1 || cols < 1) {
    return {
      feasible: false,
      reason: 'Ukuran papan harus minimal 1 x 1.',
    };
  }

  if (start.row < 0 || start.row >= rows || start.col < 0 || start.col >= cols) {
    return {
      feasible: false,
      reason: `Posisi awal (${start.row}, ${start.col}) berada di luar batas papan ${rows}x${cols}.`,
    };
  }

  if (rows === 1 && cols === 1) {
    return mode === 'open'
      ? { feasible: true, reason: null }
      : {
          feasible: false,
          reason: 'Closed Tour tidak mungkin pada papan 1x1 karena tidak ada langkah kuda kembali ke petak awal.',
        };
  }

  const m = Math.min(rows, cols);
  const n = Math.max(rows, cols);

  if (mode === 'closed') {
    if (m % 2 === 1 && n % 2 === 1) {
      return {
        feasible: false,
        reason: `Teorema Schwenk: Closed Tour tidak ada pada papan ${rows}x${cols} karena kedua dimensi ganjil (jumlah petak ganjil tidak dapat membentuk siklus pada graf bipartit).`,
      };
    }

    if (m === 1 || m === 2 || m === 4) {
      return {
        feasible: false,
        reason: `Teorema Schwenk: Closed Tour tidak ada pada papan ${rows}x${cols} karena dimensi minimum m = ${m} termasuk himpunan {1, 2, 4}.`,
      };
    }

    if (m === 3 && (n === 4 || n === 6 || n === 8)) {
      return {
        feasible: false,
        reason: `Teorema Schwenk: Closed Tour tidak ada pada papan ${rows}x${cols} (pengecualian khusus m = 3 dengan n dalam {4, 6, 8}).`,
      };
    }

    return { feasible: true, reason: null };
  }

  // Open Tour: cek paritas bipartit pada papan berjumlah petak ganjil
  if (rows % 2 === 1 && cols % 2 === 1 && (start.row + start.col) % 2 !== 0) {
    return {
      feasible: false,
      reason: `Paritas bipartit: pada papan ${rows}x${cols} (jumlah petak ganjil), Open Tour tidak dapat dimulai dari petak warna minoritas (${start.row}, ${start.col}) dengan (baris + kolom) ganjil.`,
    };
  }

  return { feasible: true, reason: null };
}

export function verifyTour(
  boardSize: BoardSize,
  tour: readonly Position[],
  mode: TourMode,
): TourVerificationResult {
  const errors: string[] = [];
  const { rows, cols } = boardSize;
  const totalSquares = rows * cols;

  if (tour.length !== totalSquares) {
    errors.push(`Panjang perjalanan tidak sesuai: ${tour.length} (seharusnya ${totalSquares}).`);
  }

  const seen = new Uint8Array(totalSquares);

  for (let i = 0; i < tour.length; i++) {
    const pos = tour[i];
    if (pos.row < 0 || pos.row >= rows || pos.col < 0 || pos.col >= cols) {
      errors.push(`Langkah #${i + 1} berada di luar papan: (${pos.row}, ${pos.col}).`);
      continue;
    }

    const idx = pos.row * cols + pos.col;
    if (seen[idx] === 1) {
      errors.push(`Petak (${pos.row}, ${pos.col}) dikunjungi lebih dari sekali (langkah #${i + 1}).`);
    } else {
      seen[idx] = 1;
    }

    if (i > 0 && !isKnightMove(tour[i - 1], pos)) {
      errors.push(
        `Langkah #${i} -> #${i + 1} bukan langkah kuda yang valid: (${tour[i - 1].row},${tour[i - 1].col}) ke (${pos.row},${pos.col}).`,
      );
    }
  }

  if (mode === 'closed' && tour.length === totalSquares && totalSquares > 1) {
    const first = tour[0];
    const last = tour[tour.length - 1];
    if (!isKnightMove(last, first)) {
      errors.push(
        `Closed Tour tidak valid: petak akhir (${last.row},${last.col}) tidak berada pada posisi attacking square dari petak awal (${first.row},${first.col}).`,
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
