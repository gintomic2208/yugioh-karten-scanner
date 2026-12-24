import type { Entry } from './types.ts';

export type SortKey = 'wert' | 'edition' | 'datum';
const byName = (a: string, b: string) => a.localeCompare(b, 'de', { numeric: true });

/** Karten ohne Wert bzw. ohne eindeutigen Booster stehen in beiden Richtungen am Ende. */
export function sortEntries(entries: Entry[], key: SortKey, descending: boolean): Entry[] {
  const sign = descending ? -1 : 1;
  const last = (a: boolean, b: boolean) => Number(a) - Number(b);
  const newest = (a: Entry, b: Entry) => b.createdAt.localeCompare(a.createdAt);
  return entries.toSorted((a, b) => {
    if (key === 'datum') return sign * a.createdAt.localeCompare(b.createdAt);
    if (key === 'wert') {
      const x = a.valuation?.valueEur ?? null, y = b.valuation?.valueEur ?? null;
      return last(x === null, y === null) || sign * ((x ?? 0) - (y ?? 0)) || newest(a, b);
    }
    const x = a.edition.booster, y = b.edition.booster;
    return last(!x, !y) || sign * (byName(a.card.setName, b.card.setName) || byName(a.card.number, b.card.number)) || newest(a, b);
  });
}
