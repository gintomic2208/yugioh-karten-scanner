import type { Cache } from '../core/remote.ts';
import type { Entry } from '../core/types.ts';

export type Photos = { photo: Blob; card: Blob; thumb: Blob };
const DB = 'sammlung';

const done = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const finished = (t: IDBTransaction) => new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });

/** Sammlung, Fotos und Preis-Zwischenspeicher in der Datenbank der App. Angaben und Fotos liegen getrennt, damit die Liste schnell lädt. */
export class Store implements Cache {
  private db: IDBDatabase;
  private constructor(db: IDBDatabase) { this.db = db; }

  static async open(): Promise<Store> {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('karten', { keyPath: 'id' });
      r.result.createObjectStore('fotos');
      r.result.createObjectStore('abrufe');
    };
    return new Store(await done(r));
  }
  close() { this.db.close(); }

  all(): Promise<Entry[]> { return done(this.db.transaction('karten').objectStore('karten').getAll()); }
  get(id: string): Promise<Entry | undefined> { return done(this.db.transaction('karten').objectStore('karten').get(id)); }

  /** Angaben und Fotos werden zusammen gespeichert oder gar nicht. */
  async add(entry: Entry, photos: Photos): Promise<void> {
    const t = this.db.transaction(['karten', 'fotos'], 'readwrite');
    t.objectStore('karten').add(entry);
    const f = t.objectStore('fotos');
    f.add(photos.photo, `${entry.id}/photo`); f.add(photos.card, `${entry.id}/card`); f.add(photos.thumb, `${entry.id}/thumb`);
    await finished(t);
  }
  /** Ändert nur vorhandene Karten: Eine Preisabfrage darf eine inzwischen gelöschte Karte nicht zurückholen. */
  async update(id: string, change: Partial<Omit<Entry, 'id'>>): Promise<Entry | undefined> {
    const t = this.db.transaction('karten', 'readwrite'), s = t.objectStore('karten'), old = await done<Entry | undefined>(s.get(id));
    const next = old && { ...old, ...change };
    if (next) s.put(next);
    await finished(t);
    return next;
  }
  async remove(id: string): Promise<void> {
    const t = this.db.transaction(['karten', 'fotos'], 'readwrite');
    t.objectStore('karten').delete(id);
    for (const k of ['photo', 'card', 'thumb']) t.objectStore('fotos').delete(`${id}/${k}`);
    await finished(t);
  }
  image(id: string, kind: keyof Photos): Promise<Blob | undefined> { return done(this.db.transaction('fotos').objectStore('fotos').get(`${id}/${kind}`)); }

  cacheGet(url: string): Promise<{ body: string; at: string } | undefined> { return done(this.db.transaction('abrufe').objectStore('abrufe').get(url)); }
  async cacheSet(url: string, body: string, at: string): Promise<void> {
    const t = this.db.transaction('abrufe', 'readwrite'); t.objectStore('abrufe').put({ body, at }, url); await finished(t);
  }
}

/** Gleicher Druck: dieselbe Karte in derselben Sprache und Variante. */
export const samePrint = (all: Entry[], e: { card: Entry['card']; variant: { id: string } }) => all.filter(o => o.card.key === e.card.key && o.variant.id === e.variant.id);
