import { DIM } from './models.ts';
import { LANGUAGES, type CardRef, type Language, type SetInfo } from './types.ts';

/** Faktor, mit dem die Fingerabdrücke als int8 abgelegt sind. */
export const SCALE = 508;
const REGION: Record<string, Language> = { EN: 'en', NA: 'en', EU: 'en', AE: 'en', DE: 'de', FR: 'fr', IT: 'it', SP: 'es', PT: 'pt', JP: 'ja' };
const TEXTS = ['de', 'fr', 'it', 'es', 'pt', 'ja'] as const; // Reihenfolge der Namen in catalog.json

export const fold = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const squash = (s: string) => fold(s).replace(/ /g, '');
/** „lob-de 001“ und „LOB-DE001“ werden gleich. */
export const codeKey = (s: string) => s.toUpperCase().replace(/[^A-Z0-9-]/g, '');
const ALIKE: Record<string, string> = { O: '0', Q: '0', D: '0', I: '1', L: '1', Z: '2', S: '5', G: '6', B: '8' };
/** Nummer ohne Bindestrich, in der Zeichen gleich sind, die auf Fotos leicht verwechselt werden. */
export const looseKey = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/[OQDILZSGB]/g, c => ALIKE[c]!);

type CardRow = [id: number, name: string, names: string[], pictures: number[], otherIds: number[]];
type PrintRow = [set: number, card: number, code: string, region: string, rarities: number[], tcg: 0 | (0 | [group: number, product: number])[]];
/** `cm`: Cardmarket-Produkt je Seltenheit, `how`: wie die Seltenheit zugeordnet wurde (fehlt: eindeutig), `open`: mehrere Produkte ohne Zuordnung. */
export type Market = { cm?: Record<string, number>; how?: 'reihenfolge' | 'preis'; open?: number[] };
export type CatalogData = { built: string; rarities: string[]; cards: CardRow[]; sets: SetInfo[]; prints: PrintRow[]; markets: Record<string, Market>; anchors?: [id: number, byte: number][] };
export type Print = { rarities: string[]; tcg: Record<string, [group: number, product: number]>; market: Market | undefined; set: SetInfo; region: string };

export class Catalog {
  readonly built: string;
  readonly cardCount: number;
  readonly printCount: number;
  /** Stützstellen in der Preisdatei von Cardmarket: Produktnummer und Byteposition. */
  readonly anchors: [number, number][];
  private data: CatalogData;
  private byCode = new Map<string, number[]>();
  private byLoose = new Map<string, number[]>();
  private byId = new Map<number, number>();
  private printsOf: number[][];
  private names = new Map<string, Set<number>>();
  private haystack: string[];
  private setHaystack: string[];
  private pictures: number[] = [];
  private vectors = new Int8Array(0);
  private mean = new Float32Array(DIM);
  private meanDot = new Float32Array();
  private norm = new Float32Array();
  private rowOf = new Map<number, number>();

  constructor(data: CatalogData) {
    this.data = data; this.built = data.built; this.cardCount = data.cards.length; this.printCount = data.prints.length; this.anchors = data.anchors ?? [];
    this.printsOf = data.cards.map(() => []);
    data.prints.forEach(([, card, code], i) => { this.printsOf[card]!.push(i); if (code) { push(this.byCode, codeKey(code), i); push(this.byLoose, looseKey(code), i); } });
    data.cards.forEach(([id, name, names, pictures, other], i) => {
      for (const n of [id, ...pictures, ...other]) if (!this.byId.has(n)) this.byId.set(n, i);
      for (const n of [name, ...names]) { const k = squash(n); if (k.length > 1) { const s = this.names.get(k); if (s) s.add(i); else this.names.set(k, new Set([i])); } }
    });
    this.haystack = data.cards.map(([, name, names]) => ` ${fold([name, ...names].join(' '))} `);
    this.setHaystack = data.sets.map(s => ` ${fold([s.name, ...Object.values(s.names)].join(' '))} `);
  }

  /** Fingerabdrücke der Katalogbilder. Der Mittelwert aller Karten wird abgezogen: Übrig bleibt, was eine Karte von anderen unterscheidet. */
  setVectors(pictures: number[], vectors: Int8Array<ArrayBuffer>) {
    const n = pictures.length;
    if (vectors.length !== n * DIM) throw new Error('Der Kartenindex ist unvollständig.');
    this.pictures = pictures; this.vectors = vectors;
    this.rowOf = new Map(pictures.map((p, i) => [p, i]));
    const mean = new Float64Array(DIM);
    for (let i = 0, o = 0; i < n; i++) for (let d = 0; d < DIM; d++, o++) mean[d]! += vectors[o]! / SCALE / n;
    this.mean = Float32Array.from(mean);
    this.meanDot = new Float32Array(n); this.norm = new Float32Array(n);
    for (let i = 0, o = 0; i < n; i++) {
      let md = 0, q = 0;
      for (let d = 0; d < DIM; d++, o++) { const v = vectors[o]! / SCALE; md += v * mean[d]!; q += (v - mean[d]!) ** 2; }
      this.meanDot[i] = md; this.norm[i] = Math.sqrt(q);
    }
  }

  /** Ähnlichkeit (-1 bis 1) zu jedem Katalogbild. */
  similarities(query: Float32Array): Float32Array {
    const { vectors: v, mean } = this, n = this.pictures.length, out = new Float32Array(n), q = query.map((x, d) => x - mean[d]!);
    const len = Math.hypot(...q), qm = q.reduce((s, x, d) => s + x * mean[d]!, 0);
    for (let i = 0, o = 0; i < n; i++) {
      let s = 0;
      for (let d = 0; d < DIM; d += 4, o += 4) s += q[d]! * v[o]! + q[d + 1]! * v[o + 1]! + q[d + 2]! * v[o + 2]! + q[d + 3]! * v[o + 3]!;
      out[i] = (s / SCALE - qm) / (len * this.norm[i]!);
    }
    return out;
  }
  /** Karten (als Index) mit den ähnlichsten Bildern. */
  nearest(similarities: Float32Array, count: number): Set<number> {
    const order = Array.from(similarities.keys()).filter(i => similarities[i]! > 0.1).sort((a, b) => similarities[b]! - similarities[a]!).slice(0, count);
    return new Set(order.map(i => this.byId.get(this.pictures[i]!)!));
  }
  /** Bestes Bild einer Karte (es gibt mehrere Motive) und seine Ähnlichkeit. */
  bestPicture(card: number, similarities: Float32Array): { picture: number; similarity: number } {
    let best = { picture: this.data.cards[card]![3][0] ?? 0, similarity: 0 };
    for (const p of this.data.cards[card]![3]) { const row = this.rowOf.get(p), s = row === undefined ? 0 : similarities[row]!; if (s > best.similarity) best = { picture: p, similarity: s }; }
    return best;
  }

  /** Karte zum achtstelligen Code unten links. */
  withPasscode(id: number): number | undefined { return this.byId.get(id); }
  /** Drucke, deren Setnummer im Text vorkommt. Der längste Treffer zählt; `exact` heißt: ohne verwechselte Zeichen. */
  codesIn(text: string): { row: number; exact: boolean }[] {
    const flat = text.toUpperCase().replace(/[^A-Z0-9]/g, ''), loose = looseKey(text);
    for (let n = Math.min(12, loose.length); n >= 5; n--) for (let i = 0; i + n <= loose.length; i++) {
      const rows = this.byLoose.get(loose.slice(i, i + n));
      if (rows && /\d\d$/.test(loose.slice(i, i + n))) return rows.map(row => ({ row, exact: this.data.prints[row]![2].toUpperCase().replace(/[^A-Z0-9]/g, '') === flat.slice(i, i + n) }));
    }
    return [];
  }
  /** Karten, deren Name (in irgendeiner Sprache) im Text vorkommt; nur die längsten Namen, „Dunkler Magier“ steckt auch in längeren. */
  namesIn(text: string): Set<number> {
    const t = squash(text), hits: string[] = [];
    for (const name of this.names.keys()) if (name.length > (/[a-z]/.test(name) ? 3 : 2) && t.includes(name)) hits.push(name);
    const out = new Set<number>();
    for (const h of hits) if (!hits.some(o => o.length > h.length && o.includes(h))) for (const c of this.names.get(h)!) out.add(c);
    return out;
  }

  cardOf(row: number): number { return this.data.prints[row]![1]; }
  prints(card: number): number[] { return this.printsOf[card]!; }
  nameOf(card: number, language: Language = 'de'): string { const c = this.data.cards[card]!; return (language === 'en' ? '' : c[2][TEXTS.indexOf(language as 'de')]) || c[1]; }

  ref(row: number, picture?: number): CardRef {
    const [set, card, code, region] = this.data.prints[row]!, s = this.data.sets[set]!, [id, name, , pictures] = this.data.cards[card]!, language = REGION[region]!;
    return { key: `${s.name}|${region}|${code}|${id}`, set: s.name, id: String(id).padStart(8, '0'), name: this.nameOf(card, language), englishName: name, number: code, picture: String(picture ?? pictures[0] ?? ''), language, setName: s.names[language] ?? s.name };
  }
  private rowOfKey(key: string): number | undefined {
    const [set, region, code, id] = key.split('|'), card = this.byId.get(Number(id));
    return card === undefined ? undefined : this.printsOf[card]!.find(i => { const p = this.data.prints[i]!; return p[2] === code && p[3] === region && this.data.sets[p[0]]!.name === set; });
  }
  get(key: string): CardRef | undefined { const r = this.rowOfKey(key); return r === undefined ? undefined : this.ref(r); }
  print(key: string): Print | undefined {
    const row = this.rowOfKey(key);
    if (row === undefined) return undefined;
    const [set, card, , region, r, t] = this.data.prints[row]!, rarities = r.map(i => this.data.rarities[i]!), tcg: Print['tcg'] = {};
    rarities.forEach((x, i) => { const p = t && t[i]; if (p) tcg[x] = p; });
    return { rarities, tcg, region, set: this.data.sets[set]!, market: this.data.markets[`${set}|${region === 'JP' ? 'JP' : 'TCG'}|${card}`] };
  }

  /** Dieselbe Karte aus demselben Set in einer anderen Sprache. */
  inLanguage(ref: CardRef, language: Language): CardRef | undefined {
    if (ref.language === language) return ref;
    const from = this.rowOfKey(ref.key);
    if (from === undefined) return undefined;
    const p = this.data.prints[from]!, digits = (s: string) => s.replace(/^.*-\D*/, ''), all = this.printsOf[p[1]]!.filter(i => this.data.prints[i]![0] === p[0] && REGION[this.data.prints[i]![3]] === language);
    const row = all.find(i => digits(this.data.prints[i]![2]) === digits(p[2])) ?? all[0];
    return row === undefined ? undefined : this.ref(row, Number(ref.picture));
  }
  languages(ref: CardRef): Language[] { return LANGUAGES.filter(l => this.inLanguage(ref, l)); }

  /** Neueste zuerst. */
  sortByDate(rows: number[]): number[] { const date = (i: number) => { const [set, , , region] = this.data.prints[i]!, d = this.data.sets[set]!.dates; return d[region] ?? Object.values(d)[0] ?? ''; }; return rows.toSorted((a, b) => date(b).localeCompare(date(a))); }

  /** Manuelle Suche nach Name, Set und Setnummer in beliebiger Reihenfolge, z. B. „Dunkler Magier“ oder „LOB-DE001“. Drucke in der Sprache `first` stehen oben. */
  search(text: string, language?: Language, first: Language = 'de', limit = 60): CardRef[] {
    const words = text.trim().split(/\s+/).flatMap(w => /^[a-z0-9]+-[a-z]*\d*$/i.test(w) && !this.names.has(squash(w)) ? [{ code: codeKey(w), word: fold(w) }] : fold(w).split(' ').filter(Boolean).map(word => ({ code: codeKey(word), word })));
    if (!words.length) return [];
    const has = (hay: string[]) => hay.map(h => words.reduce((m, w, i) => m | (h.includes(` ${w.word}`) ? 1 << i : 0), 0)), inCard = has(this.haystack), inSet = has(this.setHaystack), all = (1 << words.length) - 1;
    const found: { row: number; score: number }[] = [], start = fold(text);
    this.data.prints.forEach(([set, card, code, region], row) => {
      if (language && REGION[region] !== language) return;
      let m = inCard[card]! | inSet[set]!;
      if (m !== all) { const k = codeKey(code); words.forEach((w, i) => { if (w.code.length > 2 && k.startsWith(w.code)) m |= 1 << i; }); }
      if (m === all) found.push({ row, score: (inCard[card] === all ? 1 : 0) + (this.haystack[card]!.startsWith(` ${start}`) ? 1 : 0) + (squash(this.nameOf(card, REGION[region])) === squash(text) ? 2 : 0) + (REGION[region] === first ? 0.5 : 0) });
    });
    const order = new Map(this.sortByDate(found.map(f => f.row)).map((r, i) => [r, i]));
    return found.sort((a, b) => b.score - a.score || order.get(a.row)! - order.get(b.row)!).slice(0, limit).map(f => this.ref(f.row));
  }
}
const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
