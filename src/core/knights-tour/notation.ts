import type { Position } from './types';

/**
 * Konversi koordinat (row, col) 0-indexed ke notasi aljabar catur.
 * Baris 0 berada di atas (rank = rows), baris rows - 1 berada di bawah (rank = 1).
 * Kolom 0 = 'a', kolom 1 = 'b', dst.
 */
export function positionToAlgebraic(pos: Position, rows: number): string {
  const file = String.fromCharCode('a'.charCodeAt(0) + pos.col);
  const rank = rows - pos.row;
  return `${file}${rank}`;
}

export function algebraicToPosition(
  notation: string,
  rows: number,
  cols: number,
): Position | null {
  const clean = notation.trim().toLowerCase();
  const match = /^([a-z])(\d+)$/.exec(clean);
  if (!match) {
    return null;
  }

  const col = match[1].charCodeAt(0) - 'a'.charCodeAt(0);
  const rank = Number.parseInt(match[2], 10);
  const row = rows - rank;

  if (col < 0 || col >= cols || row < 0 || row >= rows) {
    return null;
  }

  return { row, col };
}

export function formatTourAsAlgebraic(tour: readonly Position[], rows: number): string {
  return tour.map((pos) => positionToAlgebraic(pos, rows)).join(' -> ');
}

export function formatTourAsCoordinates(tour: readonly Position[]): string {
  return tour.map((pos) => `(${pos.row}, ${pos.col})`).join(' -> ');
}
