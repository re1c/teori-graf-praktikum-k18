export const SLIDE_3_PRESET: readonly number[] = [4, 1, 13, 7, 0, 2, 8, 11, 3];
export const SLIDE_3_PRESET_TEXT = '4, 1, 13, 7, 0, 2, 8, 11, 3';

export interface ParseSequenceResult {
  values: number[];
  error: string | null;
}

export function parseSequenceInput(raw: string): ParseSequenceResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { values: [], error: null };
  }

  const tokens = trimmed.split(/[\s,;]+/).filter((token) => token.length > 0);
  const values: number[] = [];

  for (const token of tokens) {
    const num = Number(token);
    if (!Number.isFinite(num)) {
      return {
        values: [],
        error: `Token tidak valid: "${token}". Masukkan bilangan bulat atau desimal yang dipisahkan koma atau spasi.`,
      };
    }
    values.push(num);
  }

  return { values, error: null };
}

export function generateRandomSequence(length: number, min: number, max: number): number[] {
  const safeLength = Math.max(1, Math.min(200, Math.floor(length)));
  const low = Math.min(min, max);
  const high = Math.max(min, max);
  const span = high - low + 1;

  const result: number[] = [];
  for (let i = 0; i < safeLength; i++) {
    result.push(low + Math.floor(Math.random() * span));
  }
  return result;
}
