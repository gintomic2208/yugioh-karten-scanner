import { Camera } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { useEffect, useRef, useState } from 'preact/hooks';
import { LANGUAGES, type CardDetails, type CardRef, type Centering, type EditionId, type Language, type ScanResult, type Valuation } from '../core/types.ts';
import { toVariant } from '../core/details.ts';
import { api } from './api.ts';
import { CenteringView } from './centering.tsx';
import { samePrint, type Store } from './store.ts';
import { BlobImage, Busy, CatalogImage, Chips, Icon, LANGUAGE_NAMES, message, Notice, Prices, Sell } from './ui.tsx';

/** Öffnet die Kamera-App bzw. Galerie. `null` heißt: abgebrochen. */
async function takePhoto(from: 'camera' | 'gallery'): Promise<Blob | null> {
  // Galerie immer über die WebView: chooseFromGallery des Plugins blieb unter Android 9 ohne Ergebnis hängen
  if (from === 'gallery' || !Capacitor.isNativePlatform()) return new Promise(ok => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = 'image/*'; if (from === 'camera') i.setAttribute('capture', 'environment');
    i.onchange = () => ok(i.files?.[0] ?? null); i.oncancel = () => ok(null); i.click();
  });
  try {
    const r = await Camera.takePhoto({ quality: 92, targetWidth: 3000, targetHeight: 3000, correctOrientation: true });
    if (!r.webPath) throw new Error('kein Foto');
    return await (await fetch(r.webPath)).blob();
  } catch (e) {
    const text = message(e);
    if (/cancel/i.test(text)) return null;
    if (/permission|access|denied/i.test(text)) throw new Error('Die App darf nicht auf die Kamera zugreifen. Erlaube es in den Android-Einstellungen unter Apps > Yu-Gi-Oh! Scanner > Berechtigungen, oder wähle ein Foto aus der Galerie.');
    throw new Error('Die Kamera hat kein Foto geliefert. Du kannst stattdessen ein Foto aus der Galerie wählen.');
  }
}

export function ScanTab({ store, restored, onSaved }: { store: Store; restored: Blob | null; onSaved: (id: string) => void }) {
  const [busy, setBusy] = useState(''), [error, setError] = useState(''), [result, setResult] = useState<ScanResult | null>(null), [run, setRun] = useState(0);
  const work = async (text: string, job: () => Promise<ScanResult | null>) => {
    setError(''); setBusy(text);
    try { const r = await job(); if (r) { setResult(r); setRun(n => n + 1); scrollTo(0, 0); } } catch (e) { setError(message(e)); }
    setBusy('');
  };
  const scan = (blob: Blob) => work('Karte wird erkannt …', () => api.scan(blob));
  const shoot = async (from: 'camera' | 'gallery') => {
    setError('');
    try { const b = await takePhoto(from); if (b) await scan(b); } catch (e) { setError(message(e)); }
  };
  useEffect(() => { if (restored) void scan(restored); }, [restored]);

  if (!result) return <main class="home">
    <h1>Was ist deine Karte wert?</h1>
    <div class="frame">
      {busy ? <Busy text={busy} /> : <>
        <button type="button" class="primary" onClick={() => shoot('camera')}><Icon name="camera" />Karte fotografieren</button>
        <button type="button" onClick={() => shoot('gallery')}><Icon name="image" />Foto auswählen</button>
      </>}
    </div>
    {error ? <Notice kind="error">{error}</Notice> : <p class="tip">Leg die Karte flach und ohne Hülle auf einen einfarbigen Untergrund. Alle vier Ecken müssen im Bild sein.</p>}
  </main>;

  return <main>
    <header class="bar"><button type="button" onClick={() => { setResult(null); setError(''); }}><Icon name="back" />Neu</button><h1>Ergebnis</h1></header>
    {error && <Notice kind="error">{error}</Notice>}
    {busy ? <Busy text={busy} /> : <Result key={run} store={store} r={result} onSaved={id => { setResult(null); onSaved(id); }} onRetake={() => shoot('camera')} onSelect={i => work('Karte wird erkannt …', () => api.select(i))} />}
  </main>;
}

function Result({ store, r, onSaved, onRetake, onSelect }: { store: Store; r: ScanResult; onSaved: (id: string) => void; onRetake: () => void; onSelect: (i: number) => void }) {
  const found = r.recognition;
  const [card, setCard] = useState<CardRef | null>(found?.sure ? found.candidates[0]!.card : null);
  const [centering, setCentering] = useState(r.centering);
  return <>
    <Photo r={r} onSelect={onSelect} />
    {r.issues.map(i => <Notice key={i.code} kind={i.severity === 'stop' ? 'error' : 'warn'}>{i.text}</Notice>)}
    {r.issues.some(i => i.code !== 'mehrere') && <button type="button" onClick={onRetake}><Icon name="camera" />Neu fotografieren</button>}
    {r.card && (card
      ? <CardPanel key={card.key} store={store} card={card} r={r} centering={centering} onSaved={onSaved} onCard={setCard} onOther={() => setCard(null)} />
      : <Choose r={r} onPick={setCard} />)}
    {r.card && centering && <section class="panel"><h2>Centering</h2><CenteringView card={r.card} value={centering} onChange={setCentering} /></section>}
  </>;
}

function Photo({ r, onSelect }: { r: ScanResult; onSelect: (i: number) => void }) {
  return <div class="photo" style={{ aspectRatio: `${r.width} / ${r.height}`, maxWidth: `calc(46vh * ${r.width / r.height})` }}><BlobImage load={r.photo} alt="Dein Foto" />
    <svg viewBox={`0 0 ${r.width} ${r.height}`}>{r.quads.map((q, i) => <polygon key={i} points={q.map(p => p.join()).join(' ')} class={i === r.selected ? 'on' : ''} {...i !== r.selected && { role: 'button', tabIndex: 0, 'aria-label': `Karte ${i + 1} auswerten`, onClick: () => onSelect(i), onKeyDown: (e: KeyboardEvent) => e.key === 'Enter' && onSelect(i) }} />)}</svg>
  </div>;
}

function Choose({ r, onPick }: { r: ScanResult; onPick: (c: CardRef) => void }) {
  const list = r.recognition?.candidates ?? [];
  const known = r.recognition?.known;
  return <section class="panel">
    <h2>{known ? `Erkannt: ${known}` : list.length ? 'Welche Karte ist es?' : 'Karte nicht erkannt'}</h2>
    <p>{known ? 'Nur der genaue Druck ist offen. Vergleiche die Setnummer auf deiner Karte (rechts unter dem Bild, zum Beispiel LOB-DE001) und wähle sie aus.' : list.length ? 'Die Erkennung ist nicht eindeutig. Vergleiche Bild und Setnummer mit deiner Karte.' : 'Suche die Karte über Namen oder Setnummer.'}</p>
    <CardList cards={list.map(c => c.card)} onPick={onPick} />
    <Search onPick={onPick} open={!list.length} />
  </section>;
}

export const CardList = ({ cards, onPick }: { cards: CardRef[]; onPick: (c: CardRef) => void }) => <ul class="cards">{cards.map(c =>
  <li key={c.key}><button type="button" onClick={() => onPick(c)}><CatalogImage picture={c.picture} alt="" /><span><b>{c.name}</b>{c.language === 'ja' && <small>{c.englishName}</small>}<small>{c.setName}</small><small>{c.number || 'ohne Nummer'}, {LANGUAGE_NAMES[c.language]}</small></span></button></li>)}</ul>;

export function Search({ onPick, open }: { onPick: (c: CardRef) => void; open: boolean }) {
  const [text, setText] = useState(''), [language, setLanguage] = useState<Language | ''>(''), [cards, setCards] = useState<CardRef[] | null>(null), [error, setError] = useState('');
  useEffect(() => {
    if (text.trim().length < 2) { setCards(null); return; }
    let current = true;
    const t = setTimeout(() => api.search(text, language || undefined).then(c => { if (current) { setCards(c); setError(''); } }, e => { if (current) setError(message(e)); }), 250);
    return () => { current = false; clearTimeout(t); };
  }, [text, language]);
  return <details class="search" open={open}><summary>Selbst suchen</summary>
    <div class="fields"><label>Name, Set oder Setnummer<input type="search" value={text} placeholder="z. B. LOB-DE001" onInput={e => setText(e.currentTarget.value)} /></label>
      <label>Sprache<select value={language} onChange={e => setLanguage(e.currentTarget.value as Language | '')}><option value="">Alle</option>{LANGUAGES.map(l => <option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}</select></label></div>
    {error && <Notice kind="error">{error}</Notice>}
    {cards && (cards.length ? <CardList cards={cards} onPick={onPick} /> : <p>Nichts gefunden. Versuche nur den Namen oder nur die Setnummer, zum Beispiel „LOB-DE001“.</p>)}
  </details>;
}

function CardPanel({ store, card, r, centering, onSaved, onCard, onOther }: {
  store: Store; card: CardRef; r: ScanResult; centering: Centering | null; onSaved: (id: string) => void; onCard: (c: CardRef) => void; onOther: () => void;
}) {
  const [details, setDetails] = useState<CardDetails | null>(null), [rarity, setRarity] = useState<string | null>(null), [edition, setEdition] = useState<EditionId | null>(null), [version, setVersion] = useState<number | undefined>();
  const [valuation, setValuation] = useState<Valuation | null>(null), [error, setError] = useState(''), [attempt, setAttempt] = useState(0), [copies, setCopies] = useState(0), [saving, setSaving] = useState(false);
  const wanted = useRef(''), read = r.recognition?.edition ?? null;
  useEffect(() => {
    let current = true; setError('');
    api.details(card.key).then(d => {
      if (!current) return;
      setDetails(d);
      if (d.rarities.length === 1) setRarity(d.rarities[0]!.id);
      if (d.editions.length === 1) setEdition(d.editions[0]!.id as EditionId); else if (d.editions.some(e => e.id === read)) setEdition(read);
    }, e => { if (current) setError(message(e)); });
    return () => { current = false; };
  }, [attempt]);
  const variant = rarity && edition ? toVariant(rarity, edition, version) : null;
  useEffect(() => {
    if (!variant) return;
    const id = wanted.current = `${variant.id}/${attempt}`; setValuation(null); setCopies(0); setError('');
    api.valuation(card.key, variant, {}).then(v => { if (wanted.current === id) setValuation(v); }, e => { if (wanted.current === id) setError(message(e)); });
  }, [variant?.id, attempt]);

  const pickLanguage = async (l: Language) => { try { const c = await api.inLanguage(card.key, l); if (c) onCard(c); } catch (e) { setError(message(e)); } };
  const save = async (extra: boolean) => {
    if (!details || !variant || !r.card || !r.thumb) return;
    setSaving(true); setError('');
    try {
      const same = samePrint(await store.all(), { card, variant }).length;
      if (same && !extra) { setCopies(same); setSaving(false); return; }
      const id = crypto.randomUUID();
      await store.add({ id, createdAt: new Date().toISOString(), card, variant, edition: details.edition, setDate: details.setDate, valuation, centering }, { photo: r.photo, card: r.card, thumb: r.thumb });
      onSaved(id);
    } catch (e) { console.error(e); setError('Die Karte konnte nicht gespeichert werden. Ist auf dem Handy noch Speicher frei?'); setSaving(false); }
  };
  const hint = (list: { id: string; hint: string }[], id: string | null) => { const h = list.find(o => o.id === id)?.hint; return h && <p class="fine">{h}</p>; };
  return <><section class="panel">
    <h2>{card.name}</h2>
    <p class="meta">{card.setName}, Nr. {card.number || 'unbekannt'}, {LANGUAGE_NAMES[card.language]}</p>
    <button type="button" class="link" onClick={onOther}>Andere Karte wählen</button>
    {details && details.languages.length > 1 && <><h3>Sprache</h3><Chips label="Sprache" value={card.language} options={details.languages.map(l => ({ id: l, label: LANGUAGE_NAMES[l] }))} onPick={pickLanguage} /></>}
    {!details && !error && <Busy text="Kartendaten werden geladen …" />}
    {details && <>
      <h3>{rarity ? 'Seltenheit' : 'Welche Seltenheit hat deine Karte?'}</h3>
      {!rarity && <p class="fine">Davon hängt der Preis stark ab. Auf einem Foto ist der Glanz nicht sicher zu erkennen, deshalb entscheidest du.</p>}
      <Chips label="Seltenheit" value={rarity} options={details.rarities} onPick={setRarity} />
      {rarity ? hint(details.rarities, rarity) : details.rarities.map(o => o.hint && <p class="fine" key={o.id}><b>{o.label}:</b> {o.hint}</p>)}
      <h3>{edition ? 'Auflage' : 'Welche Auflage hast du?'}</h3>
      <Chips label="Auflage" value={edition} options={details.editions as { id: EditionId; label: string }[]} onPick={setEdition} />
      {edition ? hint(details.editions, edition) : details.editions.map(o => <p class="fine" key={o.id}><b>{o.label}:</b> {o.hint}</p>)}
      {details.versions.length > 1 && <><h3>Cardmarket-Fassung</h3>
        <p class="fine">Cardmarket führt diese Karte in {details.versions.length} Fassungen, etwa für andere Regionen oder Seltenheiten. Sieh sie dir an und wähle deine, sonst gibt es keinen Cardmarket-Preis.</p>
        <ul>{details.versions.map((id, n) => <li key={id}><a href={`https://www.cardmarket.com/de/YuGiOh/Products?idProduct=${id}`} target="_blank" rel="noreferrer">Fassung {n + 1} ansehen</a></li>)}</ul>
        <Chips label="Cardmarket-Fassung" value={version ? String(version) : null} options={details.versions.map((id, n) => ({ id: String(id), label: `Fassung ${n + 1}` }))} onPick={id => setVersion(Number(id))} /></>}
    </>}
    {error && <Notice kind="error" action={<button type="button" onClick={() => setAttempt(n => n + 1)}>Erneut versuchen</button>}>{error}</Notice>}
    {variant && !valuation && !error && <Busy text="Preise werden geladen …" />}
    {valuation && <Prices v={valuation} />}
    {copies > 0 && <Notice kind="warn" action={<div class="row"><button type="button" class="primary" onClick={() => save(true)}>Weiteres Exemplar speichern</button><button type="button" onClick={() => setCopies(0)}>Abbrechen</button></div>}>Diese Karte ist schon {copies === 1 ? 'einmal' : `${copies}-mal`} in deiner Sammlung.</Notice>}
    {variant && !copies && <button type="button" class="primary wide" disabled={saving || !valuation && !error} onClick={() => save(false)}>{valuation || !error ? 'In Sammlung speichern' : 'Ohne Preise speichern'}</button>}
  </section>
    {variant && (valuation || error) && <Sell card={card} variant={variant} v={valuation} />}
  </>;
}
