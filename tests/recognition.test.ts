import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Catalog, looseKey, SCALE, type CatalogData } from '../src/core/catalog.ts';
import { getDetails, toEdition } from '../src/core/details.ts';
import { homography, type Image, type Quad } from '../src/core/image.ts';
import { cardShapes } from '../src/core/locate.ts';
import { DIM } from '../src/core/models.ts';
import { detectLanguage } from '../src/core/ocr.ts';
import { photoIssues } from '../src/core/quality.ts';
import { rarityOf } from '../src/core/rarity.ts';
import { passcodes, rank, readEdition, score } from '../src/core/recognize.ts';

const set = (name: string, more = {}) => ({ name, names: { de: name + ' DE' }, dates: { EN: '2002-03-08', DE: '2003-01-01' }, editions: { DE: ['1st', 'unlimited'] }, kind: 'booster' as const, boxed: true, ...more });
const data: CatalogData = {
  built: '2026-12-24', rarities: ['Common', 'Ultra Rare', 'Secret Rare'],
  cards: [[46986414, 'Dark Magician', ['Dunkler Magier', '', '', '', '', 'ブラック・マジシャン'], [46986414, 46986415], [36996508]], [89631139, 'Blue-Eyes White Dragon', ['Blauäugiger w. Drache', '', '', '', '', ''], [89631139], []], [30208479, 'Magician of Black Chaos', ['Magier des Schwarzen Chaos', '', '', '', '', ''], [30208479], []]],
  sets: [set('Legend of Blue Eyes'), set('Legend of Blue Eyes (25th)', { kind: 'promo', boxed: false, editions: {} })],
  prints: [[0, 0, 'LOB-005', 'NA', [1], [[330, 11]]], [0, 0, 'LOB-DE005', 'DE', [1], [[330, 11]]], [1, 0, 'LOB-DE005', 'DE', [1, 2], 0], [0, 1, 'LOB-DE001', 'DE', [1], 0], [0, 2, 'LOB-DE099', 'DE', [], 0]],
  markets: { '0|TCG|0': { cm: { 'Ultra Rare': 77 } }, '1|TCG|0': { open: [5, 6] } },
};
const catalog = new Catalog(data), key = 'Legend of Blue Eyes|DE|LOB-DE005|46986414';

test('Setnummern werden trotz verwechselter Zeichen gefunden', () => {
  assert.equal(looseKey('LOB-DE005'), looseKey('L0B DEOO5'));
  assert.deepEqual(catalog.codesIn('* LOB-DE001').map(c => [catalog.cardOf(c.row), c.exact]), [[1, true]]);
  assert.deepEqual(catalog.codesIn('L0B-DEO01').map(c => [catalog.cardOf(c.row), c.exact]), [[1, false]]);
  assert.equal(catalog.codesIn('LOB-DE005').length, 2, 'gleiche Nummer in zwei Sets bleibt mehrdeutig');
  assert.deepEqual(catalog.codesIn('ATK/2500 DEF/2100'), []);
});

test('Kartencode und Auflage', () => {
  assert.deepEqual(passcodes(['46986414 1. Auflage', '©1996 KAZUKI TAKAHASHI', '4698O4I4']), [46986414, 46980414]);
  assert.equal(catalog.withPasscode(36996508), 0, 'anderes Motiv, gleiche Karte');
  assert.equal(readEdition('12508268 1ª Edición'), '1st'); assert.equal(readEdition('1. Auflage'), '1st'); assert.equal(readEdition('1st Edition'), '1st'); assert.equal(readEdition('LIMITIERTE AUFLAGE'), 'limited');
  assert.equal(readEdition('©1996 KAZUKI TAKAHASHI'), null);
});

test('Sicher nur mit zwei Belegen und Abstand', () => {
  const e = { similarity: 0.7, code: 1, passcode: false, name: false };
  assert.equal(rank([score(0, e), score(1, { ...e, similarity: 0.2, code: 0 })]).sure, true);
  assert.equal(rank([score(0, { ...e, code: 0 })]).sure, false, 'Bild allein reicht nicht');
  assert.equal(rank([score(0, e), score(1, e)]).sure, false, 'Gleichstand');
  assert.equal(rank([score(0, { ...e, similarity: 0.1 })]).sure, false, 'Nummer passt, Bild gar nicht');
  assert.equal(rank([]).sure, false);
});

test('Katalog: Namen, Sprachen, Suche und Bildvergleich', () => {
  assert.deepEqual([...catalog.namesIn('MAGIER DES SCHWARZEN CHAOS')], [2]); assert.deepEqual([...catalog.namesIn('ブラック・マジシャン')], [0]);
  const c = catalog.get(key)!;
  assert.equal(c.name, 'Dunkler Magier'); assert.equal(c.setName, 'Legend of Blue Eyes DE'); assert.equal(c.key, key);
  assert.equal(catalog.inLanguage(c, 'en')?.number, 'LOB-005'); assert.deepEqual(catalog.languages(c), ['de', 'en']);
  assert.deepEqual(catalog.search('lob-de001').map(x => x.englishName), ['Blue-Eyes White Dragon']);
  assert.equal(catalog.search('dunkler magier lob').length, 3); assert.equal(catalog.search('dark magician', 'de').length, 2); assert.equal(catalog.search('dark magician', undefined, 'en')[0]?.language, 'en'); assert.deepEqual(catalog.search('gibtsnicht'), []);
  const v = new Int8Array(4 * DIM); [1, 2, 3, 4].forEach((d, row) => { v[row * DIM + d] = 100; });
  catalog.setVectors([46986414, 46986415, 89631139, 30208479], v);
  const q = new Float32Array(DIM); q[2] = 100 / SCALE;
  const s = catalog.similarities(q);
  assert.deepEqual([...catalog.nearest(s, 1)], [0]); assert.equal(catalog.bestPicture(0, s).picture, 46986415, 'zweites Motiv');
});

test('Seltenheiten, Auflagen und Herkunft', () => {
  assert.equal(rarityOf('QCScR'), 'Quarter Century Secret Rare'); assert.equal(rarityOf('PLatinum Secret Rare'), 'Platinum Secret Rare'); assert.equal(rarityOf('Common / Short Print'), 'Common'); assert.equal(rarityOf('New'), null);
  const d = getDetails(catalog, catalog.get(key)!);
  assert.deepEqual(d.rarities.map(r => r.id), ['Ultra Rare']); assert.deepEqual(d.editions.map(e => e.id), ['1st', 'unlimited']); assert.equal(d.setDate, '2003-01-01'); assert.match(d.edition.display!, /Legend of Blue Eyes DE/);
  const other = getDetails(catalog, catalog.get(key.replace('Eyes|', 'Eyes (25th)|'))!);
  assert.equal(other.edition.booster, null); assert.equal(other.edition.clear, false); assert.deepEqual(other.versions, [5, 6]); assert.equal(other.editions.length, 3);
  assert.equal(toEdition(set('X', { boxed: false })).display, null, 'Display nur, wenn belegt');
});

test('Sprache aus dem Kartentext', () => {
  assert.equal(detectLanguage('Du kannst diese Karte von deiner Hand als Spezialbeschwörung beschwören')?.language, 'de');
  assert.equal(detectLanguage('You can Special Summon this card from your hand')?.language, 'en'); assert.equal(detectLanguage('ATK/2500'), null);
});

test('Kartenfinder trifft die Ecken einer schrägen Karte', () => {
  const width = 900, height = 1200, quad: Quad = [[210, 190], [690, 220], [720, 930], [180, 900]], img: Image = { data: new Uint8Array(width * height * 3), width, height }, h = homography(quad, [[0, 0], [590, 0], [590, 860], [0, 860]]);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const w = h[6]! * x + h[7]! * y + 1, u = (h[0]! * x + h[1]! * y + h[2]!) / w, v = (h[3]! * x + h[4]! * y + h[5]!) / w, on = u >= 0 && v >= 0 && u < 590 && v < 860, art = u > 70 && u < 520 && v > 160 && v < 610;
    const c = !on ? [70, 90, 80] : art ? [40, 60, 160] : [190, 130, 70]; c.forEach((k, n) => { (img.data as Uint8Array)[(y * width + x) * 3 + n] = k; });
  }
  const best = cardShapes(img)[0]!.quad;
  best.forEach(([x, y], n) => assert.ok(Math.hypot(x - quad[n]![0], y - quad[n]![1]) < 14, `Ecke ${n}: ${x},${y}`));
  assert.deepEqual(cardShapes({ data: new Uint8Array(300 * 400 * 3).fill(90), width: 300, height: 400 }), [], 'leeres Bild');
});

test('Schlechte Fotos bekommen einen Hinweis', () => {
  const img = { width: 1000, height: 1400 }, quad = [[100, 100], [900, 100], [900, 1266], [100, 1266]] as [number, number][] as never, ok = { sharpness: 50, glare: 0 };
  const codes = (q: never, c = ok, n = 1) => photoIssues(img, q, c, n).map(i => i.code);
  assert.deepEqual(codes(quad), []);
  assert.deepEqual(codes(quad, { sharpness: 2, glare: 0.2 }, 2), ['unscharf', 'spiegelung', 'mehrere']);
  assert.ok(codes([[0, 100], [800, 100], [800, 1266], [0, 1266]] as never).includes('angeschnitten'));
  assert.ok(codes([[200, 100], [800, 100], [900, 1266], [100, 1266]] as never).includes('schraeg'));
  assert.ok(codes([[400, 400], [600, 400], [600, 690], [400, 690]] as never).includes('zu-klein'));
});
