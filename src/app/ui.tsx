import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { sellPage } from '../core/prices.ts';
import type { CardRef, Language, Price, Slot, Valuation, Variant } from '../core/types.ts';

export const LANGUAGE_NAMES: Record<Language, string> = { de: 'Deutsch', en: 'Englisch', ja: 'Japanisch', fr: 'Französisch', it: 'Italienisch', es: 'Spanisch', pt: 'Portugiesisch' };
const KIND = { angebot: 'Angebot', durchschnitt: 'Marktdurchschnitt', verkauf: 'Echter Verkauf' } as const;

export const money = (n: number, currency = 'EUR') => n.toLocaleString('de-DE', { style: 'currency', currency });
export const day = (iso: string) => iso ? new Date(iso.length === 10 ? `${iso}T12:00` : iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'ohne Datum';
export const percent = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
export const message = (e: unknown) => e instanceof Error ? e.message : 'Das hat nicht geklappt.';

const PATHS = {
  scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16',
  cards: 'M8 7h10a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM4 16V5a1 1 0 0 1 1-1h9',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4', camera: 'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', back: 'M15 5l-7 7 7 7', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', refresh: 'M20 11a8 8 0 1 0-2 6M20 5v6h-6', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4 4',
  up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', warn: 'M12 4l9 16H3zM12 10v4M12 17h.01', out: 'M14 5h5v5M19 5l-9 9M17 14v5H5V7h5',
};
export const Icon = ({ name }: { name: keyof typeof PATHS }) => <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;

export const Notice = ({ kind = 'info', children, action }: { kind?: 'info' | 'warn' | 'error'; children: ComponentChildren; action?: ComponentChildren }) =>
  <div class={`notice ${kind}`} role={kind === 'error' ? 'alert' : undefined}>{kind !== 'info' && <Icon name="warn" />}<div>{children}{action}</div></div>;
export const Busy = ({ text }: { text: string }) => <p class="busy" role="status"><i />{text}</p>;

/** Zeigt ein Bild aus der Datenbank; die Adresse wird wieder freigegeben, sobald es verschwindet. */
export function BlobImage({ load, alt, class: c }: { load: Blob | (() => Promise<Blob | undefined>); alt: string; class?: string }) {
  const [url, setUrl] = useState('');
  const key = load instanceof Blob ? load : null;
  useEffect(() => {
    let u = '', gone = false;
    void (load instanceof Blob ? Promise.resolve(load) : load()).then(b => { if (b && !gone) setUrl(u = URL.createObjectURL(b)); });
    return () => { gone = true; if (u) URL.revokeObjectURL(u); };
  }, [key]);
  return url ? <img src={url} alt={alt} class={c} /> : <span class={`blank ${c ?? ''}`} />;
}
export const CatalogImage = ({ picture, alt }: { picture: string; alt: string }) => {
  const [failed, setFailed] = useState(false);
  return picture && !failed ? <img src={`/index/bild/${picture}.webp`} alt={alt} loading="lazy" onError={() => setFailed(true)} /> : <span class="blank">Kein Bild</span>;
};

export function Chips<T extends string>({ label, options, value, onPick }: { label: string; options: { id: T; label: string }[]; value: T | null; onPick: (id: T) => void }) {
  return <div class="chips" role="group" aria-label={label}>{options.map(o => <button type="button" key={o.id} aria-pressed={o.id === value} onClick={() => onPick(o.id)}>{o.label}</button>)}</div>;
}

const Origin = ({ price }: { price: Price }) => <>
  <p class="origin"><b class={`kind ${price.kind}`}>{KIND[price.kind]}</b> {price.label}</p>
  <p class="origin">{price.url ? <a href={price.url} target="_blank" rel="noreferrer">{price.source}</a> : price.source}, {day(price.date)}{price.currency !== 'EUR' && <>, im Original {money(price.amount, price.currency)}</>}</p>
  {price.note && <p class="fine">{price.note}</p>}
</>;
const amount = (p: Price) => p.eur !== null ? money(p.eur) : money(p.amount, p.currency);
const Value = ({ title, slot, big }: { title: string; slot: Slot; big?: boolean }) => <section class={big ? 'value big' : 'value'}>
  <h3>{title}</h3>
  {slot.price ? <><p class="amount">{amount(slot.price)}</p><Origin price={slot.price} /></> : <><p class="amount none">nicht verfügbar</p><p class="fine">{slot.missing}</p></>}
</section>;

export const Prices = ({ v }: { v: Valuation }) => <div class="prices">
  {v.stale && <Notice kind="warn">Diese Preise sind älter: Die Quelle war zuletzt nicht erreichbar. Stand der Abfrage: {day(v.fetchedAt)}.</Notice>}
  <Value title="Wert raw (unbewertet)" slot={v.raw} big />
  <Value title="Letzter Verkaufspreis, raw" slot={v.lastSaleRaw} />
  <section class="value"><h3>Wert und letzter Verkauf in PSA 10</h3><p class="amount none">nicht verfügbar</p>
    <p class="fine">Für Yu-Gi-Oh! gibt es keine freie Datenquelle mit PSA-10-Preisen. <a href={v.psaSearchUrl} target="_blank" rel="noreferrer">Verkaufte PSA-10-Exemplare auf eBay ansehen</a></p></section>
  {v.more.length > 0 && <details><summary>Weitere Preise ({v.more.length})</summary>
    {v.more.map(p => <section class="value" key={p.source + p.label + p.url}><p class="amount">{amount(p)} <small>{p.condition}</small></p><Origin price={p} /></section>)}
  </details>}
  <p class="fine">Dollarpreise sind mit dem Tageskurs umgerechnet. <a href={v.salesSearchUrl} target="_blank" rel="noreferrer">Verkaufte Karten auf eBay ansehen</a></p>
</div>;

export function Sell({ card, variant, v }: { card: CardRef; variant: Variant; v: Valuation | null }) {
  const { url, exact } = sellPage(card, v), trend = v?.raw.price?.source === 'Cardmarket' ? v.raw.price : null;
  return <section class="panel"><h2>Auf Cardmarket verkaufen</h2>
    <p class="fine">{exact ? 'Öffnet die Seite genau dieser Karte. Beim Einstellen wählst du dort:' : 'Für diese Karte ist keine Produktseite bekannt. Der Knopf öffnet die Suche nach dem Namen, achte dort auf Set, Seltenheit und Fassung:'}</p>
    <dl class="facts"><dt>Karte</dt><dd>{card.name}, {card.setName}, {card.number || 'ohne Nummer'}</dd><dt>Sprache</dt><dd>{LANGUAGE_NAMES[card.language]}</dd><dt>Seltenheit, Auflage</dt><dd>{variant.label}</dd>
      <dt>Trendpreis</dt><dd>{trend ? `${amount(trend)}, Stand ${day(trend.date)}` : 'nicht verfügbar'}</dd><dt>Zustand</dt><dd>musst du selbst einschätzen</dd></dl>
    <a class="button" href={url} target="_blank" rel="noreferrer"><Icon name="out" />{exact ? 'Auf Cardmarket inserieren' : 'Auf Cardmarket suchen'}</a>
  </section>;
}
