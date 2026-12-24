// Lädt die Rohdaten für Yu-Gi-Oh in einen Zwischenspeicher (YGO_CACHE). Fortsetzbar: Vorhandenes bleibt liegen, zum Auffrischen den Ordner leeren.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const CACHE = process.env['YGO_CACHE'] ?? join(tmpdir(), 'karten-scanner-yugioh');
const UA = { 'user-agent': 'YuGiOhScanner/1.0 (catalog build)' };
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));

export async function grab(url: string, file: string): Promise<Buffer | null> {
  const path = join(CACHE, file);
  if (existsSync(path)) return readFileSync(path);
  for (let t = 0; t < 4; t++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(90000) });
      if (r.status === 404 || r.status === 400 || r.status === 403) return null;
      if (!r.ok) throw new Error(String(r.status));
      const data = Buffer.from(await r.arrayBuffer());
      writeFileSync(path + '.teil', data); renameSync(path + '.teil', path);
      return data;
    } catch { await pause(2000 * 2 ** t); }
  }
  throw new Error(`Nicht erreichbar: ${url}`);
}
/** Startet höchstens `rate` Abrufe je Sekunde. */
export async function each<T>(items: T[], rate: number, work: (x: T) => Promise<unknown>) {
  const running = new Set<Promise<unknown>>();
  for (const x of items) {
    const p = work(x).finally(() => running.delete(p)); running.add(p);
    if (running.size >= rate) await Promise.race(running);
    await pause(1000 / rate);
  }
  await Promise.all(running);
}

export async function download() {
  for (const d of ['', 'listen', 'tcg', 'bild']) mkdirSync(join(CACHE, d), { recursive: true });
  const lists = async () => {
    const api = (q: Record<string, string>) => `https://yugipedia.com/api.php?${new URLSearchParams({ format: 'json', action: 'query', ...q })}`;
    const titles: string[] = [];
    for (let from = '', page = 0; ; page++) {
      const r = JSON.parse((await grab(api({ list: 'allpages', apnamespace: '3006', aplimit: '500', ...(from && { apcontinue: from }) }), `listen/seiten-${page}.json`))!.toString());
      titles.push(...r.query.allpages.map((p: { title: string }) => p.title));
      if (!(from = r.continue?.apcontinue ?? '')) break;
    }
    const wanted = titles.filter(t => /\((TCG-(EN|NA|EU|AE|DE|FR|IT|SP|PT)|OCG-JP)\)$/.test(t));
    console.log('Set-Listen:', wanted.length, 'von', titles.length);
    // Yugipedia bittet um höchstens eine Abfrage je Sekunde
    for (let i = 0; i < wanted.length; i += 50) { const f = `listen/${i / 50}.json`, fresh = !existsSync(join(CACHE, f)); await grab(api({ prop: 'revisions', rvprop: 'content', rvslots: 'main', titles: wanted.slice(i, i + 50).join('|') }), f); if (fresh) await pause(1100); }
    await kinds([...new Set(wanted.map(t => t.slice(15).replace(/ \([^()]*\)$/, '')))].sort());
  };
  // Set-Art (Core Booster, Structure Deck, Promo ...) steht in den Kategorien der Set-Seiten
  const kinds = async (sets: string[]) => {
    if (existsSync(join(CACHE, 'art.json'))) return;
    const out: Record<string, string[]> = {};
    for (let i = 0; i < sets.length; i += 50) for (let more: Record<string, string> = {}; ;) {
      const q = new URLSearchParams({ format: 'json', action: 'query', prop: 'categories', cllimit: '500', clshow: '!hidden', redirects: '1', titles: sets.slice(i, i + 50).join('|'), ...more });
      const r = await (await fetch(`https://yugipedia.com/api.php?${q}`, { headers: UA })).json(), from = new Map((r.query.redirects ?? []).map((x: any) => [x.to, x.from]));
      for (const p of Object.values<any>(r.query.pages)) for (const t of new Set<string>([p.title, from.get(p.title) as string ?? p.title])) (out[t] ??= []).push(...(p.categories ?? []).map((c: any) => c.title.slice(9)));
      await pause(1100);
      if (!(more = r.continue)) break;
    }
    writeFileSync(join(CACHE, 'art.json'), JSON.stringify(out));
  };
  const cards = async () => {
    for (const l of ['en', 'de', 'fr', 'it', 'pt']) await grab(`https://db.ygoprodeck.com/api/v7/cardinfo.php?misc=yes${l === 'en' ? '' : `&language=${l}`}`, `karten-${l}.json`);
    await grab('https://db.ygoprodeck.com/api/v7/cardsets.php', 'sets.json');
    const ids = JSON.parse(readFileSync(join(CACHE, 'karten-en.json'), 'utf8')).data.flatMap((c: { card_images: { id: number }[] }) => c.card_images.map(i => i.id)).filter((id: number) => !existsSync(join(CACHE, 'bild', `${id}.jpg`)));
    let n = 0;
    await each(ids, 14, async (id: number) => { await grab(`https://images.ygoprodeck.com/images/cards_small/${id}.jpg`, `bild/${id}.jpg`); if (++n % 2000 === 0) console.log('Bilder', n, 'von', ids.length); });
  };
  const tcg = async () => {
    const groups = JSON.parse((await grab('https://tcgcsv.com/tcgplayer/2/groups', 'tcg/gruppen.json'))!.toString()).results;
    await each(groups, 5, (g: any) => grab(`https://tcgcsv.com/tcgplayer/2/${g.groupId}/products`, `tcg/${g.groupId}.json`));
    await each(groups, 5, (g: any) => grab(`https://tcgcsv.com/tcgplayer/2/${g.groupId}/prices`, `tcg/${g.groupId}-preise.json`));
    console.log('TCGplayer fertig:', groups.length);
  };
  await Promise.all([lists(), cards(), tcg(),
    grab('https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_3.json', 'cardmarket.json'),
    grab('https://downloads.s3.cardmarket.com/productCatalog/priceGuide/price_guide_3.json', 'cardmarket-preise.json'),
    grab('https://github.com/iconmaster5326/YGOJSON/releases/download/v1/aggregate.zip', 'ygojson.zip')]);
}
if (import.meta.main) { await download(); console.log('Alles geladen.'); }
