import { App as Native } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { api } from './api.ts';
import { CollectionTab, EntryView } from './collection.tsx';
import { ScanTab } from './scan.tsx';
import { Store } from './store.ts';
import './style.css';
import { Busy, day, Icon, message, Notice } from './ui.tsx';

type Catalog = { cards: number; prints: number; built: string };
type Tab = 'scannen' | 'sammlung' | 'einstellungen';
const TABS = [{ id: 'scannen', label: 'Scannen', icon: 'scan' }, { id: 'sammlung', label: 'Sammlung', icon: 'cards' }, { id: 'einstellungen', label: 'Einstellungen', icon: 'settings' }] as const;
const route = () => { const [tab, id] = location.hash.slice(1).split('/'); return { tab: (TABS.some(t => t.id === tab) ? tab : 'scannen') as Tab, id }; };
const go = (path: string) => { location.hash = path; };

function App() {
  const [at, setAt] = useState(route), [store, setStore] = useState<Store | null>(null), [error, setError] = useState(''), [catalog, setCatalog] = useState<Catalog | null>(null), [restored, setRestored] = useState<Blob | null>(null);
  useEffect(() => {
    const change = () => { setAt(route()); scrollTo(0, 0); };
    addEventListener('hashchange', change);
    Store.open().then(setStore, () => setError('Der Speicher der App lässt sich nicht öffnen. Ist auf dem Handy noch Platz frei?'));
    void navigator.storage?.persist?.();
    api.warmUp().then(setCatalog, e => setError(message(e)));
    if (Capacitor.isNativePlatform()) {
      void Native.addListener('backButton', ({ canGoBack }) => { if (canGoBack) history.back(); else void Native.exitApp(); });
      // Android darf die App beenden, während die Kamera offen ist; das Foto kommt dann beim Neustart hier an
      void Native.addListener('appRestoredResult', r => { const path = r.pluginId === 'Camera' && r.success && (r.data?.webPath ?? r.data?.results?.[0]?.webPath); if (path) void fetch(path).then(x => x.blob()).then(setRestored); });
    }
    return () => removeEventListener('hashchange', change);
  }, []);
  return <div class={`app ${at.tab}`}>
    {error && <Notice kind="error">{error}</Notice>}
    {!store ? !error && <Busy text="App wird gestartet …" /> : <>
      {/* bleibt geladen, damit ein Ergebnis beim Wechsel des Reiters nicht verloren geht */}
      <div hidden={at.tab !== 'scannen'}><ScanTab store={store} restored={restored} onSaved={id => go(`sammlung/${id}`)} /></div>
      {at.tab === 'sammlung' && (at.id ? <EntryView key={at.id} store={store} id={at.id} onBack={() => go('sammlung')} onOpen={id => go(`sammlung/${id}`)} /> : <CollectionTab store={store} onOpen={id => go(`sammlung/${id}`)} onScan={() => go('scannen')} />)}
      {at.tab === 'einstellungen' && <Settings catalog={catalog} />}
    </>}
    <nav>{TABS.map(t => <a key={t.id} href={`#${t.id}`} aria-current={t.id === at.tab ? 'page' : undefined}><Icon name={t.icon} />{t.label}</a>)}</nav>
  </div>;
}

function Settings({ catalog }: { catalog: Catalog | null }) {
  return <main><h1>Einstellungen</h1>
    <section class="panel"><h2>Daten und Lizenzen</h2>
      {catalog && <p>{catalog.cards.toLocaleString('de-DE')} Karten, {catalog.prints.toLocaleString('de-DE')} Drucke in 7 Sprachen, Stand {day(catalog.built)}. Neuere Sets kommen mit einer neuen App-Version.</p>}
      <p>Fotos und Sammlung liegen nur auf diesem Handy. Wenn du die App deinstallierst, sind sie weg.</p>
      <ul><li>Set-Listen und Setnummern: <a href="https://yugipedia.com" target="_blank" rel="noreferrer">Yugipedia</a>, CC BY-SA 4.0, und YGOJSON, MIT</li><li>Kartendaten und Bilder: <a href="https://ygoprodeck.com" target="_blank" rel="noreferrer">YGOPRODeck</a></li>
        <li>Preise: Cardmarket (tägliche Preisdatei) und TCGplayer (über TCGCSV), Wechselkurs von Frankfurter</li><li>Bildvergleich: DINOv2, Apache-2.0. Texterkennung: PaddleOCR, Apache-2.0</li></ul>
      <p class="fine">Inoffizielle App, keine Verbindung zu Konami, Cardmarket oder PSA. Kartenbilder © Konami.</p>
    </section>
  </main>;
}

render(<App />, document.getElementById('app')!);
