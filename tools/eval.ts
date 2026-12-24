// Misst die Erkennung an beschrifteten Kartenscans, die vorher wie ein Handyfoto verfremdet werden. Aufruf: node tools/eval.ts <Ordner> <scans.json> [Teil/Teile]
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { homography, type Image, type Quad } from '../src/core/image.ts';
import { locate } from '../src/core/locate.ts';
import { recognize } from '../src/core/recognize.ts';
import { loadCatalog } from './load-catalog.ts';
import { decode, encodeJpeg, nodeRuntime } from './runtime-node.ts';

const [dir = '', list = '', part = '0/1'] = process.argv.slice(2), [p, parts] = part.split('/').map(Number) as [number, number];
const catalog = loadCatalog(), rt = nodeRuntime('cpu');
let seed = 11 + p; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// Mit GRUND=<Ordner> liegen die Karten auf unruhigen Fotos statt auf einfarbigem Untergrund
const grounds = process.env['GRUND'] ? readdirSync(process.env['GRUND']).filter(f => f.endsWith('.jpg')).map(f => join(process.env['GRUND']!, f)) : [];
let truth: Quad = [[0, 0], [0, 0], [0, 0], [0, 0]];
/** Karte schräg auf einen Untergrund legen, verwackeln, verrauschen. */
async function shoot(card: Image): Promise<Image> {
  const W = 1500, H = 2000, w = 950 + rnd() * 250, h = w * 86 / 59, x = (W - w) / 2 + (rnd() - 0.5) * 100, y = (H - h) / 2 + (rnd() - 0.5) * 80, j = () => (rnd() - 0.5) * 70, a = (rnd() - 0.5) * 0.16;
  const spin = ([u, v]: [number, number]): [number, number] => [W / 2 + (u - W / 2) * Math.cos(a) - (v - H / 2) * Math.sin(a), H / 2 + (u - W / 2) * Math.sin(a) + (v - H / 2) * Math.cos(a)];
  const quad = ([[x, y], [x + w, y], [x + w, y + h], [x, y + h]] as [number, number][]).map(([u, v]) => spin([u + j(), v + j()])) as Quad;
  const m = homography(quad, [[0, 0], [card.width, 0], [card.width, card.height], [0, card.height]]), data = new Uint8Array(W * H * 3), bg = [60 + rnd() * 130, 60 + rnd() * 130, 60 + rnd() * 130], light = 0.8 + rnd() * 0.3;
  const ground = grounds.length ? await sharp(grounds[Math.floor(rnd() * grounds.length)]!).resize(W, H, { fit: 'cover' }).removeAlpha().raw().toBuffer() : null;
  for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
    const q = m[6]! * u + m[7]! * v + 1, cx = (m[0]! * u + m[1]! * v + m[2]!) / q, cy = (m[3]! * u + m[4]! * v + m[5]!) / q, o = (v * W + u) * 3, inside = cx >= 0 && cy >= 0 && cx < card.width - 1 && cy < card.height - 1;
    const x0 = Math.floor(cx), y0 = Math.floor(cy), fx = cx - x0, fy = cy - y0, i = (y0 * card.width + x0) * 3, n = (rnd() - 0.5) * 14, g = light * (0.88 + 0.2 * u / W);
    for (let c = 0; c < 3; c++) {
      const k = i + c, b = inside ? (card.data[k]! * (1 - fx) + card.data[k + 3]! * fx) * (1 - fy) + (card.data[k + card.width * 3]! * (1 - fx) + card.data[k + card.width * 3 + 3]! * fx) * fy : ground ? ground[o + c]! : bg[c]!;
      data[o + c] = Math.max(0, Math.min(255, b * g + n));
    }
  }
  truth = quad;
  return decode(await sharp(data, { raw: { width: W, height: H, channels: 3 } }).blur(0.6 + rnd() * 0.5).jpeg({ quality: 85 }).toBuffer());
}
const meta: Record<string, { card: string; set: string; region: string }> = JSON.parse(readFileSync(list, 'utf8'));
const n = { karten: 0, keineKarte: 0, karte: 0, druck: 0, sicher: 0, sicherFalsch: 0, setInListe: 0, kante: 0 }, t0 = Date.now();
for (const [file, m] of Object.entries(meta).filter(([f]) => !f.includes('-VG.')).filter((_, i) => i % parts === p)) {
  const img = await shoot(await decode(join(dir, file))); n.karten++;
  if (process.env['SAVE']) (await import('node:fs')).writeFileSync(join(process.env['SAVE'], file.replace(/\.[^.]*$/, '.jpg')), await encodeJpeg(img));
  const { quads, selected, similar } = await locate(rt, catalog, img), quad = quads[selected];
  if (!quad) { n.keineKarte++; console.log('KEINE KARTE', file); continue; }
  if (process.env['SAVE']) (await import('node:fs')).writeFileSync(join(process.env['SAVE'], file.replace(/\.[^.]*$/, '.json')), JSON.stringify({ truth, quad }));
  const r = await recognize(rt, catalog, img, quad, similar), a = r.candidates[0], fits = (c: typeof a) => c?.card.englishName === m.card && c.card.number.toUpperCase().startsWith(m.set + '-') && c.card.key.split('|')[1] === m.region;
  // Anteil der Karten, deren gemessene Ecken höchstens 1,2 % der Kartenbreite neben den wahren liegen (zählt fürs Centering)
  const width = Math.hypot(truth[1][0] - truth[0][0], truth[1][1] - truth[0][1]), off = Math.max(...truth.map(t => Math.min(...r.upright.map(u => Math.hypot(u[0] - t[0], u[1] - t[1]))))) / width;
  if (off <= 0.012) n.kante++; else console.log('KANTE', file, (off * 100).toFixed(1) + ' %');
  const card = a?.card.englishName === m.card, print = fits(a) && r.sure;
  n.karte += +card; n.druck += +print; n.sicher += +r.sure; n.sicherFalsch += +(r.sure && !fits(a)); n.setInListe += +r.candidates.some(fits);
  if (!print) console.log(file, r.sure ? 'SICHER FALSCH' : '', '->', a ? `${a.card.englishName} ${a.card.key.split('|')[1]} ${a.card.number} sim ${a.similarity.toFixed(2)} code ${a.codeMatch} pass ${a.passcode} name ${a.nameMatch}` : 'nichts', `(${r.candidates.length}, ${r.known})`);
}
console.log(part, JSON.stringify(n), Math.round((Date.now() - t0) / n.karten), 'ms/Karte');
