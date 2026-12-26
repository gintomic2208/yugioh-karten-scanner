import type { Catalog } from './catalog.ts';
import { H, refineQuad, W } from './centering.ts';
import { warp, type Image, type Quad } from './image.ts';
import { cardImage, embed, type Runtime } from './models.ts';
import { detectLanguage, findLines, JAPANESE, LATIN, readLines, type Line } from './ocr.ts';
import { LANGUAGES, type Candidate, type EditionId, type Language, type Recognition } from './types.ts';

export type Evidence = { similarity: number; code: number; passcode: boolean; name: boolean };
export type Ranked = Evidence & { card: number; score: number };
export const score = (card: number, e: Evidence): Ranked => ({ card, ...e, score: e.similarity + 0.45 * e.code + (e.passcode ? 0.4 : 0) + (e.name ? 0.25 : 0) });

/** Reihenfolge und Sicherheit. „Sicher“ verlangt zwei übereinstimmende Belege und klaren Abstand zur nächsten Karte. */
export function rank(list: Ranked[]): { ranked: Ranked[]; sure: boolean } {
  const ranked = list.toSorted((a, b) => b.score - a.score), [a, b] = ranked;
  if (!a) return { ranked, sure: false };
  const proofs = +(a.code > 0) + +a.passcode + +a.name + +(a.similarity > (a.code === 1 || a.passcode ? 0.3 : 0.5));
  return { ranked, sure: a.score - (b?.score ?? 0) >= 0.15 && proofs >= 2 };
}

/** Kartencode: acht Ziffern unten links. */
export function passcodes(texts: string[]): number[] {
  return texts.flatMap(t => [...t.toUpperCase().replace(/[OQ]/g, '0').replace(/(?<=\d)[IL]|[IL](?=\d)/g, '1').matchAll(/(?<!\d)\d{8}(?!\d)/g)].map(m => Number(m[0])));
}
export function readEdition(text: string): EditionId | null {
  if (/LIMIT(ED|IERTE|[EÉ]E|ATA|ADA)/i.test(text)) return 'limited';
  return /\b1\s?(ST|\.|[EÈ]RE|RE|A|ª|°)?\s?\.?\s*(EDITION|[EÉ]DITION|AUFLAGE|EDIZIONE|EDICI[OÓ]N|EDI[CÇ][AÃ]O)/i.test(text) ? '1st' : null;
}

const turn = (q: Quad) => [q[2], q[3], q[0], q[1]] as Quad;
const middle = (b: Line['box']) => (b[1] + b[3]) / 2 / H;
// Name oben; Setnummer rechts unter dem Bild, bei Pendelkarten links unten; Kartencode und Auflage ganz unten
const HEAD = 0.14, MID = [0.66, 0.8] as const, FOOT = 0.9;

export async function recognize(rt: Runtime, catalog: Catalog, img: Image, quad: Quad, similar?: Float32Array, first: Language = 'de'): Promise<Recognition & { upright: Quad }> {
  const rate = (s: Float32Array) => ({ s, top: s.reduce((m, x) => Math.max(m, x), 0) }), compare = async (q: Quad) => rate(catalog.similarities((await embed(rt, [cardImage(img, q)]))[0]!));
  const readCard = async (q: Quad) => {
    const upright = refineQuad(img, q), card = warp(img, upright, W, H), boxes = await findLines(rt, card);
    const zone = (b: Line['box']) => middle(b) < HEAD || middle(b) >= MID[0] && middle(b) < MID[1] || middle(b) >= FOOT;
    const lines = await readLines(rt, card, LATIN, boxes.filter(zone)), text = (from: number, to: number) => lines.filter(l => middle(l.box) >= from && middle(l.box) < to).map(l => l.text);
    const low = [...text(...MID), ...text(FOOT, 1)];
    return { upright, card, boxes, lines, low, head: text(0, HEAD).join(' '), codes: low.map(t => catalog.codesIn(t)).filter(c => c.length), pass: passcodes(text(FOOT, 1)), names: catalog.namesIn(text(0, HEAD).join(' ')) };
  };
  let [view, seen] = await Promise.all([readCard(quad), similar ? rate(similar) : compare(quad)]);
  const found = (v: typeof view) => v.codes.length * 2 + v.pass.length * 2 + +(v.names.size > 0);
  if (!view.codes.length && !view.pass.length && seen.top < 0.6) {
    // Steht die Karte kopf?
    const turned = await compare(turn(quad));
    if (turned.top > seen.top) { const other = await readCard(turn(quad)); if (found(other) > found(view) || !found(view) && turned.top > seen.top + 0.1) { view = other; seen = turned; } }
  }
  const { upright, card, low } = view;
  let { codes, names } = view;
  if (!codes.length) {
    // Setnummern sind winzig: denselben Streifen noch einmal vergrößert lesen
    const w = 1800, h = Math.round(w * H / W), big = warp(img, upright, w, h);
    const strip = async (from: number, to: number) => { const a = Math.round(h * from), b = Math.round(h * to); return (await readLines(rt, { data: big.data.subarray(a * w * 3, b * w * 3), width: w, height: b - a })).map(l => l.text); };
    for (const t of [...await strip(0.68, 0.79), ...await strip(0.9, 1)]) { low.push(t); const c = catalog.codesIn(t); if (c.length) codes.push(c); }
  }
  const pass = passcodes(low).map(n => catalog.withPasscode(n)).filter(c => c !== undefined);
  const near = catalog.nearest(seen.s, 40);
  if (!names.size && !codes.length) names = catalog.namesIn((await readLines(rt, card, JAPANESE, view.boxes.filter(b => middle(b) < HEAD))).map(l => l.text).join(''));

  const rows = codes.flat(), byCard = new Map<number, typeof rows>();
  for (const r of rows) { const c = catalog.cardOf(r.row), l = byCard.get(c); if (l) l.push(r); else byCard.set(c, [r]); }
  const pool = new Set([...near, ...byCard.keys(), ...pass, ...names]);
  const { ranked, sure } = rank([...pool].map(c => score(c, { similarity: catalog.bestPicture(c, seen.s).similarity, code: byCard.has(c) ? byCard.get(c)!.some(r => r.exact) ? 1 : 0.85 : 0, passcode: pass.includes(c), name: names.has(c) })));
  const best = ranked[0], edition = readEdition(low.join(' '));
  // Unter dieser Schwelle ist es vermutlich gar keine (bekannte) Yu-Gi-Oh-Karte
  if (!best || !best.code && !best.passcode && best.similarity < (best.name ? 0.3 : 0.55)) return { candidates: [], known: null, sure: false, edition, upright };

  const candidate = (r: Ranked, row: number): Candidate => ({ card: catalog.ref(row, catalog.bestPicture(r.card, seen.s).picture), similarity: r.similarity, codeMatch: r.code, nameMatch: r.name, passcode: r.passcode });
  const printsOf = (r: Ranked) => {
    const read = byCard.get(r.card);
    if (read) { const exact = read.filter(x => x.exact); return (exact.length ? exact : read).map(x => x.row); }
    return catalog.sortByDate(catalog.prints(r.card));
  };
  if (!sure) return { candidates: ranked.filter(r => r.score > best.score - 0.4).slice(0, 8).flatMap(r => printsOf(r).slice(0, r.code ? 4 : 1).map(row => candidate(r, row))), known: null, sure: false, edition, upright };

  let mine = printsOf(best);
  if (mine.length > 1 && !best.code) {
    const body = await readLines(rt, card, LATIN, view.boxes.filter(b => middle(b) >= 0.74 && middle(b) < 0.94)), language = detectLanguage(body.map(l => l.text).join(' '));
    const same = language ? mine.filter(row => catalog.ref(row).language === language.language) : [];
    if (same.length) mine = same;
  }
  // Eigene Sprache, dann Deutsch und Englisch zuerst, innerhalb davon neueste zuerst
  const place = new Map(mine.map(row => { const l = catalog.ref(row).language; return [row, l === first ? -1 : Math.min(2, LANGUAGES.indexOf(l))]; }));
  mine.sort((a, b) => place.get(a)! - place.get(b)!);
  return { candidates: mine.slice(0, 60).map(row => candidate(best, row)), known: mine.length > 1 ? catalog.ref(mine[0]!).name : null, sure: mine.length === 1 && best.code > 0, edition, upright };
}
