import type { Image, Point, Quad } from './image.ts';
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
  if (quad.some(([x, y]) => x < edge || y < edge || x > img.width - edge || y > img.height - edge)) add('angeschnitten', 'Die Karte ist am Bildrand angeschnitten. Für das Centering müssen alle vier Ecken zu sehen sein.');
  if (Math.min(side(tl, bl), side(tr, br)) < LIMITS.smallest) add('zu-klein', 'Die Karte ist klein im Bild. Geh näher heran, dann werden Nummer und Centering genauer.');
  else if (clear.sharpness < LIMITS.sharpness) add('unscharf', 'Das Foto ist unscharf. Halte das Handy ruhig und tippe zum Scharfstellen auf die Karte.');
  if (clear.glare > LIMITS.glare) add('spiegelung', 'Auf der Karte spiegelt sich Licht. Dreh sie etwas oder fotografiere ohne Blitz.');
  if (Math.max(spread(side(tl, tr), side(bl, br)), spread(side(tl, bl), side(tr, br))) > LIMITS.skew) add('schraeg', 'Das Foto ist schräg aufgenommen. Halte das Handy möglichst genau über die Karte.');
  if (cards > 1) add('mehrere', 'Mehrere Karten gefunden. Tippe auf dem Foto auf eine andere Karte, um sie auszuwerten.');
  return out;
}
