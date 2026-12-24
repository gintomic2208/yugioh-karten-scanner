import type { Lines } from './types.ts';

/** PSA-Obergrenzen für die Vorderseite (größerer Anteil in Prozent), Stand Dezember 2026, siehe DOKU.md. */
export const PSA_FRONT = [[10, 55], [9, 60], [8, 65], [7, 70], [6, 80], [5, 85], [3, 90]] as const;
/** Messungenauigkeit in Prozentpunkten, ab der ein Ergebnis als Grenzfall gilt. */
export const TOLERANCE = 1.5;

export type Ratio = { a: number; b: number; worse: number };
export type CenteringResult = { leftRight: Ratio; topBottom: Ratio; worse: number; grade: number | null; borderline: boolean };

function ratio(first: number, second: number): Ratio | null {
  if (!(first >= 0) || !(second >= 0) || first + second <= 0) return null;
  const a = Math.round(first / (first + second) * 1000) / 10;
  return { a, b: Math.round((100 - a) * 10) / 10, worse: Math.max(a, 100 - a) };
}

export function measure({ outer, inner }: Lines): CenteringResult | null {
  const leftRight = ratio(inner.left - outer.left, outer.right - inner.right), topBottom = ratio(inner.top - outer.top, outer.bottom - inner.bottom);
  if (!leftRight || !topBottom) return null;
  const worse = Math.max(leftRight.worse, topBottom.worse);
  return {
    leftRight, topBottom, worse,
    grade: PSA_FRONT.find(([, max]) => worse <= max)?.[0] ?? null,
    borderline: PSA_FRONT.some(([, max]) => Math.abs(worse - max) <= TOLERANCE),
  };
}
