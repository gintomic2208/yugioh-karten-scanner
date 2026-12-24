import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { samePrint, Store } from '../src/app/store.ts';
import { sortEntries } from '../src/core/sort.ts';
import type { Entry } from '../src/core/types.ts';

const entry = (id: string, eur: number | null, booster: string | null, at: string, number = '1/10'): Entry => ({
  id, createdAt: at, setDate: null, centering: null, card: { key: `k/${number}`, set: 's', id: '1', name: id, englishName: '', number, picture: '', language: 'de', setName: booster ?? 'Promo' },
  variant: { id: 'Rare|1st|', label: 'Rare, 1. Auflage', rarity: 'Rare', edition: '1st' }, edition: { booster, display: null, clear: !!booster, note: '' },
  valuation: eur === null ? null : { valueEur: eur } as Entry['valuation'],
});
const list = [entry('a', 5, 'Dschungel', '2026-01-02', '10/64'), entry('b', null, null, '2026-01-03'), entry('c', 100, 'Grundset', '2026-01-01'), entry('d', 20, 'Dschungel', '2026-01-04', '9/64')];
const order = (...a: [Parameters<typeof sortEntries>[1], boolean]) => sortEntries(list, ...a).map(e => e.id).join('');

test('Sortierung nach Wert, Edition und Datum in beide Richtungen', () => {
  assert.equal(order('wert', true), 'cdab'); assert.equal(order('wert', false), 'adcb', 'ohne Preis immer am Ende');
  assert.equal(order('edition', false), 'dacb', '9/64 vor 10/64, nicht zuordenbar am Ende'); assert.equal(order('edition', true), 'cadb');
  assert.equal(order('datum', true), 'dbac'); assert.equal(order('datum', false), 'cabd');
  assert.equal(list.map(e => e.id).join(''), 'abcd', 'Liste bleibt unverändert');
});

test('Sammlung übersteht den Neustart, mit eigenem Foto', async () => {
  const blob = (s: string) => new Blob([s]), photos = { photo: blob('foto'), card: blob('karte'), thumb: blob('klein') };
  let s = await Store.open();
  await s.add(list[0]!, photos); await s.add({ ...list[0]!, id: 'zweites' }, photos);
  await assert.rejects(s.add(list[0]!, photos), 'gleiche Kennung überschreibt nichts');
  s.close();
  s = await Store.open();
  assert.deepEqual(await s.get('a'), list[0]);
  assert.equal(await (await s.image('a', 'photo'))!.text(), 'foto');
  assert.equal(samePrint(await s.all(), list[0]!).length, 2); assert.equal(samePrint(await s.all(), list[2]!).length, 0);
  assert.equal((await s.update('a', { setDate: '1999-01-09' }))?.setDate, '1999-01-09');
  await s.remove('a');
  assert.equal(await s.get('a'), undefined); assert.equal(await s.image('a', 'photo'), undefined);
  assert.equal(await s.update('a', { setDate: null }), undefined, 'gelöschte Karte kommt nicht zurück');
  assert.equal((await s.all()).length, 1);
  s.close();
});
