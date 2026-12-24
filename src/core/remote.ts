/** Dauerhafter Zwischenspeicher für Antworten der Preisquellen. */
export type Cache = { cacheGet(url: string): Promise<{ body: string; at: string } | undefined>; cacheSet(url: string, body: string, at: string): Promise<void> };

/** Fehler mit einer Meldung, die direkt angezeigt werden kann. */
export class AppError extends Error {
  readonly status: number; readonly code: string;
  constructor(status: number, code: string, message: string) { super(message); this.status = status; this.code = code; }
}

export type Fetched<T> = { data: T; at: string; stale: boolean };
type Options = { maxAgeMs: number; headers?: Record<string, string>; source: string; fetcher?: typeof fetch };

const running = new Map<string, Promise<Fetched<any>>>();

/** Holt JSON über den lokalen Zwischenspeicher. Ohne Netz oder bei Limits gelten alte Daten, als solche markiert. */
export function getJson<T>(store: Cache, url: string, o: Options): Promise<Fetched<T | null>> {
  let job = running.get(url);
  if (!job) running.set(url, job = load<T>(store, url, o).finally(() => running.delete(url)));
  return job;
}

async function load<T>(store: Cache, url: string, { maxAgeMs, headers, source, fetcher = fetch }: Options): Promise<Fetched<T | null>> {
  const cached = await store.cacheGet(url);
  if (cached && Date.now() - Date.parse(cached.at) < maxAgeMs) return { data: JSON.parse(cached.body), at: cached.at, stale: false };
  const fallback = (e: AppError) => { if (cached) return { data: JSON.parse(cached.body) as T, at: cached.at, stale: true }; throw e; };
  let res: Response;
  try { res = await fetcher(url, { headers: { accept: 'application/json', ...headers }, signal: AbortSignal.timeout(15000) }); }
  catch { return fallback(new AppError(503, 'offline', `${source} ist nicht erreichbar. Bitte die Internetverbindung prüfen.`)); }
  if (res.status === 429) {
    const s = Number(res.headers.get('retry-after'));
    return fallback(new AppError(429, 'limit', `Das Abfragelimit von ${source} ist erreicht.${s > 0 ? ` Wieder möglich in etwa ${s > 5400 ? Math.round(s / 3600) + ' Stunden' : Math.max(1, Math.ceil(s / 60)) + ' Minuten'}.` : ' Bitte später erneut versuchen.'}`));
  }
  if (res.status === 401 || res.status === 403) throw new AppError(502, 'abgelehnt', `${source} hat die Abfrage abgelehnt.`);
  if (res.status !== 404 && !res.ok) return fallback(new AppError(502, 'quelle', `${source} antwortet gerade nicht richtig (Fehler ${res.status}).`));
  let data: T | null = null;
  if (res.status !== 404) {
    try { data = await res.json() as T; } catch { return fallback(new AppError(502, 'quelle', `${source} hat eine unlesbare Antwort geschickt.`)); }
  }
  const at = new Date().toISOString();
  // Voller Speicher darf keine Preisabfrage verhindern
  await store.cacheSet(url, JSON.stringify(data), at).catch(() => {});
  return { data, at, stale: false };
}
