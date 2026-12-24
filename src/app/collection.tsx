import { useEffect, useState } from 'preact/hooks';
import { measure } from '../core/centering-math.ts';
import { sortEntries, type SortKey } from '../core/sort.ts';
import type { Entry } from '../core/types.ts';
import { api } from './api.ts';
import { CenteringView } from './centering.tsx';
import { samePrint, type Store } from './store.ts';
import { BlobImage, Busy, Chips, day, Icon, LANGUAGE_NAMES, message, money, Notice, percent, Prices, Sell } from './ui.tsx';

const SORTS: { id: SortKey; label: string }[] = [{ id: 'wert', label: 'Wert' }, { id: 'edition', label: 'Edition' }, { id: 'datum', label: 'Scandatum' }];
const value = (e: Entry) => e.valuation?.valueEur == null ? 'nicht verfügbar' : money(e.valuation.valueEur);

export function CollectionTab({ store, onOpen, onScan }: { store: Store; onOpen: (id: string) => void; onScan: () => void }) {
  const [all, setAll] = useState<Entry[] | null>(null), [error, setError] = useState('');
  const [key, setKey] = useState<SortKey>(() => (localStorage.getItem('sortierung') as SortKey | null) ?? 'datum'), [down, setDown] = useState(() => localStorage.getItem('richtung') !== 'auf');
  useEffect(() => { store.all().then(setAll, () => setError('Die Sammlung lässt sich nicht öffnen. Bitte die App neu starten.')); }, []);
  useEffect(() => { localStorage.setItem('sortierung', key); localStorage.setItem('richtung', down ? 'ab' : 'auf'); }, [key, down]);
  if (error) return <main><h1>Sammlung</h1><Notice kind="error">{error}</Notice></main>;
  if (!all) return <main><h1>Sammlung</h1><Busy text="Sammlung wird geladen …" /></main>;
  if (!all.length) return <main class="empty"><h1>Sammlung</h1><p>Hier landen deine gescannten Karten, mit deinem eigenen Foto.</p><button type="button" class="primary" onClick={onScan}><Icon name="camera" />Erste Karte scannen</button></main>;
  const priced = all.filter(e => e.valuation?.valueEur != null), total = priced.reduce((s, e) => s + e.valuation!.valueEur!, 0);
  return <main>
    <h1>Sammlung</h1>
    <p class="total"><b>{money(total)}</b><span>{all.length === 1 ? '1 Karte' : `${all.length} Karten`}, Wert raw{priced.length < all.length && `, ${all.length - priced.length} ohne Preis`}</span></p>
    <div class="sort"><Chips label="Sortieren nach" value={key} options={SORTS} onPick={setKey} /><button type="button" onClick={() => setDown(!down)} aria-label={down ? 'Absteigend sortiert, umkehren' : 'Aufsteigend sortiert, umkehren'}><Icon name={down ? 'down' : 'up'} /></button></div>
    <ul class="entries">{sortEntries(all, key, down).map(e => {
      const n = samePrint(all, e).length;
      return <li key={e.id}><button type="button" onClick={() => onOpen(e.id)}>
        <BlobImage load={() => store.image(e.id, 'thumb')} alt="" />
        <span><b>{e.card.name}</b><small>{e.card.setName}, {e.card.number || 'ohne Nummer'}</small><small>{e.variant.label}, {LANGUAGE_NAMES[e.card.language]}</small>
          <small>{key === 'edition' ? e.edition.booster ?? 'Booster nicht eindeutig' : day(e.createdAt)}{n > 1 && <em>{n}× vorhanden</em>}</small></span>
        <strong class={e.valuation?.valueEur == null ? 'none' : ''}>{value(e)}</strong>
      </button></li>;
    })}</ul>
  </main>;
}

export function EntryView({ store, id, onBack, onOpen }: { store: Store; id: string; onBack: () => void; onOpen: (id: string) => void }) {
  const [e, setE] = useState<Entry | null>(null), [others, setOthers] = useState<Entry[]>([]), [card, setCard] = useState<Blob | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [asking, setAsking] = useState(false), [whole, setWhole] = useState(false);
  useEffect(() => {
    void (async () => {
      const entry = await store.get(id);
      if (!entry) return setError('Diese Karte gibt es nicht mehr.');
      setE(entry); setCard(await store.image(id, 'card') ?? null); setOthers(samePrint(await store.all(), entry).filter(o => o.id !== id));
    })().catch(() => setError('Die Karte lässt sich nicht laden.'));
  }, [id]);
  const change = async (c: Partial<Entry>) => { try { const n = await store.update(id, c); if (n) setE(n); } catch { setError('Die Änderung konnte nicht gespeichert werden.'); } };
  const refresh = async () => {
    if (!e) return;
    setBusy(true); setError('');
    try { await change({ valuation: await api.valuation(e.card.key, e.variant, { fresh: true }) }); } catch (x) { setError(`${message(x)} Die bisherigen Preise bleiben gespeichert.`); }
    setBusy(false);
  };
  const remove = async () => { try { await store.remove(id); onBack(); } catch { setError('Die Karte konnte nicht gelöscht werden.'); } };
  const m = e?.centering && (e.centering.manual || e.centering.frame === 'gefunden') ? measure(e.centering.lines) : null;
  return <main>
    <header class="bar"><button type="button" onClick={onBack}><Icon name="back" />Sammlung</button></header>
    {error && <Notice kind="error">{error}</Notice>}
    {!e ? !error && <Busy text="Karte wird geladen …" /> : <>
      <h1>{e.card.name}</h1>
      <p class="meta">{e.card.setName}, Nr. {e.card.number || 'unbekannt'}, {LANGUAGE_NAMES[e.card.language]}, {e.variant.label}</p>
      <BlobImage key={String(whole)} class="own" load={() => store.image(id, whole ? 'photo' : 'card')} alt="Dein Foto der Karte" />
      <button type="button" class="link" onClick={() => setWhole(!whole)}>{whole ? 'Zugeschnittene Karte zeigen' : 'Ganzes Foto zeigen'}</button>
      <Sell card={e.card} variant={e.variant} v={e.valuation} />
      <section class="panel"><h2>Preise</h2>
        {e.valuation ? <><Prices v={e.valuation} /><p class="fine">Abgefragt am {day(e.valuation.fetchedAt)}</p></> : <p>Für diese Karte wurden noch keine Preise geladen.</p>}
        {busy ? <Busy text="Preise werden aktualisiert …" /> : <button type="button" onClick={refresh}><Icon name="refresh" />Preise aktualisieren</button>}
      </section>
      <section class="panel"><h2>Herkunft</h2>
        <dl class="facts"><dt>Booster</dt><dd>{e.edition.booster ?? 'nicht eindeutig'}</dd><dt>Display</dt><dd>{e.edition.display ?? 'nicht eindeutig'}</dd>{e.setDate && <><dt>Erschienen</dt><dd>{day(e.setDate)}</dd></>}<dt>Gescannt</dt><dd>{day(e.createdAt)}</dd></dl>
        <p class="fine">{e.edition.note}</p>
      </section>
      {e.centering && card && <section class="panel"><h2>Centering{m && ` ${percent(m.leftRight.a)}/${percent(m.leftRight.b)}`}</h2><CenteringView card={card} value={e.centering} onChange={centering => change({ centering })} /></section>}
      {others.length > 0 && <section class="panel"><h2>Weitere Exemplare</h2><ul class="entries">{others.map(o => <li key={o.id}><button type="button" onClick={() => onOpen(o.id)}><BlobImage load={() => store.image(o.id, 'thumb')} alt="" /><span><b>{day(o.createdAt)}</b></span><strong>{value(o)}</strong></button></li>)}</ul></section>}
      {asking ? <Notice kind="warn" action={<div class="row"><button type="button" class="danger" onClick={remove}>Endgültig löschen</button><button type="button" onClick={() => setAsking(false)}>Behalten</button></div>}>Karte und Foto werden aus der App gelöscht. Das lässt sich nicht rückgängig machen.</Notice>
        : <button type="button" class="danger" onClick={() => setAsking(true)}><Icon name="trash" />Karte löschen</button>}
    </>}
  </main>;
}
