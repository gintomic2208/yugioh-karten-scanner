import type { Catalog } from './catalog.ts';
import { resize, type Image, type Point, type Quad } from './image.ts';
import { cardImage, embed, type Runtime } from './models.ts';
import { area, center } from './quality.ts';

const RATIO = 86 / 59;
type Edge = { a: number; cos: number; sin: number; rho: number };
type Found = { quad: Quad; score: number };

/** Vierecke im Kartenformat, gesucht über gerade Kanten. Die Reihenfolge der Ecken beginnt oben links der hochkant gedachten Karte. */
export function cardShapes(img: Image, count = 8): Found[] {
  const k = 420 / Math.max(img.width, img.height), w = Math.round(img.width * k), h = Math.round(img.height * k), { data } = resize(img, w, h);
  const strength = new Float32Array(w * h), angle = new Float32Array(w * h);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x; let best = 0, gx = 0, gy = 0;
    for (let c = 0; c < 3; c++) {
      const p = (dx: number, dy: number) => data[(i + dy * w + dx) * 3 + c]!;
      const u = p(1, -1) + 2 * p(1, 0) + p(1, 1) - p(-1, -1) - 2 * p(-1, 0) - p(-1, 1), v = p(-1, 1) + 2 * p(0, 1) + p(1, 1) - p(-1, -1) - 2 * p(0, -1) - p(1, -1), m = u * u + v * v;
      if (m > best) { best = m; gx = u; gy = v; }
    }
    strength[i] = Math.sqrt(best) / 4; angle[i] = Math.atan2(gy, gx);
  }
  // Hough: Jeder Kantenpunkt stimmt nur für Geraden, die zu seiner Richtung passen. Das Bild selbst (Farbflächen, Rahmen) stimmt mit, die Auswahl folgt unten
  const N = 180, R = Math.ceil(Math.hypot(w, h)), votes = new Float32Array(N * (2 * R + 1)), cos = Array.from({ length: N }, (_, a) => Math.cos(a * Math.PI / N)), sin = Array.from({ length: N }, (_, a) => Math.sin(a * Math.PI / N));
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x, s = strength[i]!; if (s < 9) continue;
    const a0 = Math.round(angle[i]! * N / Math.PI);
    for (let d = -3; d <= 3; d++) { const a = ((a0 + d) % N + N) % N; votes[a * (2 * R + 1) + Math.round(x * cos[a]! + y * sin[a]!) + R]! += Math.min(s, 40) + 15; }
  }
  const order = Array.from(votes.keys()).filter(i => votes[i]! > h * 6).sort((a, b) => votes[b]! - votes[a]!), edges: Edge[] = [];
  for (const i of order) {
    const a = Math.floor(i / (2 * R + 1)), rho = i % (2 * R + 1) - R;
    const same = edges.some(e => { const d = Math.abs(e.a - a), wrap = d > N / 2; return (wrap ? N - d : d) <= 3 && Math.abs(wrap ? e.rho + rho : e.rho - rho) <= 4; });
    if (!same) edges.push({ a, cos: cos[a]!, sin: sin[a]!, rho });
    if (edges.length >= 60) break;
  }
  const lean = (p: Edge, q: Edge) => { const d = Math.abs(p.a - q.a); return Math.min(d, N - d); };
  const cross = (p: Edge, q: Edge): Point => { const d = p.cos * q.sin - p.sin * q.cos; return [(p.rho * q.sin - q.rho * p.sin) / d, (q.rho * p.cos - p.rho * q.cos) / d]; };
  /** Anteil der Strecke, auf dem eine Kante in passender Richtung liegt. */
  const support = (p: Point, q: Point) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(8, Math.round(len / 4)), nx = -(q[1] - p[1]) / len, ny = (q[0] - p[0]) / len; let hit = 0;
    for (let t = 1; t < n; t++) {
      const x = p[0] + (q[0] - p[0]) * t / n, y = p[1] + (q[1] - p[1]) * t / n;
      for (const o of [0, 1, -1, 2, -2]) {
        const u = Math.round(x + nx * o), v = Math.round(y + ny * o), i = v * w + u;
        if (u < 2 || v < 2 || u >= w - 2 || v >= h - 2 || strength[i]! < 7 || Math.abs(Math.cos(angle[i]!) * nx + Math.sin(angle[i]!) * ny) < 0.93) continue;
        hit++; break;
      }
    }
    return hit / (n - 1);
  };
  const pairs: [Edge, Edge][] = [];
  edges.forEach((p, i) => { for (const q of edges.slice(i + 1)) if (lean(p, q) <= 12) pairs.push([p, q]); });
  const side = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]), seen = new Map<string, number>(), found: Found[] = [], slack = Math.max(w, h) * 0.03;
  const held = (p: Point, q: Point) => { const key = `${Math.round(p[0])},${Math.round(p[1])},${Math.round(q[0])},${Math.round(q[1])}`; let s = seen.get(key); if (s === undefined) seen.set(key, s = support(p, q)); return s; };
  for (let i = 0; i < pairs.length; i++) for (let j = i + 1; j < pairs.length; j++) {
    const [a, b] = pairs[i]!, [c, d] = pairs[j]!;
    if (lean(a, c) < 72) continue;
    const pts = [cross(a, c), cross(b, c), cross(b, d), cross(a, d)];
    if (pts.some(([x, y]) => x < -slack || y < -slack || x > w + slack || y > h + slack)) continue;
    const e = pts.map((p, n) => side(p, pts[(n + 1) % 4]!)), s1 = (e[0]! + e[2]!) / 2, s2 = (e[1]! + e[3]!) / 2, ratio = Math.max(s1, s2) / Math.min(s1, s2);
    if (Math.max(s1, s2) < h * 0.22 || Math.abs(Math.log(ratio / RATIO)) > 0.12 || Math.max(e[0]! / e[2]!, e[2]! / e[0]!, e[1]! / e[3]!, e[3]! / e[1]!) > 1.3) continue;
    const s = pts.map((p, n) => held(p, pts[(n + 1) % 4]!)), low = Math.min(...s);
    if (low < 0.35) continue;
    // Ecken im Uhrzeigersinn, erste Seite kurz, möglichst weit oben
    const m = center(pts as Quad), ring = pts.toSorted((p, q) => Math.atan2(p[1] - m[1], p[0] - m[0]) - Math.atan2(q[1] - m[1], q[0] - m[0]));
    const ways = [0, 1, 2, 3].map(n => [0, 1, 2, 3].map(t => ring[(n + t) % 4]!) as Quad).filter(q => side(q[0], q[1]) < side(q[1], q[2]));
    const quad = ways.sort((p, q) => p[0][1] + p[1][1] - q[0][1] - q[1][1])[0];
    if (!quad) continue;
    const size = Math.sqrt(area(quad) / (w * h)), off = Math.hypot(m[0] / w - 0.5, m[1] / h - 0.5);
    found.push({ quad: quad.map(([x, y]) => [x / k, y / k]) as Quad, score: s.reduce((x, y) => x + y, 0) / 4 + low * 0.8 + size * 0.9 - off * 0.3 - Math.abs(Math.log(ratio / RATIO)) * 1.5 });
  }
  found.sort((a, b) => b.score - a.score);
  const keep: Found[] = [], reach = Math.max(img.width, img.height) * 0.02;
  for (const f of found) { if (keep.every(o => o.quad.some((p, n) => side(p, f.quad[n]!) > reach))) keep.push(f); if (keep.length >= count) break; }
  return keep;
}

export type Located = { quads: Quad[]; selected: number; similar?: Float32Array };

/** Karten auf dem Foto und die gemeinte davon (-1: keine). Der Vergleich mit den Katalogbildern entscheidet, welches Viereck eine Karte ist. */
export async function locate(rt: Runtime, catalog: Catalog, img: Image): Promise<Located> {
  const { width: W, height: H } = img, shapes = cardShapes(img).map(f => f.quad), ratio = H / W / RATIO;
  // Füllt die Karte das ganze Bild (Scan, Zuschnitt), gibt es keine Kanten zu finden
  if (Math.abs(Math.log(ratio)) < 0.08) shapes.push([[0, 0], [W, 0], [W, H], [0, H]]);
  const tested: { quad: Quad; similar: Float32Array; top: number }[] = [];
  for (let i = 0; i < shapes.length; i += 3) {
    const part = shapes.slice(i, i + 3);
    (await embed(rt, part.map(q => cardImage(img, q)))).forEach((v, n) => { const similar = catalog.similarities(v); tested.push({ quad: part[n]!, similar, top: similar.reduce((m, x) => Math.max(m, x), 0) }); });
    if (tested.some(t => t.top > 0.6)) break;
  }
  if (!tested.length) return { quads: [], selected: -1 };
  const value = (t: typeof tested[number]) => { const [x, y] = center(t.quad); return t.top + 0.25 * Math.sqrt(area(t.quad) / (W * H)) - 0.2 * Math.hypot(x / W - 0.5, y / H - 0.5); };
  tested.sort((a, b) => value(b) - value(a));
  const best = tested[0]!, inside = (p: Point, q: Quad) => q.every((a, n) => { const b = q[(n + 1) % 4]!; return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0; });
  const others: Quad[] = [];
  for (const t of tested.slice(1)) if (t.top > 0.5 && [best.quad, ...others].every(q => !inside(center(t.quad), q) && !inside(center(q), t.quad))) others.push(t.quad);
  return { quads: [best.quad, ...others], selected: 0, similar: best.similar };
}
