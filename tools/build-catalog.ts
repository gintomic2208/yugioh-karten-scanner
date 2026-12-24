// Baut den Katalog aus den Rohdaten von tools/download.ts: Karten, Sets, alle Drucke mit Setnummer und die Zuordnung zu Cardmarket- und TCGplayer-Produkten.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { CACHE } from './download.ts';
import { codeKey } from '../src/core/catalog.ts';
import { rarityOf } from '../src/core/rarity.ts';

const json = (f: string) => JSON.parse(readFileSync(join(CACHE, f), 'utf8'));
const zip = (f: string) => JSON.parse(execFileSync(process.platform === 'win32' ? join(process.env['SystemRoot'] ?? 'C:/Windows', 'System32/tar.exe') : 'bsdtar', ['-xOf', 'ygojson.zip', f], { cwd: CACHE, maxBuffer: 1 << 29 }).toString('utf8'));
const fold = (s: string) => s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const TEXTS = ['de', 'fr', 'it', 'es', 'pt', 'ja'] as const;
const LANG: Record<string, string> = { EN: 'en', NA: 'en', EU: 'en', AE: 'en', DE: 'de', FR: 'fr', IT: 'it', SP: 'es', PT: 'pt', JP: 'ja' };
const days = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5;

// 1. Karten
type Card = { id: number; name: string; pictures: number[]; texts: Record<string, string>; ids: Set<number> };
const cards: Card[] = json('karten-en.json').data.map((c: any) => ({ id: c.id, name: c.name, pictures: c.card_images.map((i: any) => i.id), texts: {}, ids: new Set([c.id, ...c.card_images.map((i: any) => i.id)]) }));
const byId = new Map(cards.flatMap((c, i) => [...c.ids].map(id => [id, i] as const))), byName = new Map<string, number>();
cards.forEach((c, i) => { if (!byName.has(fold(c.name))) byName.set(fold(c.name), i); });
for (const c of json('karten-en.json').data) { const b = c.misc_info?.[0]?.beta_name; if (b && !byName.has(fold(b))) byName.set(fold(b), byId.get(c.id)!); }
for (const c of zip('cards.json')) {
  const i = (c.passwords ?? []).map((p: string) => byId.get(Number(p))).find((x: unknown) => x !== undefined) ?? byName.get(fold(c.text.en?.name ?? ''));
  if (i === undefined) continue;
  for (const l of TEXTS) if (c.text[l]?.name) cards[i]!.texts[l] ??= c.text[l].name;
  for (const p of c.passwords ?? []) cards[i]!.ids.add(Number(p));
}
for (const l of ['de', 'fr', 'it', 'pt']) for (const c of json(`karten-${l}.json`).data) { const i = byId.get(c.id); if (i !== undefined) cards[i]!.texts[l] = c.name; }
const cardOf = (name: string) => byName.get(fold(name.replace(/ \((card|Arkana|original|alternate password|Skilled [^)]*|OCG|TCG)\)$/, '')));

// 2. Sets und Drucke aus den Set-Listen
type Print = { set: number; card: number; code: string; region: string; rarities: string[] };
type Set_ = { name: string; names: Record<string, string>; dates: Record<string, string>; editions: Record<string, string[]>; kind: string; boxed: boolean };
const sets: Set_[] = [], setOf = new Map<string, number>(), prints = new Map<string, Print>(), kinds = json('art.json');
const kindOf = (name: string) => {
  const k = ((kinds[name] ?? []) as string[]).filter(x => !/clusions|Sets? /.test(x)).join('|');
  return /Core Boosters|Booster Packs|Duelist Packs|Hidden Arsenals|Gold Series|World Premiere Packs|Extra Packs|Collectors Packs|Deck-Build Packs|Star Packs/.test(k) ? 'booster'
    : /Decks/.test(k) ? 'deck' : /tins/i.test(k) ? 'tin' : /Tournament Packs|Turbo Packs|Champion Packs|Astral Packs/.test(k) ? 'turnier' : /promo|participation|Promos|Editions/i.test(k) ? 'promo' : '';
};
const setIndex = (name: string) => { let i = setOf.get(name); if (i === undefined) { setOf.set(name, i = sets.length); sets.push({ name, names: {}, dates: {}, editions: {}, kind: kindOf(name), boxed: false }); } return i; };
const addPrint = (p: Print) => { const k = `${p.set}|${p.region}|${p.code}|${p.card}`, old = prints.get(k); if (old) old.rarities = [...new Set([...old.rarities, ...p.rarities])]; else prints.set(k, p); };
let skipped = 0;
for (const f of readdirSync(join(CACHE, 'listen')).filter(f => /^\d+\.json$/.test(f))) for (const p of Object.values<any>(json(`listen/${f}`).query.pages)) {
  const t = /^Set Card Lists:(.*) \((?:TCG|OCG)-(\w+)\)$/.exec(p.title), text: string | undefined = p.revisions?.[0]?.slots.main['*'];
  if (!t || !text) continue;
  for (const [, head, body] of text.matchAll(/\{\{[Ss]et list\s*\|([^\n]*)\n([\s\S]*?)\n?\}\}/g)) {
    const standard = /rarities=([^|]*)/.exec(head!)?.[1] ?? '';
    for (const line of body!.split('\n')) {
      const [code = '', name = '', rarity = ''] = line.split('//')[0]!.split(';').map(x => x.trim());
      if (!name || code.startsWith('RD/')) continue;
      const card = cardOf(name);
      if (card === undefined) { skipped++; continue; }
      addPrint({ set: setIndex(t[1]!), card, code, region: t[2]!, rarities: (rarity || standard).split(',').flatMap(r => rarityOf(r) ?? []) });
    }
  }
}
for (const s of zip('sets.json')) {
  const i = setOf.get(s.externalIDs.yugipedia?.name);
  if (i === undefined) continue;
  Object.assign(sets[i]!.names, s.name);
  for (const [r, l] of Object.entries<any>(s.locales ?? {})) { const R = r.toUpperCase(); if (l.date) sets[i]!.dates[R] = l.date; if (l.editions?.length) sets[i]!.editions[R] = l.editions; }
  if (s.contents.some((c: any) => c.packsPerBox)) { sets[i]!.boxed = true; sets[i]!.kind ||= 'booster'; }
}

// 3. TCGplayer: genau über Nummer und Seltenheit. Was in den Listen fehlt, kommt von hier dazu
type Tcg = { group: number; product: number; rarity: string; price: number };
const tcg = new Map<string, Tcg[]>(), groups = new Map<number, any>(json('tcg/gruppen.json').results.map((g: any) => [g.groupId, g]));
const known = new Set([...prints.values()].map(p => codeKey(p.code)));
for (const [id, g] of groups) {
  const price = new Map<number, number>();
  for (const p of json(`tcg/${id}-preise.json`).results) if (p.marketPrice > 0) price.set(p.productId, Math.min(p.marketPrice, price.get(p.productId) ?? Infinity));
  for (const p of json(`tcg/${id}.json`).results) {
    const e = Object.fromEntries(p.extendedData.map((x: any) => [x.name, x.value])), rarity = rarityOf(String(e.Rarity ?? '')) ?? '', code = String(e.Number ?? '').trim();
    if (!/^[A-Z0-9]+-[A-Z]*\d+$/i.test(code)) continue;
    const k = codeKey(code), l = tcg.get(k) ?? []; l.push({ group: id, product: p.productId, rarity, price: price.get(p.productId) ?? 0 }); tcg.set(k, l);
    if (known.has(k)) continue;
    const card = cardOf(p.name.replace(/ \([^)]*\)/g, ''));
    if (card === undefined) continue;
    const set = setIndex(g.name); sets[set]!.dates['EN'] ??= g.publishedOn.slice(0, 10);
    addPrint({ set, card, code, region: 'EN', rarities: rarity ? [rarity] : [] });
  }
}
const groupFor = (set: Set_, group: number) => { const g = groups.get(group)!, d = set.dates['NA'] ?? set.dates['EN'] ?? set.dates['DE']; return (fold(g.name) === fold(set.name) ? 1e6 : 0) - (d ? days(d, g.publishedOn) : 5000); };

// 4. Cardmarket nennt weder Set noch Seltenheit: Erweiterungen werden über ihre Kartenliste und das Datum erkannt
const trend = new Map<number, number>(json('cardmarket-preise.json').priceGuides.map((p: any) => [p.idProduct, p.trend ?? 0]));
const expansions = new Map<number, { date: string; cards: Map<number, number[]> }>(), holding = new Map<number, Set<number>>();
for (const p of json('cardmarket.json').products) {
  const card = cardOf(p.name), e = expansions.get(p.idExpansion) ?? { date: p.dateAdded.slice(0, 10), cards: new Map() }; expansions.set(p.idExpansion, e);
  if (card === undefined) continue;
  const l = e.cards.get(card) ?? []; l.push(p.idProduct); e.cards.set(card, l.sort((a: number, b: number) => a - b));
  (holding.get(card) ?? holding.set(card, new Set()).get(card)!).add(p.idExpansion);
}
const lists = new Map<string, Map<number, Print>>(); // "Set|TCG" bzw. "Set|JP" -> Karte -> maßgeblicher Druck
for (const region of ['EN', 'NA', 'EU', 'AE', 'DE', 'FR', 'IT', 'SP', 'PT', 'JP']) for (const p of prints.values()) if (p.region === region) {
  const k = `${p.set}|${region === 'JP' ? 'JP' : 'TCG'}`, m = lists.get(k) ?? new Map<number, Print>(); lists.set(k, m);
  if (!m.has(p.card)) m.set(p.card, p);
}
const BULK = '2007-01-01', taken = new Set<number>(), expansionOf = new Map<string, number>();
for (const side of ['TCG', 'JP']) for (const [k, list] of [...lists].filter(([k]) => k.endsWith(side))) {
  const set = sets[Number(k.split('|')[0])]!, released = side === 'JP' ? set.dates['JP'] : ['EN', 'NA', 'EU', 'DE', 'FR'].flatMap(r => set.dates[r] ?? []).sort()[0];
  const all = new Set([...list.keys()].flatMap(c => [...holding.get(c) ?? []])), fits: { e: number; j: number }[] = [];
  for (const e of all) {
    if (side === 'JP' && taken.has(e)) continue;
    const x = expansions.get(e)!.cards; let both = 0; for (const c of list.keys()) if (x.has(c)) both++;
    const j = both / (list.size + x.size - both); if (j >= 0.6) fits.push({ e, j });
  }
  // Alte Sets wurden bei Cardmarket gesammelt mit demselben Datum angelegt, neue rund um ihr Erscheinen
  const inTime = fits.filter(f => { const d = expansions.get(f.e)!.date; return released && (released < '2015-06' ? d === BULK : days(released, d) < 150); }).sort((a, b) => b.j - a.j);
  const pick = inTime.length && (inTime.length === 1 || inTime[0]!.j - inTime[1]!.j > 0.05) ? inTime[0] : !inTime.length && fits.length === 1 && fits[0]!.j >= 0.95 && list.size > 5 ? fits[0] : undefined;
  if (pick) { expansionOf.set(k, pick.e); if (side === 'TCG') taken.add(pick.e); }
}

// Stützstellen in der Preisdatei, damit die App nur kleine Ausschnitte laden muss
const anchors = [...readFileSync(join(CACHE, 'cardmarket-preise.json'), 'latin1').matchAll(/\{"idProduct":(\d+)/g)].filter((_, i) => i % 400 === 0).map(m => [Number(m[1]), m.index]);

// 5. Je Set und Karte: Cardmarket-Produkt je Seltenheit
type Market = { cm?: Record<string, number>; how?: 'reihenfolge' | 'preis'; open?: number[] };
const markets: Record<string, Market> = {}, stat = { genau: 0, reihenfolge: 0, preis: 0, offen: 0, ohne: 0 };
const open: Record<string, string[]> = {};
const tcgPrice = (code: string, rarity: string, set: Set_) => (tcg.get(codeKey(code)) ?? []).filter(t => t.rarity === rarity && t.price > 0).sort((a, b) => groupFor(set, b.group) - groupFor(set, a.group))[0]?.price ?? 0;
for (const [k, list] of lists) {
  const e = expansionOf.get(k), set = sets[Number(k.split('|')[0])]!;
  if (e === undefined) { stat.ohne += list.size; continue; }
  const x = expansions.get(e)!.cards, multi = [...list.values()].filter(p => p.rarities.length > 1 && x.get(p.card)?.length === p.rarities.length);
  // Cardmarket legt Seltenheiten meist blockweise an. Ob die Reihenfolge stimmt, zeigt der Vergleich mit den TCGplayer-Preisen je Set
  let same = 0, pairs = 0;
  for (const p of multi) for (let i = 1; i < p.rarities.length; i++) {
    const a = tcgPrice(p.code, p.rarities[i - 1]!, set), b = tcgPrice(p.code, p.rarities[i]!, set), ids = x.get(p.card)!, c = trend.get(ids[i - 1]!) ?? 0, d = trend.get(ids[i]!) ?? 0;
    if (!a || !b || !c || !d || Math.max(a / b, b / a) < 2.5 || Math.max(c / d, d / c) < 2) continue;
    pairs++; if (a > b === c > d) same++;
  }
  const share = pairs >= 8 ? same / pairs : 0.5, order = share >= 0.9 ? 1 : share <= 0.1 ? -1 : 0;
  if (process.env['LOG'] && multi.length > 10) console.log(set.name, k.split('|')[1], 'gleich', same, 'von', pairs);
  for (const p of list.values()) {
    const ids = x.get(p.card), key = `${k}|${p.card}`;
    if (!ids) { stat.ohne++; continue; }
    if (ids.length === 1 && p.rarities.length <= 1) { markets[key] = { cm: { [p.rarities[0] ?? '']: ids[0]! } }; stat.genau++; continue; }
    if (ids.length === p.rarities.length) {
      if (order) { markets[key] = { cm: Object.fromEntries(p.rarities.map((r, i) => [r, ids.at(order > 0 ? i : -1 - i)!])), how: 'reihenfolge' }; stat.reihenfolge++; continue; }
      const a = p.rarities.map(r => ({ r, v: tcgPrice(p.code, r, set) })).sort((m, n) => m.v - n.v), b = ids.map(i => ({ i, v: trend.get(i) ?? 0 })).sort((m, n) => m.v - n.v);
      const apart = (l: { v: number }[]) => l.every((o, i) => o.v > 0 && (!i || o.v / l[i - 1]!.v >= 2.5));
      if (apart(a) && apart(b)) { markets[key] = { cm: Object.fromEntries(a.map((o, i) => [o.r, b[i]!.i])), how: 'preis' }; stat.preis++; continue; }
    }
    markets[key] = { open: ids }; stat.offen++; if (process.env['LOG']) (open[`${set.name} ${k.split('|')[1]}`] ??= []).push(`${p.rarities.length}:${ids.length}`);
  }
}

if (process.env['LOG']) for (const [n, l] of Object.entries(open).sort((a, b) => b[1].length - a[1].length).slice(0, 45)) console.log('offen', n, l.length, l.slice(0, 5).join(' '));

// 6. Schreiben
const rarities = [...new Set([...prints.values()].flatMap(p => p.rarities))], DIR = join(import.meta.dirname, '..', 'assets', 'index');
const rows = [...prints.values()].map(p => {
  const set = sets[p.set]!, main = LANG[p.region] === 'en' ? p : lists.get(`${p.set}|TCG`)?.get(p.card), codes = p.region === 'JP' || !main ? [] : tcg.get(codeKey(main.code)) ?? [];
  const products = p.rarities.map(r => { const t = codes.filter(t => t.rarity === r).sort((a, b) => groupFor(set, b.group) - groupFor(set, a.group))[0]; return t ? [t.group, t.product] : 0; });
  return [p.set, p.card, p.code, p.region, p.rarities.map(r => rarities.indexOf(r)), products.some(Boolean) ? products : 0];
});
mkdirSync(DIR, { recursive: true });
writeFileSync(join(DIR, 'catalog.json'), JSON.stringify({
  built: new Date().toISOString(), rarities,
  cards: cards.map(c => [c.id, c.name, TEXTS.map(l => c.texts[l] ?? ''), c.pictures, [...c.ids].filter(i => i !== c.id && !c.pictures.includes(i))]),
  sets: sets.map(s => ({ name: s.name, names: Object.fromEntries(Object.entries(s.names).filter(([l, n]) => ['de', 'fr', 'it', 'es', 'pt', 'ja'].includes(l) && n !== s.name)), dates: s.dates, editions: s.editions, kind: s.kind, boxed: s.boxed })),
  prints: rows, markets, anchors,
}));
console.log(cards.length, 'Karten,', sets.length, 'Sets,', rows.length, 'Drucke,', skipped, 'Zeilen ohne bekannte Karte (Token, Tippkarten, Rush Duel)');
console.log('TCGplayer zugeordnet:', rows.filter(r => r[5]).length, ' Cardmarket-Erweiterungen:', expansionOf.size, JSON.stringify(stat));
