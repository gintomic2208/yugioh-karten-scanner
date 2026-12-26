import type { Catalog } from './catalog.ts';
import { de, fill } from '../lang/de.ts';
import { AppError, getJson, type Cache } from './remote.ts';
import type { CardRef, Language, Price, Slot, Valuation, Variant } from './types.ts';

const HOUR = 3600_000;
export type Guide = { idProduct: number; low?: number | null; trend?: number | null; avg1?: number | null; avg7?: number | null; avg30?: number | null };
export type TcgPrice = { productId: number; lowPrice?: number | null; marketPrice?: number | null; subTypeName: string };

const positive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;
const none = (missing: string): Slot => ({ price: null, missing });
const productUrl = (id: number) => `https://www.cardmarket.com/de/YuGiOh/Products?idProduct=${id}`;

type Input = {
  card: CardRef; variant: Variant; usdPerEur: number | null; now: string; stale: boolean; english: boolean;
  /** Cardmarket-Produkt genau dieser Seltenheit. */
  product: number | null; how?: 'reihenfolge' | 'preis' | 'gewaehlt';
  /** Mehrere Cardmarket-Fassungen, zwischen denen die Daten nicht unterscheiden. */
  open: number[]; guides: Guide[]; guideDay: string; guideMissing?: string;
  tcg: TcgPrice[]; tcgProduct: number | null; tcgDay: string;
};

/** Reine Preislogik: ordnet Quelldaten ein, rechnet nichts hinzu und erfindet nichts. */
export function valuate(i: Input): Valuation {
  const eur = (amount: number, currency: 'EUR' | 'USD') => currency === 'EUR' ? amount : i.usdPerEur ? Math.round(amount / i.usdPerEur * 100) / 100 : null;
  const price = (p: Omit<Price, 'eur'>): Price => ({ ...p, eur: eur(p.amount, p.currency) });
  const g = i.guides.find(x => x.idProduct === i.product), url = i.product ? productUrl(i.product) : null;
  const cm = { condition: 'raw', currency: 'EUR', source: 'Cardmarket', date: i.guideDay, url } as const;
  const how = { reihenfolge: de.how_order, preis: de.how_price, gewaehlt: de.how_chosen };
  const note = `${i.card.language === 'ja' ? de.note_editions : de.note_languages}${i.how ? ` ${how[i.how]}` : ''}`;
  const trend = positive(g?.trend) ? price({ ...cm, kind: 'durchschnitt', label: de.label_trend, amount: g.trend, note }) : null;

  // TCGplayer führt jede Auflage einzeln; ohne passende Auflage gibt es keinen Vergleich
  const wanted = { '1st': '1st Edition', unlimited: 'Unlimited', limited: 'Limited', '': '' }[i.variant.edition], lines = i.tcg.filter(t => t.productId === i.tcgProduct);
  const t = lines.find(l => l.subTypeName === wanted) ?? (lines.length === 1 ? lines[0] : undefined);
  const tcg = { condition: 'raw', currency: 'USD', source: 'TCGplayer', date: i.tcgDay, url: i.tcgProduct ? `https://www.tcgplayer.com/product/${i.tcgProduct}` : null, note: `${i.english ? '' : `${de.note_english} `}${fill(de.note_edition, { edition: t?.subTypeName ?? '' })}` } as const;
  const market = positive(t?.marketPrice) ? price({ ...tcg, kind: 'durchschnitt', label: de.label_market, amount: t.marketPrice }) : null;
  // Der Marktpreis der englischen Ausgabe ist kein Wert einer deutschen Karte, nur ein Vergleich
  const raw = trend ?? (i.english && t?.subTypeName === wanted ? market : null);

  const more: Price[] = [];
  if (market && market !== raw) more.push(market);
  if (positive(g?.avg7)) more.push(price({ ...cm, kind: 'durchschnitt', label: de.label_7, amount: g.avg7 }));
  if (positive(g?.avg30)) more.push(price({ ...cm, kind: 'durchschnitt', label: de.label_30, amount: g.avg30 }));
  if (positive(g?.low)) more.push(price({ ...cm, kind: 'angebot', label: de.label_low, amount: g.low, note: de.note_low }));
  if (positive(t?.lowPrice)) more.push(price({ ...tcg, kind: 'angebot', label: de.label_low, amount: t.lowPrice }));
  if (!i.product) i.open.forEach((id, n) => { const o = i.guides.find(x => x.idProduct === id); if (positive(o?.trend)) more.push(price({ ...cm, url: productUrl(id), kind: 'durchschnitt', label: fill(de.label_trend_version, { n: n + 1, all: i.open.length }), amount: o.trend })); });

  const why = i.guideMissing ?? (i.open.length > 1 ? fill(de.missing_versions, { n: i.open.length }) : de.missing_product);
  const query = `${i.card.language === 'ja' ? i.card.englishName : i.card.name} ${i.card.number}`.trim();
  const ebay = (q: string) => `https://www.ebay.de/sch/i.html?${new URLSearchParams({ _nkw: q, LH_Sold: '1', LH_Complete: '1' })}`;
  return {
    raw: raw ? { price: raw } : none(g ? de.missing_trend : why),
    lastSaleRaw: positive(g?.avg1) ? { price: price({ ...cm, kind: 'verkauf', label: de.label_day, amount: g.avg1, note: de.note_day }) }
      : none(g ? de.missing_sale : why),
    more, cardmarketUrl: url, valueEur: raw?.eur ?? null, fetchedAt: i.now, stale: i.stale,
    salesSearchUrl: ebay(`Yugioh ${query}`), psaSearchUrl: ebay(`Yugioh PSA 10 ${i.card.englishName} ${i.card.number}`),
  };
}

const CARDMARKET_LANGUAGE: Record<Language, number> = { en: 1, fr: 2, de: 3, es: 4, it: 5, ja: 7, pt: 8 };

/** Produktseite der Karte zum Inserieren, gefiltert auf ihre Sprache. Ist das Produkt unbekannt, die Suche nach dem Namen. */
export function sellPage(card: CardRef, v: Valuation | null): { url: string; exact: boolean } {
  return v?.cardmarketUrl ? { url: `${v.cardmarketUrl}&language=${CARDMARKET_LANGUAGE[card.language]}`, exact: true }
    : { url: `https://www.cardmarket.com/de/YuGiOh/Products/Search?${new URLSearchParams({ searchString: card.englishName })}`, exact: false };
}

export type PriceSource = { store: Cache; catalog: Catalog; fetcher?: typeof fetch };
export const GUIDE = 'https://downloads.s3.cardmarket.com/productCatalog/priceGuide/price_guide_3.json';

/**
 * Liest einzelne Produkte aus der 18 MB großen Preisdatei von Cardmarket, ohne sie ganz zu laden.
 * Die Datei ist nach Produktnummer sortiert; bekannte Stützstellen sagen, wo ungefähr gesucht werden muss.
 */
export async function getGuides({ store, catalog, fetcher = fetch }: PriceSource, ids: number[], maxAgeMs: number): Promise<{ guides: Guide[]; day: string; at: string; stale: boolean }> {
  const key = (id: number) => `cardmarket:${id}`, cached = await Promise.all(ids.map(id => store.cacheGet(key(id))));
  type Saved = { guide: Guide | null; day: string };
  const from = (l: typeof cached, stale: boolean) => { const s = l.map(c => JSON.parse(c!.body) as Saved); return { guides: s.flatMap(x => x.guide ?? []), day: s[0]!.day, at: l[0]!.at, stale }; };
  if (cached.every(c => c && Date.now() - Date.parse(c.at) < maxAgeMs)) return from(cached, false);
  const WINDOW = 120_000, read = async (start: number, size = WINDOW): Promise<{ text: string; total: number }> => {
    const r = await fetcher(GUIDE, { headers: { range: `bytes=${start}-${start + size - 1}` }, signal: AbortSignal.timeout(20000) });
    const total = Number(/\/(\d+)$/.exec(r.headers.get('content-range') ?? '')?.[1]);
    if (r.status !== 206 || !total) throw new AppError(502, 'quelle', fill(de.source_error, { source: 'Cardmarket', n: r.status }));
    const text = await r.text();
    // Beginnt ein Ausschnitt genau mit „{“, macht Android daraus ein einzelnes JSON-Objekt und wirft den Rest weg
    return text.length < size / 2 && start + size < total && start ? read(start + 1, size) : { text, total };
  };
  try {
    const head = await read(0, 200), day = /"createdAt":"(\d{4}-\d\d-\d\d)/.exec(head.text)?.[1];
    if (!day) throw new AppError(502, 'quelle', de.source_format);
    const found = new Map<number, Guide>(), all = [...catalog.anchors, [Infinity, head.total] as [number, number]];
    for (const id of ids) {
      if (found.has(id)) continue;
      const n = all.findIndex(a => a[0] > id), [lowId, lowAt] = all[n - 1] ?? [0, 0], [highId, highAt] = all[n]!;
      let at = Math.round(lowAt + (Number.isFinite(highId) ? (id - lowId) / (highId - lowId) : 0.5) * (highAt - lowAt) - WINDOW / 2);
      for (let step = 0; step < 6; step++) {
        at = Math.max(0, Math.min(at, head.total - WINDOW));
        const { text } = await read(at), list: Guide[] = [...text.matchAll(/\{"idProduct":[^{}]*\}/g)].map(m => JSON.parse(m[0]) as Guide), a = list[0]?.idProduct, b = list.at(-1)?.idProduct;
        for (const g of list) if (ids.includes(g.idProduct)) found.set(g.idProduct, g);
        if (a === undefined || b === undefined || found.has(id) || id > a && id < b) break;
        const next = at + (id < a ? -1 : 1) * WINDOW * 0.95; // Datei seit dem Bauen gewachsen: ein Fenster weiter
        if (Math.max(0, Math.min(next, head.total - WINDOW)) === at) break;
        at = Math.round(next);
      }
    }
    const now = new Date().toISOString();
    await Promise.all(ids.map(id => store.cacheSet(key(id), JSON.stringify({ guide: found.get(id) ?? null, day } satisfies Saved), now).catch(() => {})));
    return { guides: [...found.values()], day, at: now, stale: false };
  } catch (e) {
    if (cached.every(Boolean)) return from(cached, true);
    throw e instanceof AppError ? e : new AppError(503, 'offline', fill(de.offline, { source: 'Cardmarket' }));
  }
}

export async function getValuation(source: PriceSource, card: CardRef, variant: Variant, { fresh = false } = {}): Promise<Valuation> {
  const { store, catalog, fetcher } = source, p = catalog.print(card.key);
  if (!p) throw new AppError(404, 'karte', de.card_unknown);
  const open = p.market?.open ?? [], product = variant.version ?? p.market?.cm?.[variant.rarity] ?? p.market?.cm?.[''] ?? null, tcg = p.tcg[variant.rarity];
  // TCGCSV verlangt eine Programmkennung und lehnt Abfragen ohne sie ab
  const get = <T>(url: string, name: string, hours: number) => getJson<T>(store, url, { maxAgeMs: hours * HOUR, source: name, headers: { 'user-agent': 'YuGiOhScanner/1.0' }, ...(fetcher && { fetcher }) });
  const ids = product ? [product] : open;
  let failed: AppError | undefined;
  const [guide, usa, rates] = await Promise.all([
    ids.length ? getGuides(source, ids, (fresh ? 0.25 : 6) * HOUR).catch((e: AppError) => { failed = e; return null; }) : null,
    tcg ? get<{ results: TcgPrice[] }>(`https://tcgcsv.com/tcgplayer/2/${tcg[0]}/prices`, 'TCGplayer', fresh ? 1 : 12).catch((e: AppError) => { failed ??= e; return null; }) : null,
    get<{ rate: number }>('https://api.frankfurter.dev/v2/rate/EUR/USD', de.source_rates, 12).catch(() => null),
  ]);
  // Ganz ohne Antwort ist es ein Verbindungsfehler und kein „nicht verfügbar“
  if (failed && !guide && !usa) throw failed;
  return valuate({
    card, variant, usdPerEur: rates?.data?.rate ?? null, now: guide?.at ?? usa?.at ?? new Date().toISOString(), stale: !!guide?.stale || !guide && !!usa?.stale, english: card.language === 'en',
    product, ...(variant.version ? { how: 'gewaehlt' as const } : p.market?.how && { how: p.market.how }), open, guides: guide?.guides ?? [], guideDay: guide?.day ?? '', ...(ids.length && !guide && failed && { guideMissing: failed.message }),
    tcg: usa?.data?.results ?? [], tcgProduct: tcg?.[1] ?? null, tcgDay: usa?.at.slice(0, 10) ?? '',
  });
}
