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
  Common: 'Nichts glänzt.', 'Short Print': 'Nichts glänzt, sieht aus wie eine Common.', Rare: 'Nur der Kartenname ist silbern.', 'Super Rare': 'Nur das Bild glänzt, der Name nicht.', 'Ultra Rare': 'Bild glänzt, Name ist gold.',
  'Secret Rare': 'Bild glänzt mit diagonalem Glitzermuster, Name in Regenbogenfarben.', 'Prismatic Secret Rare': 'Bild glänzt mit feinem Glitzermuster, Name in Regenbogenfarben.', 'Ultimate Rare': 'Bild und Rahmen sind fühlbar geprägt, Name ist gold.',
  'Ghost Rare': 'Das Bild wirkt fast farblos und dreidimensional, Name ist silbern.', 'Starlight Rare': 'Die ganze Karte glitzert mit feinem Kreuzmuster.', "Collector's Rare": 'Bild und Rahmen haben eine feine, fühlbare Struktur.',
  'Quarter Century Secret Rare': 'Im Textfeld schimmert ein Wasserzeichen mit der „25“.', 'Platinum Secret Rare': 'Bild glänzt silbrig mit Glitzermuster.', 'Gold Rare': 'Bildrahmen und Name sind gold.', 'Gold Secret Rare': 'Goldener Rahmen, Bild mit Glitzermuster.',
  'Starfoil Rare': 'Die ganze Karte zeigt ein Sternmuster.', 'Shatterfoil Rare': 'Die ganze Karte zeigt ein Splittermuster.', 'Mosaic Rare': 'Die ganze Karte zeigt ein Mosaikmuster.',
};
