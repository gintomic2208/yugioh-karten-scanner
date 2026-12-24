// Berechnet Bildfingerabdrücke und Vorschaubilder der Kartenbilder. Fortsetzbar: Schon berechnete Bilder werden übernommen.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import type { Image } from '../src/core/image.ts';
import { DIM, embed } from '../src/core/models.ts';
import { CACHE } from './download.ts';
import { nodeRuntime } from './runtime-node.ts';
import { setup } from './setup.ts';

const DIR = join(import.meta.dirname, '..', 'assets', 'index'), THUMBS = join(DIR, 'bild');
await setup();
mkdirSync(THUMBS, { recursive: true });
const save = (name: string, data: string | Uint8Array) => { writeFileSync(join(DIR, name + '.teil'), data); renameSync(join(DIR, name + '.teil'), join(DIR, name)); };
const wanted: number[] = JSON.parse(readFileSync(join(DIR, 'catalog.json'), 'utf8')).cards.flatMap((c: any[]) => c[3]);
const ids: number[] = existsSync(join(DIR, 'pictures.json')) ? JSON.parse(readFileSync(join(DIR, 'pictures.json'), 'utf8')) : [];
const old = ids.length ? readFileSync(join(DIR, 'vectors.i8')) : Buffer.alloc(0), have = new Set(ids);
const all = wanted.filter(i => !have.has(i)), todo = all.filter(i => existsSync(join(CACHE, 'bild', `${i}.jpg`)));
const vectors = Buffer.alloc((ids.length + todo.length) * DIM);
old.copy(vectors, 0, 0, ids.length * DIM);
const flush = () => { save('vectors.i8', vectors.subarray(0, ids.length * DIM)); save('pictures.json', JSON.stringify(ids)); };
async function load(id: number): Promise<Image | null> {
  try {
    const file = sharp(readFileSync(join(CACHE, 'bild', `${id}.jpg`)));
    // Vorschaubilder liegen in der App: YGOPRODeck erlaubt keine Direktlinks auf seine Bilder
    if (!existsSync(join(THUMBS, `${id}.webp`))) await file.clone().resize(118, 172, { fit: 'fill' }).webp({ quality: 55, effort: 6 }).toFile(join(THUMBS, `${id}.webp`));
    return { data: await file.removeAlpha().toColourspace('srgb').resize(224, 224, { fit: 'fill' }).raw().toBuffer(), width: 224, height: 224 };
  } catch { return null; }
}
const rt = nodeRuntime(process.env['INDEX_PROVIDER'] ?? 'cpu', { 'dinov2-small': '../../tools/models/dinov2-small.onnx' }), B = 32, start = Date.now();
let broken = 0, next = Promise.all(todo.slice(0, B).map(load));
for (let i = 0; i < todo.length; i += B) {
  const images = await next;
  next = Promise.all(todo.slice(i + B, i + 2 * B).map(load));
  const ok = images.flatMap((im, k) => im ? [[todo[i + k]!, im] as const] : []);
  broken += images.length - ok.length;
  if (ok.length) (await embed(rt, ok.map(o => o[1]))).forEach((v, k) => {
    for (let d = 0; d < DIM; d++) vectors.writeInt8(Math.max(-127, Math.min(127, Math.round(v[d]! * 508))), ids.length * DIM + d);
    ids.push(ok[k]![0]);
  });
  if ((i / B) % 40 === 0) { flush(); console.log(`${ids.length}/${wanted.length}  ${Math.round((Date.now() - start) / 1000)} s`); }
}
flush();
console.log('Fertig:', ids.length, 'Bilder,', all.length - todo.length, 'noch nicht geladen,', broken, 'unlesbar');
