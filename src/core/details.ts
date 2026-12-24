import type { Catalog } from './catalog.ts';
import { RARITY_HINT } from './rarity.ts';
import { AppError } from './remote.ts';
import type { CardDetails, CardRef, Edition, EditionId, Option, SetInfo, Variant } from './types.ts';

export const EDITIONS: Record<EditionId, Option> = {
  '1st': { id: '1st', label: '1. Auflage', hint: 'Auf der Karte steht „1. Auflage“ oder „1st Edition“, links unter dem Bild oder ganz unten.' },
  unlimited: { id: 'unlimited', label: 'Unlimitiert', hint: 'Auf der Karte steht kein Auflagenhinweis.' },
  limited: { id: 'limited', label: 'Limitiert', hint: 'Auf der Karte steht „Limitierte Auflage“ oder „Limited Edition“.' },
};
export const UNKNOWN_RARITY = 'Seltenheit unbekannt';

export function toVariant(rarity: string, edition: EditionId | '', version?: number): Variant {
  return { id: `${rarity}|${edition}|${version ?? ''}`, label: [rarity, edition && EDITIONS[edition].label].filter(Boolean).join(', '), rarity, edition, ...(version && { version }) };
}

/** Aus welchem Booster und Display stammt die Karte? Nur was sich aus der Art des Sets sicher ableiten lässt. */
export function toEdition(set: SetInfo, name = set.name): Edition {
  const unclear = (note: string): Edition => ({ booster: null, display: null, clear: false, note });
  if (set.kind === 'booster') return set.boxed
    ? { booster: `Booster „${name}“`, display: `Display „${name}“`, clear: true, note: 'Manche Karten dieses Sets lagen auch in Special Editions oder Tins mit denselben Boostern.' }
    : { booster: `Booster „${name}“`, display: null, clear: false, note: 'Ob es zu diesem Booster ein eigenes Display gab, ist in den Daten nicht hinterlegt.' };
  return unclear({ deck: `Karte aus dem Deck „${name}“, nicht aus einem Booster.`, tin: `Karte aus einer Tin-Box („${name}“), nicht aus einem Display.`, turnier: `Karte aus einem Turnier-Booster („${name}“), der nicht im Display verkauft wurde.`, promo: `Promokarte („${name}“), nicht aus einem Booster.`, '': 'Keinem Booster oder Display eindeutig zuzuordnen.' }[set.kind]);
}

export function getDetails(catalog: Catalog, card: CardRef): CardDetails {
  const p = catalog.print(card.key);
  if (!p) throw new AppError(404, 'karte', 'Diese Karte gibt es im Katalog nicht.');
  const known = (p.set.editions[p.region] ?? []).filter((e): e is EditionId => e in EDITIONS);
  return {
    card, languages: catalog.languages(card), setDate: p.set.dates[p.region] ?? null, edition: toEdition(p.set, card.setName), versions: p.market?.open ?? [],
    rarities: (p.rarities.length ? p.rarities : [UNKNOWN_RARITY]).map(r => ({ id: r, label: r, hint: RARITY_HINT[r] ?? '' })),
    // Japanische Karten haben meist gar keinen Hinweis; ohne Angabe bleiben alle drei zur Wahl
    editions: (known.length ? known : Object.keys(EDITIONS) as EditionId[]).map(e => EDITIONS[e]),
  };
}
