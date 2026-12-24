import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Catalog } from '../src/core/catalog.ts';
import { toVariant } from '../src/core/details.ts';
import { getGuides, getValuation, GUIDE, sellPage, valuate } from '../src/core/prices.ts';
import { AppError, getJson, type Cache } from '../src/core/remote.ts';
import type { CardRef, Language } from '../src/core/types.ts';

const card = (language: Language): CardRef => ({ key: 'k', set: 'S', id: '46986414', name: 'Dunkler Magier', englishName: 'Dark Magician', number: 'LOB-DE005', picture: '', language, setName: 'S' });
const variant = toVariant('Ultra Rare', '1st'), guide = { idProduct: 77, trend: 60, avg1: 55, avg7: 58, avg30: 61, low: 9 };
const tcg = [{ productId: 11, subTypeName: '1st Edition', marketPrice: 500, lowPrice: 300 }, { productId: 11, subTypeName: 'Unlimited', marketPrice: 100, lowPrice: 50 }];
const base = { variant, usdPerEur: 1.25, now: '2026-12-24T10:00:00Z', stale: false, english: false, product: 77, open: [], guides: [guide], guideDay: '2026-12-23', tcg, tcgProduct: 11, tcgDay: '2026-12-24' };

test('Marktdurchschnitt, Verkauf und Angebot werden getrennt', () => {
  const v = valuate({ ...base, card: card('de') });
  assert.equal(v.raw.price?.kind, 'durchschnitt'); assert.equal(v.raw.price?.amount, 60); assert.equal(v.raw.price?.date, '2026-12-23'); assert.equal(v.valueEur, 60);
  assert.equal(v.lastSaleRaw.price?.kind, 'verkauf'); assert.equal(v.lastSaleRaw.price?.amount, 55); assert.equal(v.more.find(p => p.amount === 9)?.kind, 'angebot');
  const us = v.more.find(p => p.source === 'TCGplayer')!;
  assert.equal(us.amount, 500, 'richtige Auflage'); assert.equal(us.eur, 400); assert.match(us.note!, /englischen Ausgabe/);
});

test('Fehlende Preise bleiben leer und werden nicht ersetzt', () => {
  const v = valuate({ ...base, card: card('de'), product: null, guides: [] });
  assert.equal(v.raw.price, null, 'US-Preis ist kein Wert einer deutschen Karte'); assert.equal(v.valueEur, null); assert.ok(v.raw.missing && v.lastSaleRaw.missing);
  assert.equal(valuate({ ...base, card: card('en'), english: true, product: null, guides: [] }).raw.price?.eur, 400);
  assert.equal(valuate({ ...base, card: card('en'), english: true, product: null, guides: [], variant: toVariant('Ultra Rare', 'limited') }).raw.price, null, 'Auflage ohne Preis');
  assert.equal(valuate({ ...base, card: card('de'), guides: [{ idProduct: 77, trend: 0, avg1: null }] }).raw.price, null);
  assert.equal(valuate({ ...base, card: card('en'), english: true, usdPerEur: null, product: null, guides: [] }).raw.price?.eur, null, 'ohne Kurs keine Umrechnung');
});

test('Mehrere Cardmarket-Fassungen werden gezeigt, aber nicht als Wert ausgegeben', () => {
  const v = valuate({ ...base, card: card('de'), product: null, open: [77, 78], guides: [guide, { idProduct: 78, trend: 3 }] });
  assert.equal(v.raw.price, null); assert.match(v.raw.missing!, /2 Fassungen/); assert.deepEqual(v.more.filter(p => /Fassung/.test(p.label)).map(p => p.amount), [60, 3]);
});

test('Der Verkaufslink führt zur richtigen Karte und Sprache', () => {
  assert.deepEqual(sellPage(card('de'), valuate({ ...base, card: card('de') })), { url: 'https://www.cardmarket.com/de/YuGiOh/Products?idProduct=77&language=3', exact: true });
  assert.match(sellPage(card('ja'), valuate({ ...base, card: card('ja') })).url, /language=7$/);
  assert.match(sellPage(card('de'), null).url, /YuGiOh\/Products\/Search\?searchString=Dark\+Magician$/);
});

const memory = (): Cache => { const m = new Map<string, { body: string; at: string }>(); return { cacheGet: async u => m.get(u), cacheSet: async (u, body, at) => { m.set(u, { body, at }); } }; };
const answer = (status: number, body: unknown = {}, headers = {}) => (async () => new Response(JSON.stringify(body), { status, headers })) as typeof fetch;
const down = (async () => { throw new TypeError('offline'); }) as typeof fetch;

/** Nachgebaute Preisdatei, aus der wie bei Cardmarket nur Ausschnitte geliefert werden. */
const file = `{"version":1,"createdAt":"2026-12-23T02:43:53+0100","priceGuides":[${Array.from({ length: 8000 }, (_, i) => JSON.stringify({ idProduct: 1000 + i * 3, idCategory: 5, avg: 1.5, low: 0.1, trend: i, avg1: 2, 'trend-foil': null })).join()}]}`;
const asked: string[] = [];
const slice = (async (_: string, o: RequestInit) => {
  const [a, b] = new Headers(o.headers).get('range')!.slice(6).split('-').map(Number) as [number, number], text = file.slice(a, b + 1); asked.push(`${a}`);
  // Android wertet Ausschnitte, die mit „{“ beginnen, als ein JSON-Objekt
  return new Response(text.startsWith('{"idProduct"') ? text.slice(0, text.indexOf('}') + 1) : text, { status: 206, headers: { 'content-range': `bytes ${a}-${b}/${file.length}` } });
}) as typeof fetch;

test('Einzelne Preise aus der großen Datei, auch mit veralteten Stützstellen', async () => {
  const at = (i: number) => file.indexOf(`{"idProduct":${1000 + i * 3},`), store = memory();
  for (const anchors of [[], [[1000, at(0)], [1000 + 3 * 4000, at(4000)]], [[1000, 0], [1000 + 3 * 6000, at(3000)]]] as [number, number][][]) {
    for (const i of [0, 17, 3999, 4000, 7999]) {
      const r = await getGuides({ store: memory(), catalog: { anchors } as Catalog, fetcher: slice }, [1000 + i * 3], 0);
      assert.equal(r.guides[0]?.trend, i, `Produkt ${i} mit ${anchors.length} Stützstellen`); assert.equal(r.day, '2026-12-23');
    }
  }
  const source = { store, catalog: { anchors: [] } as never as Catalog, fetcher: slice };
  assert.deepEqual((await getGuides(source, [1001], 0)).guides, [], 'unbekanntes Produkt');
  await getGuides(source, [1000, 1003], 0); const n = asked.length;
  assert.equal((await getGuides(source, [1000, 1003], 1e9)).guides.length, 2); assert.equal(asked.length, n, 'aus dem Zwischenspeicher');
  const old = await getGuides({ ...source, fetcher: down }, [1000], 0); assert.equal(old.stale, true); assert.equal(old.guides.length, 1);
  await assert.rejects(getGuides({ ...source, fetcher: down }, [1006], 0), (e: AppError) => e.code === 'offline');
});

test('Ganz ohne Netz kommt ein Fehler statt „nicht verfügbar“', async () => {
  const catalog = { anchors: [], print: () => ({ rarities: ['Ultra Rare'], tcg: { 'Ultra Rare': [330, 11] }, region: 'DE', market: { cm: { 'Ultra Rare': 1003 } } }) } as never as Catalog;
  await assert.rejects(getValuation({ store: memory(), catalog, fetcher: down }, card('de'), variant), /nicht erreichbar/);
  const some = (async (u: string, o: RequestInit) => u === GUIDE ? slice(u, o) : u.includes('tcgcsv') ? new Response('', { status: 500 }) : new Response(JSON.stringify({ rate: 1.1 }))) as typeof fetch;
  const v = await getValuation({ store: memory(), catalog, fetcher: some }, card('de'), variant);
  assert.equal(v.raw.price?.amount, 1); assert.match(v.cardmarketUrl!, /idProduct=1003$/);
});

test('Offline und Limit: alte Daten gelten weiter, aber markiert', async () => {
  const store = memory(), o = { maxAgeMs: 0, source: 'Quelle' };
  await assert.rejects(getJson(store, 'u', { ...o, fetcher: down }), (e: AppError) => e.code === 'offline');
  await assert.rejects(getJson(store, 'u', { ...o, fetcher: answer(429, {}, { 'retry-after': '7200' }) }), /2 Stunden/);
  assert.deepEqual((await getJson(store, 'u', { ...o, fetcher: answer(200, { a: 1 }) })).data, { a: 1 });
  for (const fetcher of [down, answer(429), answer(500)]) { const r = await getJson(store, 'u', { ...o, fetcher }); assert.equal(r.stale, true); assert.deepEqual(r.data, { a: 1 }); }
  assert.equal((await getJson(store, 'neu', { ...o, fetcher: answer(404) })).data, null);
});
