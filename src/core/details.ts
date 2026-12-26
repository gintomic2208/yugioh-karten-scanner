import type { Catalog } from './catalog.ts';
import { de, fill } from '../lang/de.ts';
import { RARITY_HINT } from './rarity.ts';
import { AppError } from './remote.ts';
import type { CardDetails, CardRef, Edition, EditionId, Option, SetInfo, Variant } from './types.ts';

export const EDITIONS: Record<EditionId, Option> = {
  '1st': { id: '1st', label: de.edition_1st, hint: de.hint_1st },
  unlimited: { id: 'unlimited', label: de.edition_unlimited, hint: de.hint_unlimited },
  limited: { id: 'limited', label: de.edition_limited, hint: de.hint_limited },
};
export const UNKNOWN_RARITY = de.rarity_unknown;

export function toVariant(rarity: string, edition: EditionId | '', version?: number): Variant {
  return { id: `${rarity}|${edition}|${version ?? ''}`, label: [rarity, edition && EDITIONS[edition].label].filter(Boolean).join(', '), rarity, edition, ...(version && { version }) };
}

/** Aus welchem Booster und Display stammt die Karte? Nur was sich aus der Art des Sets sicher ableiten lässt. */
export function toEdition(set: SetInfo, name = set.name): Edition {
  const unclear = (note: string): Edition => ({ booster: null, display: null, clear: false, note });
  if (set.kind === 'booster') return set.boxed
    ? { booster: fill(de.booster_of, { set: name }), display: fill(de.display_of, { set: name }), clear: true, note: de.origin_boxed }
    : { booster: fill(de.booster_of, { set: name }), display: null, clear: false, note: de.origin_unboxed };
  return unclear(fill({ deck: de.origin_deck, tin: de.origin_tin, turnier: de.origin_tournament, promo: de.origin_promo, '': de.origin_none }[set.kind], { set: name }));
}

export function getDetails(catalog: Catalog, card: CardRef): CardDetails {
  const p = catalog.print(card.key);
  if (!p) throw new AppError(404, 'karte', de.card_unknown);
  const known = (p.set.editions[p.region] ?? []).filter((e): e is EditionId => e in EDITIONS);
  return {
    card, languages: catalog.languages(card), setDate: p.set.dates[p.region] ?? null, edition: toEdition(p.set, card.setName), versions: p.market?.open ?? [],
    rarities: (p.rarities.length ? p.rarities : [UNKNOWN_RARITY]).map(r => ({ id: r, label: r, hint: RARITY_HINT[r] ?? '' })),
    // Japanische Karten haben meist gar keinen Hinweis; ohne Angabe bleiben alle drei zur Wahl
    editions: (known.length ? known : Object.keys(EDITIONS) as EditionId[]).map(e => EDITIONS[e]),
  };
}
