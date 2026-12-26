import { App as Native } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { de } from '../lang/de.ts';
import { FLAG, getUi, isUi, locale, say, setUi, t, UI, type Ui } from '../lang/index.ts';
import { api } from './api.ts';
import { CollectionTab, EntryView } from './collection.tsx';
import { ScanTab } from './scan.tsx';
import { Store } from './store.ts';
import './style.css';
import { Busy, Chips, day, Icon, message, Notice, Rich } from './ui.tsx';

type Catalog = { cards: number; prints: number; built: string };
type Tab = 'scannen' | 'sammlung' | 'spenden' | 'einstellungen';
const TABS = [{ id: 'scannen', label: 'tab_scan', icon: 'scan' }, { id: 'sammlung', label: 'tab_collection', icon: 'cards' }, { id: 'spenden', label: 'tab_donate', icon: 'heart' }, { id: 'einstellungen', label: 'tab_settings', icon: 'settings' }] as const;
const route = () => { const [tab, id] = location.hash.slice(1).split('/'); return { tab: (TABS.some(x => x.id === tab) ? tab : 'scannen') as Tab, id }; };
const go = (path: string) => { location.hash = path; };

/** Beim ersten Start noch leer: Dann fragt die App einmal nach der Sprache. */
const LANGUAGE = 'app-sprache', stored = localStorage.getItem(LANGUAGE);
const use = (l: Ui) => { setUi(l); document.documentElement.lang = l; };
use(isUi(stored) ? stored : navigator.languages.map(l => l.slice(0, 2)).find(isUi) ?? 'en');
const LanguageChips = ({ onPick }: { onPick: (l: Ui) => void }) => <Chips label={t('language')} value={getUi()} options={(Object.keys(UI) as Ui[]).map(l => ({ id: l, label: `${FLAG[l]} ${UI[l]}` }))} onPick={onPick} />;

function App() {
  const [asked, setAsked] = useState(isUi(stored)), [, setLanguage] = useState(getUi());
  // Zeichnet alles neu, geladene Ergebnisse bleiben dabei erhalten
  const pick = (l: Ui) => { use(l); setLanguage(l); };
  const save = (l: Ui) => { localStorage.setItem(LANGUAGE, l); pick(l); };
  const [at, setAt] = useState(route), [store, setStore] = useState<Store | null>(null), [error, setError] = useState(''), [catalog, setCatalog] = useState<Catalog | null>(null), [restored, setRestored] = useState<Blob | null>(null);
  useEffect(() => {
    const change = () => { setAt(route()); scrollTo(0, 0); };
    addEventListener('hashchange', change);
    Store.open().then(setStore, () => setError(de.storage_blocked));
    void navigator.storage?.persist?.();
    api.warmUp().then(setCatalog, e => setError(message(e)));
    if (Capacitor.isNativePlatform()) {
      void Native.addListener('backButton', ({ canGoBack }) => { if (canGoBack) history.back(); else void Native.exitApp(); });
      // Android darf die App beenden, während die Kamera offen ist; das Foto kommt dann beim Neustart hier an
      void Native.addListener('appRestoredResult', r => { const path = r.pluginId === 'Camera' && r.success && (r.data?.webPath ?? r.data?.results?.[0]?.webPath); if (path) void fetch(path).then(x => x.blob()).then(setRestored); });
    }
    return () => removeEventListener('hashchange', change);
  }, []);
  if (!asked) return <main class="empty welcome"><img src="/icons/icon-192.png" alt="" width="96" height="96" /><h1>{t('language_choose')}</h1><LanguageChips onPick={pick} /><p class="fine">{t('language_hint')}</p>
    <button type="button" class="primary" onClick={() => { save(getUi()); setAsked(true); }}>{t('next')}</button></main>;
  return <div class={`app ${at.tab}`}>
    {error && <Notice kind="error">{say(error)}</Notice>}
    {!store ? !error && <Busy text={t('app_starting')} /> : <>
      {/* bleibt geladen, damit ein Ergebnis beim Wechsel des Reiters nicht verloren geht */}
      <div hidden={at.tab !== 'scannen'}><ScanTab store={store} restored={restored} onSaved={id => go(`sammlung/${id}`)} /></div>
      {at.tab === 'sammlung' && (at.id ? <EntryView key={at.id} store={store} id={at.id} onBack={() => go('sammlung')} onOpen={id => go(`sammlung/${id}`)} /> : <CollectionTab store={store} onOpen={id => go(`sammlung/${id}`)} onScan={() => go('scannen')} />)}
      {at.tab === 'spenden' && <main class="empty"><h1>{t('donate')}</h1><p>{t('donate_about')}</p><a class="button primary" href="https://www.paypal.com/paypalme/gintomic2208" target="_blank" rel="noreferrer"><Icon name="out" />{t('donate_button')}</a></main>}
      {at.tab === 'einstellungen' && <Settings catalog={catalog} onLanguage={save} />}
    </>}
    <nav>{TABS.map(x => <a key={x.id} href={`#${x.id}`} aria-current={x.id === at.tab ? 'page' : undefined}><Icon name={x.icon} />{t(x.label)}</a>)}</nav>
  </div>;
}

function Settings({ catalog, onLanguage }: { catalog: Catalog | null; onLanguage: (l: Ui) => void }) {
  return <main><h1>{t('tab_settings')}</h1>
    <section class="panel"><h2>{t('language')}</h2><LanguageChips onPick={onLanguage} /></section>
    <section class="panel"><h2>{t('data')}</h2>
      {catalog && <p>{t('catalog', { cards: catalog.cards.toLocaleString(locale()), prints: catalog.prints.toLocaleString(locale()), day: day(catalog.built) })}</p>}
      <p>{t('data_local')}</p>
      <ul><li><Rich text={t('license_lists')}><a href="https://yugipedia.com" target="_blank" rel="noreferrer">Yugipedia</a></Rich></li><li><Rich text={t('license_cards')}><a href="https://ygoprodeck.com" target="_blank" rel="noreferrer">YGOPRODeck</a></Rich></li>
        <li>{t('license_prices')}</li><li>{t('license_models')}</li></ul>
      <p class="fine">{t('unofficial')}</p>
    </section>
  </main>;
}

render(<App />, document.getElementById('app')!);
