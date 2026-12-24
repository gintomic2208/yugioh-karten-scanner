import { gray, homography, warp, type Image, type Point, type Quad } from './image.ts';
import type { Centering, Lines } from './types.ts';

// Entzerrtes Bild: Karte 1000 x 1458 (59 x 86 mm) mit Rand ringsum, damit die Kartenkante sichtbar bleibt.
export const W = 1000, H = 1458, MARGIN = 50;
const FULL_W = W + 2 * MARGIN, FULL_H = H + 2 * MARGIN;
type Line = { at: number; slope: number; support: number; strength: number };
type Side = 'left' | 'right' | 'top' | 'bottom';

/** Farbdifferenz quer zur Suchrichtung, für jede Seite so gedreht, dass „außen“ bei 0 liegt. */
function profile(img: Image, side: Side, depth: number) {
  const { data, width, height } = img, vertical = side === 'left' || side === 'right', length = vertical ? height : width;
  const from = Math.round(length * 0.12), to = Math.round(length * 0.88), step = 4, rows = Math.floor((to - from) / step);
  const px = (row: number, d: number) => {
    const t = from + row * step, x = side === 'left' ? d : side === 'right' ? width - 1 - d : t, y = side === 'top' ? d : side === 'bottom' ? height - 1 - d : t;
    return (y * width + x) * 3;
  };
  const g = new Float32Array(rows * depth);
  for (let r = 0; r < rows; r++) for (let d = 3; d < depth - 3; d++) {
    let s = 0;
    for (let c = 0; c < 3; c++) {
      const a = data[px(r, d - 1) + c]! + data[px(r, d - 2) + c]! + data[px(r, d - 3) + c]!, b = data[px(r, d + 1) + c]! + data[px(r, d + 2) + c]! + data[px(r, d + 3) + c]!;
      s += Math.abs(a - b) / 3;
    }
    g[r * depth + d] = Math.min(s, 250);
  }
  return { g, rows, depth, step, px };
}

/** Beste gerade Linie je Abstand; `slope` ist die Verschiebung über die ganze Seite. */
function lines(p: ReturnType<typeof profile>, lo: number, hi: number, maxSlope: number): Line[] {
  const { g, rows, depth } = p, out: Line[] = [];
  for (let at = lo; at <= hi; at++) {
    let best: Line = { at, slope: 0, support: 0, strength: 0 };
    for (let slope = -maxSlope; slope <= maxSlope; slope++) {
      let sum = 0, hit = 0;
      for (let r = 0; r < rows; r++) {
        const d = Math.round(at + slope * (r / (rows - 1) - 0.5));
        if (d < 1 || d >= depth - 1) continue;
        const v = Math.max(g[r * depth + d - 1]!, g[r * depth + d]!, g[r * depth + d + 1]!);
        sum += g[r * depth + d]!; if (v > 24) hit++;
      }
      if (sum / rows > best.strength) best = { at, slope, support: hit / rows, strength: sum / rows };
    }
    out.push(best);
  }
  return out.filter((l, i) => l.strength >= (out[i - 1]?.strength ?? 0) && l.strength > (out[i + 1]?.strength ?? 0));
}

const SIDES = ['left', 'right', 'top', 'bottom'] as const;
const distance = (a: number[], b: number[]) => Math.abs(a[0]! - b[0]!) + Math.abs(a[1]! - b[1]!) + Math.abs(a[2]! - b[2]!);

/** Farbe eines Streifens parallel zur Kante und Anteil der Zeilen, die dazu passen. */
function strip(view: Image, p: ReturnType<typeof profile>, from: number, to: number) {
  const values: number[][] = [];
  for (let r = 0; r < p.rows; r += 4) {
    const mean = [0, 0, 0];
    for (let d = from; d < to; d++) for (let c = 0; c < 3; c++) mean[c]! += view.data[p.px(r, d) + c]! / (to - from);
    values.push(mean);
  }
  const color = [0, 1, 2].map(c => values.map(v => v[c]!).sort((x, y) => x - y)[values.length >> 1]!);
  return { color, even: values.filter(v => distance(v, color) < 70).length / values.length };
}

const ratio = (q: Quad) => { const len = (i: number, j: number) => Math.hypot(q[i]![0] - q[j]![0], q[i]![1] - q[j]![1]); return (len(0, 1) + len(3, 2)) / (len(0, 3) + len(1, 2)); };

// Ab dieser Stärke gilt eine Linie als deutlich: Der farbige Innenrahmen soll nicht gewinnen, nur weil er stärker leuchtet als die Kartenkante
const FIRM = 25;

/**
 * Zieht die groben Ecken der Kartensuche auf die tatsächlichen Kartenkanten.
 * Hüllen und Rahmen erzeugen ebenfalls kräftige Linien. Deshalb werden die vier Seiten gemeinsam gewählt,
 * sodass das Seitenverhältnis 59:86 stimmt.
 */
export function refineQuad(img: Image, rough: Quad): Quad {
  // Die Vorgabe sitzt oft auf dem farbigen Rahmen statt auf der Kartenkante, je Seite bis zu 7 % daneben: erst grob mit großer Reichweite, dann fein
  let quad = rough;
  for (const { w, margin, reach, slope } of [{ w: 500, margin: 64, reach: 48, slope: 26 }, { w: 1000, margin: MARGIN, reach: 24, slope: 14 }, { w: 1000, margin: MARGIN, reach: 8, slope: 5 }]) {
    const fw = w + 2 * margin, fh = Math.round(w * 86 / 59) + 2 * margin, view = warp(img, quad, fw, fh, margin);
    const h = homography([[margin, margin], [fw - margin, margin], [fw - margin, fh - margin], [margin, fh - margin]], quad) as number[];
    // Kartenkante und Innenrahmen sind oft gleich kräftig: Im Zweifel gilt die äußere Linie
    const options = SIDES.map(side => {
      const p = profile(view, side, margin + reach + Math.round(w * 0.035) + 8), all = lines(p, Math.max(5, margin - reach), margin + reach, slope), max = Math.max(1, ...all.map(l => l.strength));
      // Hinter der Kartenkante liegt der einfarbige Kartenrand, hinter einer Linie im Untergrund nicht
      const worth = (l: Line) => Math.min(l.strength, FIRM) / FIRM + l.support / 2 - (l.at - margin) / w * 14 + strip(view, p, l.at + Math.round(w * 0.008), l.at + Math.round(w * 0.035)).even;
      const good = all.filter(l => l.strength >= Math.min(max * 0.3, FIRM / 2) && l.support > 0.5).sort((x, y) => worth(y) - worth(x)).slice(0, 6);
      return [...good, { at: margin, slope: 0, support: 0, strength: 0 }].map(line => ({ line, value: worth(line) }));
    });
    let best = quad, top = -Infinity;
    for (const l of options[0]!) for (const r of options[1]!) for (const t of options[2]!) for (const b of options[3]!) {
      const q = corners([l.line, r.line, t.line, b.line], fw, fh).map(p => through(h, p)) as Quad;
      const aspect = ratio(q) / (59 / 86);
      const value = l.value + r.value + t.value + b.value - Math.min(3, Math.abs(aspect - 1) * 10);
      if (value > top) { top = value; best = q; }
    }
    quad = best;
  }
  return quad;
}

function corners([left, right, top, bottom]: [Line, Line, Line, Line], fw: number, fh: number): Point[] {
  const at = (l: Line, along: number, full: number) => l.at + l.slope * ((along / full - 0.12) / 0.76 - 0.5);
  return ([[left, top], [right, top], [right, bottom], [left, bottom]] as const).map(([v, h]) => {
    let x = v === left ? 0 : fw, y = h === top ? 0 : fh;
    for (let i = 0; i < 4; i++) {
      const dx = at(v, y, fh), dy = at(h, x, fw);
      x = v === left ? dx : fw - dx; y = h === top ? dy : fh - dy;
    }
    return [x, y];
  });
}

const through = (h: number[], [x, y]: Point): Point => { const w = h[6]! * x + h[7]! * y + 1; return [(h[0]! * x + h[1]! * y + h[2]!) / w, (h[3]! * x + h[4]! * y + h[5]!) / w]; };

/** Sucht den Innenrahmen. Ohne durchgehenden, einfarbigen Rand (z. B. Full Art) ist das Ergebnis „unklar“. */
export function findFrame(view: Image): Centering {
  const size = { left: W, right: W, top: H, bottom: H }, border = {} as Record<Side, number>, colors: number[][] = [];
  let clear = true;
  // Der Rand ist gedruckt etwa 3 % der Breite stark. Weiter innen liegen nur noch Bild- und Textrahmen
  for (const side of SIDES) {
    const p = profile(view, side, MARGIN + 80), all = lines(p, MARGIN + 12, MARGIN + 65, 6);
    const max = Math.max(0, ...all.map(l => l.strength));
    const line = all.find(l => l.strength >= Math.max(25, max * 0.45) && l.support >= 0.75 && strip(view, p, MARGIN + 6, l.at - 5).even >= 0.7);
    if (line) { border[side] = line.at - MARGIN; colors.push(strip(view, p, MARGIN + 6, line.at - 5).color); } else clear = false;
  }
  if (clear) {
    // Ein echter Rahmen ist ringsum ähnlich gefärbt (Licht darf verlaufen); extreme Verhältnisse sind fast immer Messfehler und gehören vom Nutzer geprüft
    const pair = (a: number, b: number) => Math.max(a, b) / (a + b) <= 0.7;
    clear = pair(border.left, border.right) && pair(border.top, border.bottom) && colors.every(a => colors.every(b => distance(a, b) < 200));
  }
  const at = (s: Side) => (border[s] ?? 0.03 * W) / size[s];
  const lines_: Lines = { outer: { left: 0, right: 1, top: 0, bottom: 1 }, inner: { left: at('left'), right: 1 - at('right'), top: at('top'), bottom: 1 - at('bottom') } };
  return { lines: lines_, frame: clear ? 'gefunden' : 'unklar', manual: false };
}

export const cardView = (img: Image, quad: Quad) => warp(img, quad, FULL_W, FULL_H, MARGIN);

/** Schärfe (Kantenstärke) und Anteil ausgebrannter Fläche der entzerrten Karte. */
export function clarity(view: Image): { sharpness: number; glare: number } {
  const g = gray(view), w = view.width, x0 = MARGIN + 20, y0 = MARGIN + 20;
  let sum = 0, sq = 0, n = 0, burnt = 0, cells = 0;
  for (let y = y0; y < view.height - y0; y++) for (let x = x0; x < w - x0; x++) {
    const i = y * w + x, l = 4 * g[i]! - g[i - 1]! - g[i + 1]! - g[i - w]! - g[i + w]!;
    sum += l; sq += l * l; n++;
  }
  // Spiegelung = größere Flächen am Anschlag, nicht einzelne weiße Buchstaben
  const C = 20;
  for (let y = y0; y + C < view.height - y0; y += C) for (let x = x0; x + C < w - x0; x += C) {
    let full = 0;
    for (let j = 0; j < C; j += 4) for (let i = 0; i < C; i += 4) if (g[(y + j) * w + x + i]! > 250) full++;
    cells++; if (full >= 23) burnt++;
  }
  return { sharpness: sq / n - (sum / n) ** 2, glare: burnt / cells };
}
