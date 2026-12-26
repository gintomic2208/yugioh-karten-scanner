// Rechnet im Hintergrund, damit die Oberfläche flüssig bleibt. Alle Fotos bleiben auf dem Gerät.
import { Catalog } from '../core/catalog.ts';
import { getDetails } from '../core/details.ts';
import { resize, type Image, type Quad } from '../core/image.ts';
import type { Runtime, Tensor } from '../core/models.ts';
import { getValuation } from '../core/prices.ts';
import { AppError } from '../core/remote.ts';
import { analyse } from '../core/scan.ts';
import type { CardRef, Language, ScanResult, Variant } from '../core/types.ts';
import { de, fill } from '../lang/de.ts';
import { pool, type Helper } from './pool.ts';
import { Store } from './store.ts';

const texts = new Map<string, string>();
const asset = async (path: string) => { const r = await fetch(`/${path}`); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r; };

// Bis zu drei Helfer rechnen nebeneinander. Die beiden großen Modelle haben einen festen Platz, damit sie nur einmal im Speicher liegen
const wanted: ((h: Helper) => void)[] = [];
let jobs = 0;
const helper = (port: MessagePort): Helper => {
  const open = new Map<number, { ok: (t: Tensor) => void; no: (e: Error) => void }>();
  port.onmessage = ({ data }) => { const p = open.get(data.id); open.delete(data.id); if (data.error) p?.no(new Error(data.error)); else p?.ok(data.value); };
  return {
    busy: () => open.size,
    send: job => new Promise((ok, no) => { open.set(++jobs, { ok, no }); port.postMessage({ id: jobs, ...job }); }),
    close: () => { port.postMessage(null); for (const p of open.values()) p.no(new Error('Helfer beendet')); open.clear(); },
  };
};
const PLACE: Record<string, number> = { 'dinov2-small': 0, 'PP-OCRv5_mobile_det': 1 };
const spawn = () => new Promise<Helper>(ok => { wanted.push(ok); self.postMessage({ helper: true }); });
// Jeder Helfer braucht einige hundert MB. deviceMemory meldet höchstens 8 GB
const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 4;
const helpers = pool(spawn, memory >= 8 ? 3 : memory >= 4 ? 2 : 1, PLACE);
const rt: Runtime = {
  text: name => texts.get(name)!,
  run: async (model, input, output) => helpers.run({ model, input, output }),
};

const store = Store.open();
const ready = (async () => {
  const [data, pictures, vectors, ...yml] = await Promise.all([
    asset('index/catalog.json').then(r => r.json()), asset('index/pictures.json').then(r => r.json()), asset('index/vectors.i8').then(r => r.arrayBuffer()),
    ...['latin_PP-OCRv5_mobile_rec.yml', 'PP-OCRv5_mobile_rec.yml'].map(f => asset(`models/${f}`).then(async r => texts.set(f, await r.text()))),
  ]);
  void yml;
  const c = new Catalog(data);
  c.setVectors(pictures, new Int8Array(vectors));
  return c;
})();
ready.catch(() => {});

async function decode(blob: Blob): Promise<Image> {
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(blob); } catch { throw new AppError(415, 'bild', de.photo_unreadable); }
  if (Math.min(bmp.width, bmp.height) < 200) throw new AppError(422, 'bild', de.photo_tiny);
  const k = Math.min(1, 3000 / Math.max(bmp.width, bmp.height)), width = Math.round(bmp.width * k), height = Math.round(bmp.height * k);
  const g = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, width, height); bmp.close();
  const { data } = g.getImageData(0, 0, width, height), rgb = new Uint8Array(width * height * 3);
  for (let i = 0, o = 0; i < data.length; i += 4) { rgb[o++] = data[i]!; rgb[o++] = data[i + 1]!; rgb[o++] = data[i + 2]!; }
  return { data: rgb, width, height };
}
function jpeg({ data, width, height }: Image, quality = 0.88): Promise<Blob> {
  const c = new OffscreenCanvas(width, height), g = c.getContext('2d')!, px = g.createImageData(width, height);
  for (let i = 0, o = 0; o < data.length; i += 4) { px.data[i] = data[o++]!; px.data[i + 1] = data[o++]!; px.data[i + 2] = data[o++]!; px.data[i + 3] = 255; }
  g.putImageData(px, 0, 0);
  return c.convertToBlob({ type: 'image/jpeg', quality });
}

let last: { img: Image; photo: Blob; quads: Quad[] } | null = null;
async function finish(img: Image, photo: Blob, first: Language, known?: { quads: Quad[]; selected: number }): Promise<ScanResult> {
  const { analysis, view } = await analyse(rt, await ready, img, known, first);
  last = { img, photo, quads: analysis.quads as Quad[] };
  return { ...analysis, photo, width: img.width, height: img.height, card: view && await jpeg(view), thumb: view && await jpeg(resize(view, 330, 467), 0.85) };
}

const card = async (key: string): Promise<CardRef> => { const c = (await ready).get(key); if (!c) throw new AppError(404, 'karte', de.card_unknown); return c; };

const waiting = new Map<number, { ok: (r: Response) => void; no: (e: Error) => void }>();
let calls = 0;
// Cardmarket und TCGCSV erlauben keine Abfragen aus einer WebView (kein CORS)
const fetcher: typeof fetch = (url, init) => !/^https:\/\/(downloads\.s3\.cardmarket\.com|tcgcsv\.com)\//.test(String(url)) ? fetch(url, init)
  : new Promise((ok, no) => { waiting.set(++calls, { ok, no }); self.postMessage({ http: calls, url, headers: init?.headers }); });

const api = {
  /** Lädt Katalog und Modelle vor, damit der erste Scan nicht warten muss. */
  async warmUp() {
    const c = await ready;
    for (const model of ['dinov2-small', 'PP-OCRv5_mobile_det', 'latin_PP-OCRv5_mobile_rec']) await helpers.load(model);
    return { cards: c.cardCount, prints: c.printCount, built: c.built };
  },
  async scan(blob: Blob, first: Language) {
    const img = await decode(blob), k = Math.min(1, 2000 / Math.max(img.width, img.height));
    return finish(img, await jpeg(k < 1 ? resize(img, Math.round(img.width * k), Math.round(img.height * k)) : img, 0.86), first);
  },
  async select(index: number, first: Language) { if (!last?.quads[index]) throw new AppError(404, 'scan', de.photo_gone); return finish(last.img, last.photo, first, { quads: last.quads, selected: index }); },
  async search(text: string, language: Language | undefined, first: Language) { return (await ready).search(text, language, first); },
  /** Offizieller Name der Karte in einer Sprache, sonst der englische. */
  async nameIn(id: string, language: Language) { const c = await ready, i = c.withPasscode(Number(id)); return i === undefined ? '' : c.nameOf(i, language); },
  async details(key: string) { return getDetails(await ready, await card(key)); },
  async inLanguage(key: string, language: Language) { return (await ready).inLanguage(await card(key), language) ?? null; },
  async valuation(key: string, variant: Variant, how: { fresh?: boolean }) { return getValuation({ store: await store, catalog: await ready, fetcher }, await card(key), variant, how); },
};
export type Api = typeof api;

type Call = { http?: undefined; port?: undefined; id: number; name: keyof Api; args: never[] };
type Setup = { http?: undefined; port: MessagePort };
type Answer = { port?: undefined; http: number; status: number; headers: Record<string, string>; body: string };
self.onmessage = async ({ data }: MessageEvent<Call | Answer | Setup>) => {
  if (data.port) return wanted.shift()?.(helper(data.port));
  if (data.http !== undefined) {
    const p = waiting.get(data.http); waiting.delete(data.http);
    if (data.status < 200) p?.no(new Error('keine Verbindung')); else p?.ok(new Response([204, 304].includes(data.status) ? null : data.body, { status: data.status, headers: data.headers }));
    return;
  }
  const { id, name, args } = data;
  try { self.postMessage({ id, value: await (api[name] as (...a: never[]) => Promise<unknown>)(...args) }); }
  catch (e) {
    if (!(e instanceof AppError)) console.error(e);
    self.postMessage({ id, error: e instanceof AppError ? { code: e.code, message: e.message } : { code: 'intern', message: fill(de.failed_detail, { detail: String(e).slice(0, 160), gb: memory }) } });
  }
};
