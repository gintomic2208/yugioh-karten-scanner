import { de } from '../lang/de.ts';

/** Einheitliche Namen der Seltenheiten; die Quellen mischen Kürzel, Schreibweisen und Sammelbegriffe. */
const SHORT: Record<string, string> = {
  C: 'Common', NR: 'Short Print', SP: 'Short Print', SSP: 'Super Short Print', R: 'Rare', SR: 'Super Rare', UR: 'Ultra Rare', ScR: 'Secret Rare', UtR: 'Ultimate Rare', GR: 'Ghost Rare', PScR: 'Prismatic Secret Rare', QCScR: 'Quarter Century Secret Rare',
  PlScR: 'Platinum Secret Rare', CR: "Collector's Rare", StR: 'Starlight Rare', SFR: 'Starfoil Rare', SHR: 'Shatterfoil Rare', MSR: 'Mosaic Rare', GUR: 'Gold Rare', GScR: 'Gold Secret Rare', PGR: 'Premium Gold Rare', GGR: 'Ghost/Gold Rare',
  EScR: 'Extra Secret Rare', HGR: 'Holographic Rare', '20ScR': '20th Secret Rare', NPR: 'Normal Parallel Rare', RPR: 'Rare Parallel Rare', SPR: 'Super Parallel Rare', UPR: 'Ultra Parallel Rare', ScPR: 'Secret Parallel Rare',
  DNPR: 'Duel Terminal Normal Parallel Rare', DNRPR: 'Duel Terminal Normal Rare Parallel Rare', DRPR: 'Duel Terminal Rare Parallel Rare', DSPR: 'Duel Terminal Super Parallel Rare', DUPR: 'Duel Terminal Ultra Parallel Rare', DScPR: 'Duel Terminal Secret Parallel Rare',
  URPR: 'Ultra Rare (Pharaoh’s Rare)', KCC: 'Kaiba Corporation Common', KCR: 'Kaiba Corporation Rare', KCUR: 'Kaiba Corporation Ultra Rare', MLR: 'Millennium Rare', AltR: 'Alternate Rare', ScRRed: 'Secret Rare (Special Red Version)', ScRBlue: 'Secret Rare (Special Blue Version)',
};
const SAME: Record<string, string> = {
  'common / short print': 'Common', 'normal rare': 'Short Print', starfoil: 'Starfoil Rare', "prismatic collector's rare": "Collector's Rare", 'prismatic ultimate rare': 'Ultimate Rare', 'ghost/gold rare': 'Ghost/Gold Rare', 'ghost': 'Ghost/Gold Rare',
  'duel terminal technology common': 'Duel Terminal Normal Parallel Rare', 'duel terminal technology ultra rare': 'Duel Terminal Ultra Parallel Rare', 'ultra pharaoh’s rare': 'Ultra Rare (Pharaoh’s Rare)', 'secret pharaoh’s rare': 'Secret Rare (Pharaoh’s Rare)', 'parallel rare': 'Normal Parallel Rare',
};
const KNOWN = new Map([...Object.values(SHORT), '10000 Secret Rare', 'Platinum Rare', 'Grand Master Rare', 'Millennium Ultra Rare', 'Millennium Super Rare', 'Millennium Secret Rare', 'Millennium Gold Rare', 'Extra Secret Parallel Rare', 'Holographic Parallel Rare', 'Ultra Secret Rare', 'Emblazoned Ultra Rare', 'Emblazoned Secret Rare',
  'Ultra Rare (Special Purple Version)', 'Ultra Rare (Special Blue Version)', 'Ultra Rare (Special Red Version)'].map(r => [r.toLowerCase(), r]));
export function rarityOf(raw: string): string | null {
  const t = raw.trim(), l = t.toLowerCase();
  return SHORT[t] ?? SAME[l] ?? KNOWN.get(l) ?? SHORT[t.toUpperCase()] ?? null;
}

/** Woran man die Seltenheit an der Karte erkennt. Nur verbreitete, eindeutig beschreibbare. */
export const RARITY_HINT: Record<string, string> = {
  Common: de.hint_common, 'Short Print': de.hint_short_print, Rare: de.hint_rare, 'Super Rare': de.hint_super, 'Ultra Rare': de.hint_ultra,
  'Secret Rare': de.hint_secret, 'Prismatic Secret Rare': de.hint_prismatic, 'Ultimate Rare': de.hint_ultimate,
  'Ghost Rare': de.hint_ghost, 'Starlight Rare': de.hint_starlight, "Collector's Rare": de.hint_collectors,
  'Quarter Century Secret Rare': de.hint_quarter, 'Platinum Secret Rare': de.hint_platinum, 'Gold Rare': de.hint_gold, 'Gold Secret Rare': de.hint_gold_secret,
  'Starfoil Rare': de.hint_starfoil, 'Shatterfoil Rare': de.hint_shatterfoil, 'Mosaic Rare': de.hint_mosaic,
};
