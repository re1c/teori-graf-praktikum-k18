import {
  type LmisSolution,
  type LmisValidationResult,
  type MonotonicMode,
  satisfiesRelation,
} from './types';

export function validateLmisSolutions(
  sequence: readonly number[],
  solutions: readonly LmisSolution[],
  expectedLength: number,
  mode: MonotonicMode = 'strict',
): LmisValidationResult {
  const errors: string[] = [];

  if (sequence.length === 0) {
    if (expectedLength !== 0 || solutions.length !== 0) {
      errors.push('Deret kosong harus menghasilkan panjang 0 dan tanpa solusi.');
    }
    return { valid: errors.length === 0, errors };
  }

  for (let s = 0; s < solutions.length; s++) {
    const sol = solutions[s];
    if (sol.indices.length !== expectedLength || sol.values.length !== expectedLength) {
      errors.push(`Solusi #${s + 1} memiliki panjang tidak sesuai (${sol.values.length} != ${expectedLength}).`);
      continue;
    }

    for (let k = 0; k < sol.indices.length; k++) {
      const idx = sol.indices[k];
      if (idx < 0 || idx >= sequence.length) {
        errors.push(`Solusi #${s + 1} memiliki indeks di luar batas: ${idx}.`);
        break;
      }
      if (sequence[idx] !== sol.values[k]) {
        errors.push(`Solusi #${s + 1} nilai pada posisi ${k} tidak cocok dengan elemen deret.`);
        break;
      }
      if (k > 0) {
        if (idx <= sol.indices[k - 1]) {
          errors.push(`Solusi #${s + 1} tidak mempertahankan urutan indeks asli.`);
          break;
        }
        if (!satisfiesRelation(sol.values[k - 1], sol.values[k], mode)) {
          errors.push(`Solusi #${s + 1} melanggar relasi monoton pada posisi ${k}.`);
          break;
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
