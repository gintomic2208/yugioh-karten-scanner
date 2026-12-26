// Ergänzt im fertigen Katalog Kartennamen, die YGOPRODeck und YGOJSON nicht führen, aus den Kartenseiten von Yugipedia. Nach build-catalog.ts ausführen.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CatalogData } from '../src/core/catalog.ts';

const TEXTS = ['de', 'fr', 'it', 'es', 'pt', 'ja'] as const; // Reihenfolge der Namen in catalog.json
/** Offizielle Namen aus dem Quelltext einer Kartenseite, ohne Lesehilfen und Auszeichnung. */
export function namesOf(page: string): Partial<Record<typeof TEXTS[number], string>> {
  const out: ReturnType<typeof namesOf> = {};
  for (const l of TEXTS) {
    const name = new RegExp(`^\\|\\s*${l}_name\\s*=[ \\t]*(.*)$`, 'm').exec(page)?.[1]!.replace(/\{\{ruby\|([^|{}]*)\|[^{}]*\}\}/gi, '$1').replace(/<ref.*|<[^>]*>|'{2,}/g, '').trim();
    if (name && !/[{}[\]|]/.test(name)) out[l] = name;
  }
  return out;
}

if (import.meta.main) {
  const file = join(import.meta.dirname, '../assets/index/catalog.json'), data = JSON.parse(readFileSync(file, 'utf8')) as CatalogData;
  const missing = () => data.cards.filter(c => TEXTS.some((_, i) => !c[2][i]));
  const load = async (cards: CatalogData['cards'], suffix: string) => {
    for (let i = 0; i < cards.length; i += 50) {
      const part = cards.slice(i, i + 50), q = new URLSearchParams({ format: 'json', formatversion: '2', action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: part.map(c => c[1].replaceAll('#', '') + suffix).join('|') });
      const r = await fetch('https://yugipedia.com/api.php', { method: 'POST', body: q, headers: { 'user-agent': 'YuGiOhScanner/1.0 (catalog build)' }, signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error(`Yugipedia: ${r.status}`);
      for (const p of (await r.json()).query.pages) {
        const text: string = p.revisions?.[0].slots.main.content ?? '', password = Number(/^\|\s*password\s*=\s*(\d+)/m.exec(text)?.[1]);
        // Nur über den Kartencode zuordnen: Gleichnamige Seiten beschreiben auch Figuren oder Themen
        const card = password && part.find(c => c[0] === password || c[3].includes(password) || c[4].includes(password));
        if (card) for (const [l, name] of Object.entries(namesOf(text))) card[2][TEXTS.indexOf(l as 'de')] ||= name;
      }
      await new Promise(ok => setTimeout(ok, 1100)); // Yugipedia bittet um höchstens eine Abfrage je Sekunde
    }
  };
  const count = () => TEXTS.map((l, i) => `${l} ${data.cards.filter(c => !c[2][i]).length}`).join(', ');
  console.log('Ohne Namen:', count());
  await load(missing(), ''); await load(missing(), ' (card)');
  console.log('Jetzt:     ', count());
  writeFileSync(file, JSON.stringify(data));
}
