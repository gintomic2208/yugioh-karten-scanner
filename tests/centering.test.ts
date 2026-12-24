import assert from 'node:assert/strict';
import { test } from 'node:test';
import { measure } from '../src/core/centering-math.ts';
import { cardView, findFrame, refineQuad } from '../src/core/centering.ts';
import { homography, type Image, type Quad } from '../src/core/image.ts';

const lines = (l: number, r: number, t = 0.05, b = 0.05) => ({ outer: { left: 0, right: 1, top: 0, bottom: 1 }, inner: { left: l, right: 1 - r, top: t, bottom: 1 - b } });

test('Verhältnis und PSA-Stufen', () => {
  const m = measure(lines(0.055, 0.045))!;
  assert.equal(m.leftRight.a, 55); assert.equal(m.leftRight.b, 45); assert.equal(m.grade, 10); assert.equal(m.borderline, true);
  const grade = (worse: number) => measure(lines(worse / 1000, (100 - worse) / 1000))!.grade;
  assert.deepEqual([50, 56, 60, 61, 70, 80, 85, 90, 91].map(grade), [10, 9, 9, 8, 7, 6, 5, 3, null]);
  assert.equal(measure(lines(0.05, 0.05, 0.07, 0.03))!.grade, 7, 'die schlechtere Achse zählt');
  assert.equal(measure(lines(-0.1, 0.05)), null, 'Linien überkreuzt');
  assert.equal(measure(lines(0, 0)), null, 'kein Rand');
});

/** Zeichnet eine Karte mit gelbem Rand perspektivisch auf einen dunklen Untergrund. */
function photo(quad: Quad, border: { l: number; r: number; t: number; b: number } | null): Image {
  const width = 1200, height = 1600, data = new Uint8Array(width * height * 3), h = homography(quad, [[0, 0], [590, 0], [590, 860], [0, 860]]) as number[];
  let seed = 7; const noise = () => (seed = seed * 16807 % 2147483647) % 9 - 4;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const w = h[6]! * x + h[7]! * y + 1, u = (h[0]! * x + h[1]! * y + h[2]!) / w, v = (h[3]! * x + h[4]! * y + h[5]!) / w, i = (y * width + x) * 3;
    let c = [45, 48, 52];
    if (u >= 0 && u < 590 && v >= 0 && v < 860) c = border && (u < border.l || u > 590 - border.r || v < border.t || v > 860 - border.b) ? [240, 205, 70]
      : border ? [70, 110, 170] : [((u >> 5) * 67 + (v >> 5) * 31) % 256, ((u >> 5) * 29 + (v >> 5) * 83) % 256, ((u >> 5) * 97 + (v >> 5) * 53) % 256];
    for (let k = 0; k < 3; k++) data[i + k] = c[k]! + noise();
  }
  return { data, width, height };
}
const straight: Quad = [[200, 200], [1000, 200], [1000, 1366], [200, 1366]], tilted: Quad = [[230, 210], [985, 240], [1010, 1370], [190, 1340]];
const shifted = (q: Quad) => q.map(([x, y], i) => [x + [14, -12, 9, -15][i]!, y + [-11, 13, -9, 12][i]!]) as Quad;

test('Misst bekannte Ränder trotz Perspektive und ungenauer Vorgabe', () => {
  for (const quad of [straight, tilted]) for (const b of [{ l: 30, r: 30, t: 30, b: 30 }, { l: 36, r: 24, t: 33, b: 27 }, { l: 20, r: 40, t: 28, b: 32 }]) {
    const img = photo(quad, b), found = refineQuad(img, shifted(quad)), c = findFrame(cardView(img, found)), m = measure(c.lines)!;
    assert.equal(c.frame, 'gefunden');
    assert.ok(Math.abs(m.leftRight.a - b.l / (b.l + b.r) * 100) < 2.5, `links/rechts ${m.leftRight.a}`);
    assert.ok(Math.abs(m.topBottom.a - b.t / (b.t + b.b) * 100) < 2.5, `oben/unten ${m.topBottom.a}`);
  }
});

test('Karte ohne Rahmen wird nicht bewertet', () => {
  const img = photo(straight, null);
  assert.equal(findFrame(cardView(img, refineQuad(img, straight))).frame, 'unklar');
});
