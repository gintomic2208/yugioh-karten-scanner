import { useEffect, useState } from 'preact/hooks';
import { measure } from '../core/centering-math.ts';
import { sortEntries, type SortKey } from '../core/sort.ts';
import type { Entry } from '../core/types.ts';
import { de } from '../lang/de.ts';
import { languageName, say, t } from '../lang/index.ts';
import { api } from './api.ts';
import { CenteringView } from './centering.tsx';
import { samePrint, type Store } from './store.ts';
import { BlobImage, Busy, CardName, Chips, day, Icon, LocalName, message, money, Notice, percent, Prices, Sell } from './ui.tsx';

const SORTS = [{ id: 'wert', label: 'sort_value' }, { id: 'edition', label: 'sort_edition' }, { id: 'datum', label: 'sort_date' }] as const;
const value = (e: Entry) => e.valuation?.valueEur == null ? t('not_available') : money(e.valuation.valueEur);

export function CollectionTab({ store, onOpen, onScan }: { store: Store; onOpen: (id: string) => void; onScan: () => void }) {
  const [all, setAll] = useState<Entry[] | null>(null), [error, setError] = useState('');
  const [key, setKey] = useState<SortKey>(() => (localStorage.getItem('sortierung') as SortKey | null) ?? 'datum'), [down, setDown] = useState(() => localStorage.getItem('richtung') !== 'auf');
  useEffect(() => { store.all().then(setAll, () => setError(de.collection_blocked)); }, []);
  useEffect(() => { localStorage.setItem('sortierung', key); localStorage.setItem('richtung', down ? 'ab' : 'auf'); }, [key, down]);
  if (error) return <main><h1>{t('tab_collection')}</h1><Notice kind="error">{say(error)}</Notice></main>;
  if (!all) return <main><h1>{t('tab_collection')}</h1><Busy text={t('collection_loading')} /></main>;
  if (!all.length) return <main class="empty"><h1>{t('tab_collection')}</h1><p>{t('collection_empty')}</p><button type="button" class="primary" onClick={onScan}><Icon name="camera" />{t('scan_first')}</button></main>;
  const priced = all.filter(e => e.valuation?.valueEur != null), total = priced.reduce((s, e) => s + e.valuation!.valueEur!, 0);
  return <main>
    <h1>{t('tab_collection')}</h1>
    <p class="total"><b>{money(total)}</b><span>{all.length === 1 ? t('one_card') : t('many_cards', { n: all.length })}, {t('value_raw')}{priced.length < all.length && `, ${t('without_price', { n: all.length - priced.length })}`}</span></p>
    <div class="sort"><Chips label={t('sort_by')} value={key} options={SORTS.map(s => ({ id: s.id as SortKey, label: t(s.label) }))} onPick={setKey} /><button type="button" onClick={() => setDown(!down)} aria-label={t(down ? 'sorted_down' : 'sorted_up')}><Icon name={down ? 'down' : 'up'} /></button></div>
    <ul class="entries">{sortEntries(all, key, down).map(e => {
      const n = samePrint(all, e).length;
      return <li key={e.id}><button type="button" onClick={() => onOpen(e.id)}>
        <BlobImage load={() => store.image(e.id, 'thumb')} alt="" />
        <span><b><CardName card={e.card} /></b><LocalName card={e.card} /><small><span lang={e.card.language}>{e.card.setName}</span>, {e.card.number || t('no_number')}</small><small>{say(e.variant.label)}, {languageName(e.card.language)}</small>
          <small>{key === 'edition' ? say(e.edition.booster ?? de.booster_unclear) : day(e.createdAt)}{n > 1 && <em>{t('copies', { n })}</em>}</small></span>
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
      if (!entry) return setError(de.entry_gone);
      setE(entry); setCard(await store.image(id, 'card') ?? null); setOthers(samePrint(await store.all(), entry).filter(o => o.id !== id));
    })().catch(() => setError(de.entry_blocked));
  }, [id]);
  const change = async (c: Partial<Entry>) => { try { const n = await store.update(id, c); if (n) setE(n); } catch { setError(de.change_failed); } };
  const refresh = async () => {
    if (!e) return;
    setBusy(true); setError('');
    try { await change({ valuation: await api.valuation(e.card.key, e.variant, { fresh: true }) }); } catch (x) { setError(`${message(x)}\n${de.prices_kept}`); }
    setBusy(false);
  };
  const remove = async () => { try { await store.remove(id); onBack(); } catch { setError(de.delete_failed); } };
  const m = e?.centering && (e.centering.manual || e.centering.frame === 'gefunden') ? measure(e.centering.lines) : null;
  return <main>
    <header class="bar"><button type="button" onClick={onBack}><Icon name="back" />{t('tab_collection')}</button></header>
    {error && <Notice kind="error">{say(error)}</Notice>}
    {!e ? !error && <Busy text={t('entry_loading')} /> : <>
      <h1><CardName card={e.card} /></h1><LocalName card={e.card} />
      <p class="meta"><span lang={e.card.language}>{e.card.setName}</span>, {e.card.number ? t('number', { n: e.card.number }) : t('number_unknown')}, {languageName(e.card.language)}, {say(e.variant.label)}</p>
      <BlobImage key={String(whole)} class="own" load={() => store.image(id, whole ? 'photo' : 'card')} alt={t('photo_of_card')} />
      <button type="button" class="link" onClick={() => setWhole(!whole)}>{t(whole ? 'show_cut' : 'show_whole')}</button>
      <Sell card={e.card} variant={e.variant} v={e.valuation} />
      <section class="panel"><h2>{t('prices')}</h2>
        {e.valuation ? <><Prices v={e.valuation} /><p class="fine">{t('asked_on', { day: day(e.valuation.fetchedAt) })}</p></> : <p>{t('no_prices_yet')}</p>}
        {busy ? <Busy text={t('refreshing')} /> : <button type="button" onClick={refresh}><Icon name="refresh" />{t('refresh')}</button>}
      </section>
      <section class="panel"><h2>{t('origin')}</h2>
        <dl class="facts"><dt>{t('booster')}</dt><dd>{say(e.edition.booster ?? de.unclear)}</dd><dt>{t('display')}</dt><dd>{say(e.edition.display ?? de.unclear)}</dd>{e.setDate && <><dt>{t('released')}</dt><dd>{day(e.setDate)}</dd></>}<dt>{t('scanned')}</dt><dd>{day(e.createdAt)}</dd></dl>
        <p class="fine">{say(e.edition.note)}</p>
      </section>
      {e.centering && card && <section class="panel"><h2>{t('centering')}{m && ` ${percent(m.leftRight.a)}/${percent(m.leftRight.b)}`}</h2><CenteringView card={card} value={e.centering} onChange={centering => change({ centering })} /></section>}
      {others.length > 0 && <section class="panel"><h2>{t('other_copies')}</h2><ul class="entries">{others.map(o => <li key={o.id}><button type="button" onClick={() => onOpen(o.id)}><BlobImage load={() => store.image(o.id, 'thumb')} alt="" /><span><b>{day(o.createdAt)}</b></span><strong>{value(o)}</strong></button></li>)}</ul></section>}
      {asking ? <Notice kind="warn" action={<div class="row"><button type="button" class="danger" onClick={remove}>{t('delete_final')}</button><button type="button" onClick={() => setAsking(false)}>{t('keep')}</button></div>}>{t('delete_warning')}</Notice>
        : <button type="button" class="danger" onClick={() => setAsking(true)}><Icon name="trash" />{t('delete_card')}</button>}
    </>}
  </main>;
}
