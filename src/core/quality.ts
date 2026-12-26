import type { Image, Point, Quad } from './image.ts';
import { de } from '../lang/de.ts';
import type { Issue } from './types.ts';

export const area = (q: Quad) => Math.abs(q.reduce((s, [x, y], i) => { const [u, v] = q[(i + 1) % 4]!; return s + x * v - u * y; }, 0)) / 2;
export const center = (q: Quad): Point => [q.reduce((s, p) => s + p[0], 0) / 4, q.reduce((s, p) => s + p[1], 0) / 4];

const side = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const spread = (a: number, b: number) => Math.max(a, b) / Math.max(1, Math.min(a, b));

// Schwellen an 68 echten Fotos und deren künstlich verwischten Kopien abgelesen, siehe DOKU.md
export const LIMITS = { sharpness: 7, glare: 0.02, skew: 1.12, smallest: 500 };

export function photoIssues(img: Pick<Image, 'width' | 'height'>, quad: Quad, clear: { sharpness: number; glare: number }, cards: number): Issue[] {
  const out: Issue[] = [], add = (code: Issue['code'], text: string) => out.push({ code, severity: 'warnung', text });
  const [tl, tr, br, bl] = quad, edge = 2;
  if (quad.some(([x, y]) => x < edge || y < edge || x > img.width - edge || y > img.height - edge)) add('angeschnitten', de.photo_cut);
  if (Math.min(side(tl, bl), side(tr, br)) < LIMITS.smallest) add('zu-klein', de.photo_small);
  else if (clear.sharpness < LIMITS.sharpness) add('unscharf', de.photo_blurred);
  if (clear.glare > LIMITS.glare) add('spiegelung', de.photo_glare);
  if (Math.max(spread(side(tl, tr), side(bl, br)), spread(side(tl, bl), side(tr, br))) > LIMITS.skew) add('schraeg', de.photo_tilted);
  if (cards > 1) add('mehrere', de.photo_many);
  return out;
}
