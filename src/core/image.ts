export type Point = [number, number];
/** Ecken der aufrechten Karte: oben links, oben rechts, unten rechts, unten links. */
export type Quad = [Point, Point, Point, Point];
/** RGB, 8 Bit, zeilenweise. */
export type Image = { data: Uint8Array | Uint8ClampedArray; width: number; height: number };

/** Skaliert mit Dreiecksfilter; beim Verkleinern wird über alle Quellpixel gemittelt. */
export function resize(img: Image, width: number, height: number): Image {
  const pass = (src: ArrayLike<number>, n: number, m: number, lines: number, step: number, line: number) => {
    // n Pixel einer Zeile (Abstand step) auf m Pixel; Ergebnis liegt gedreht, damit zweimal dieselbe Funktion reicht
    const out = new Float32Array(m * lines * 3), k = n / m, r = Math.max(1, k);
    for (let x = 0; x < m; x++) {
      const c = (x + 0.5) * k - 0.5, from = Math.max(0, Math.ceil(c - r)), to = Math.min(n - 1, Math.floor(c + r)), w: number[] = [];
      let sum = 0;
      for (let i = from; i <= to; i++) { const v = Math.max(0, 1 - Math.abs(i - c) / r); w.push(v); sum += v; }
      for (let l = 0; l < lines; l++) for (let ch = 0; ch < 3; ch++) {
        let v = 0;
        for (let i = from, q = l * line + from * step + ch; i <= to; i++, q += step) v += src[q]! * w[i - from]!;
        out[(x * lines + l) * 3 + ch] = v / sum;
      }
    }
    return out;
  };
  const turned = pass(img.data, img.width, width, img.height, 3, img.width * 3);
  const done = pass(turned, img.height, height, width, 3, img.height * 3);
  // done liegt zeilenweise: Zeile = neue y-Koordinate
  const data = new Uint8Array(width * height * 3);
  for (let i = 0; i < data.length; i++) data[i] = done[i]! + 0.5;
  return { data, width, height };
}

/** Projektive Abbildung, die die vier Punkte `from` auf `to` legt (3x3, h33 = 1). */
export function homography(from: Quad, to: Quad): number[] {
  const m: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = from[i]!, [u, v] = to[i]!;
    m.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(m[r]![c]!) > Math.abs(m[p]![c]!)) p = r;
    [m[c], m[p]] = [m[p]!, m[c]!];
    if (Math.abs(m[c]![c]!) < 1e-12) throw new Error('Die Ecken der Karte liegen auf einer Linie.');
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = m[r]![c]! / m[c]![c]!;
      for (let k = c; k < 9; k++) m[r]![k]! -= f * m[c]![k]!;
    }
  }
  return [...m.map((row, i) => row[8]! / row[i]!), 1];
}

export function project(h: number[], [x, y]: Point): Point {
  const w = h[6]! * x + h[7]! * y + h[8]!;
  return [(h[0]! * x + h[1]! * y + h[2]!) / w, (h[3]! * x + h[4]! * y + h[5]!) / w];
}

/** Entzerrt die Karte auf `width` x `height`; `margin` Pixel Umgebung bleiben ringsum stehen. */
export function warp(img: Image, quad: Quad, width: number, height: number, margin = 0): Image {
  const h = homography([[margin, margin], [width - margin, margin], [width - margin, height - margin], [margin, height - margin]], quad);
  const out = new Uint8Array(width * height * 3), { data: src, width: sw, height: sh } = img;
  for (let y = 0, o = 0; y < height; y++) {
    for (let x = 0; x < width; x++, o += 3) {
      const px = x + 0.5, py = y + 0.5, w = h[6]! * px + h[7]! * py + 1;
      const sx = Math.min(sw - 1.001, Math.max(0, (h[0]! * px + h[1]! * py + h[2]!) / w - 0.5));
      const sy = Math.min(sh - 1.001, Math.max(0, (h[3]! * px + h[4]! * py + h[5]!) / w - 0.5));
      const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0, i = (y0 * sw + x0) * 3, j = i + sw * 3;
      for (let c = 0; c < 3; c++) {
        const top = src[i + c]! * (1 - fx) + src[i + 3 + c]! * fx, bot = src[j + c]! * (1 - fx) + src[j + 3 + c]! * fx;
        out[o + c] = top * (1 - fy) + bot * fy + 0.5;
      }
    }
  }
  return { data: out, width, height };
}

export function gray(img: Image): Float32Array {
  const g = new Float32Array(img.width * img.height);
  for (let i = 0, p = 0; i < g.length; i++, p += 3) g[i] = 0.299 * img.data[p]! + 0.587 * img.data[p + 1]! + 0.114 * img.data[p + 2]!;
  return g;
}
