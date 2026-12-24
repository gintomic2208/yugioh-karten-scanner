import { CapacitorHttp } from '@capacitor/core';
import type { Api } from './worker.ts';

const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
const open = new Map<number, { ok: (v: never) => void; no: (e: Error) => void }>();
let next = 0;
// Quellen ohne CORS-Freigabe gehen an der WebView vorbei direkt über Android
async function direct({ http, url, headers }: { http: number; url: string; headers: Record<string, string> }) {
  try {
    const r = await CapacitorHttp.get({ url, headers, connectTimeout: 15000, readTimeout: 20000, disableRedirects: true, responseType: 'text' });
    worker.postMessage({ http, status: r.status, headers: r.headers, body: typeof r.data === 'string' ? r.data : JSON.stringify(r.data) });
  } catch { worker.postMessage({ http, status: 0 }); }
}
worker.onmessage = ({ data }) => { if (data.helper) return helper(); if (data.http) return void direct(data); const p = open.get(data.id); open.delete(data.id); if (data.error) p?.no(new Error(data.error.message)); else p?.ok(data.value as never); };
const failed = () => { for (const p of open.values()) p.no(new Error('Die Erkennung konnte nicht starten. Bitte die App neu öffnen und Android System WebView aktualisieren.')); open.clear(); };
worker.onerror = failed;
// Helfer starten hier und reden über einen eigenen Kanal mit dem Haupt-Worker: Nicht jede WebView erlaubt Worker aus Workern
function helper() {
  const h = new Worker(new URL('./model-worker.ts', import.meta.url), { type: 'module' }), { port1, port2 } = new MessageChannel();
  h.onerror = failed; h.postMessage(port1, [port1]);
  worker.postMessage({ port: port2 }, [port2]);
}

export const api = new Proxy({} as Api, { get: (_, name) => (...args: unknown[]) => new Promise((ok, no) => { open.set(++next, { ok, no }); worker.postMessage({ id: next, name, args }); }) });
