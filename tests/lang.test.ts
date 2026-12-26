import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { toEdition, toVariant } from '../src/core/details.ts';
import { valuate } from '../src/core/prices.ts';
import { getJson } from '../src/core/remote.ts';
import type { CardRef, SetInfo } from '../src/core/types.ts';
import { de, type Texts } from '../src/lang/de.ts';
import { ALL, languageName, localUrl, say, setUi, t, type Ui } from '../src/lang/index.ts';
import { RARITY } from '../src/lang/rarity.ts';
import { RARITY_HINT, rarityOf } from '../src/core/rarity.ts';
import { namesOf } from '../tools/names.ts';

const others = ['en', 'es', 'fr', 'ja'] as const;
afterEach(() => setUi('de'));

test('Jede Sprache hat alle Texte mit denselben Platzhaltern', () => {
  const holes = (s: string) => [...s.matchAll(/\{\w+\}/g)].map(m => m[0]).sort().join();
  for (const l of others) for (const k of Object.keys(de) as (keyof Texts)[]) { assert.ok(ALL[l][k].trim(), `${l}.${k}`); assert.equal(holes(ALL[l][k]), holes(de[k]), `${l}.${k}`); }
});

test('Gespeicherte deutsche Texte werden beim Anzeigen vollständig übersetzt', async () => {
  const card = { language: 'de', name: 'X', englishName: 'X', number: 'LOB-DE001' } as CardRef;
  const guide = { idProduct: 5, trend: 3, avg1: 2, avg7: 3, avg30: 4, low: 1 }, base = { card, variant: toVariant('Ultra Rare', '1st'), usdPerEur: 1, now: '2026-01-01', stale: false, english: false, product: 5, how: 'preis' as const, open: [], guides: [guide], guideDay: '2026-01-01', tcg: [{ productId: 7, marketPrice: 9, lowPrice: 8, subTypeName: '1st Edition' }], tcgProduct: 7, tcgDay: '2026-01-01' };
  const texts = [toVariant('Ultra Rare', '1st').label, toVariant('Secret Rare', 'limited').label, ...Object.values(RARITY_HINT)];
  for (const v of [valuate(base), valuate({ ...base, product: null, open: [5, 6] }), valuate({ ...base, guides: [], tcg: [], tcgProduct: null, product: null })])
    texts.push(...[v.raw, v.lastSaleRaw].flatMap(s => [s.missing ?? '', s.price?.label ?? '', s.price?.note ?? '']), ...v.more.flatMap(p => [p.label, p.note ?? '']));
  for (const kind of ['booster', 'deck', 'tin', 'turnier', 'promo', ''] as const) for (const boxed of [true, false]) { const e = toEdition({ name: 'Metal Raiders', kind, boxed } as SetInfo); texts.push(e.booster ?? '', e.display ?? '', e.note); }
  const store = { cacheGet: async () => undefined, cacheSet: async () => {} };
  for (const [i, status] of [429, 403, 500].entries()) await getJson(store, `https://x/${i}`, { maxAgeMs: 0, source: 'Cardmarket', fetcher: async () => new Response('', { status, headers: { 'retry-after': '120' } }) }).catch((e: Error) => texts.push(e.message, `${e.message}\n${de.prices_kept}`));
  assert.ok(texts.filter(Boolean).length > 60);
  // Wörter, die nur im Deutschen vorkommen
  for (const l of others) { setUi(l); for (const x of texts) assert.doesNotMatch(say(x), /[äöß„]|\b(der|die|das|und|nicht|Karte|Auflage|Fassung|Preis|Trendpreis|Verkauf|glänzt|aus|bereits)\b/, `${l}: ${x}`); }
});

test('Auflage, Seltenheit, Setname und Links in der gewählten Sprache', () => {
  setUi('ja'); assert.equal(say('Ultra Rare, 1. Auflage'), 'ウルトラレア, 1st Edition'); assert.equal(say('Booster „Rare, 1 Karte“'), 'パック「Rare, 1 Karte」', 'Setnamen bleiben unverändert'); assert.equal(languageName('de'), 'ドイツ語');
  assert.match(localUrl('https://www.cardmarket.com/de/YuGiOh'), /\.com\/en\//);
  setUi('fr'); assert.equal(say('Secret Rare, 1. Auflage'), 'Secrète Rare, 1ère Édition'); assert.equal(languageName('ja'), 'Japonais'); assert.match(localUrl('https://www.ebay.de/sch/'), /ebay\.fr/);
  setUi('es'); assert.equal(say('Rare, Unlimitiert'), 'Rara, Ilimitada'); assert.equal(t('many_cards', { n: 3 }), '3 cartas');
  for (const [l, map] of Object.entries(RARITY) as [Ui, Record<string, string>][]) for (const r of Object.keys(map)) assert.equal(rarityOf(r), r, `${l}: ${r} kommt im Katalog so nicht vor`);
});

test('Offizielle Namen aus einer Yugipedia-Seite', () => {
  assert.deepEqual(namesOf("{{CardTable2\n| fr_name = Dragon Blanc\n| de_name =\n| ja_name = {{Ruby|青眼|ブルーアイズ}}の{{Ruby|白龍|ホワイト・ドラゴン}}\n| es_name = [[Dragón]]\n}}"), { fr: 'Dragon Blanc', ja: '青眼の白龍' });
});
