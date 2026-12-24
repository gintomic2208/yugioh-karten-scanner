// Gemeinsame Typen von Erkennung, Preisen und Oberfläche.
export const LANGUAGES = ['de', 'en', 'fr', 'it', 'es', 'pt', 'ja'] as const;
export type Language = typeof LANGUAGES[number];

/** `dates` und `editions` je Region (EN, NA, EU, DE …), `boxed`: Booster, die nachweislich in Displays verkauft wurden. */
export type SetInfo = { name: string; names: Partial<Record<Language, string>>; dates: Record<string, string>; editions: Record<string, string[]>; kind: '' | 'booster' | 'deck' | 'tin' | 'turnier' | 'promo'; boxed: boolean };
/** Ein Druck: Karte in einem Set und einer Sprache. `id` ist der achtstellige Kartencode, `number` die Setnummer. */
export type CardRef = { key: string; set: string; id: string; name: string; englishName: string; number: string; picture: string; language: Language; setName: string };

export type EditionId = '1st' | 'unlimited' | 'limited';
export type Candidate = { card: CardRef; similarity: number; codeMatch: number; nameMatch: boolean; passcode: boolean };
export type Recognition = {
  candidates: Candidate[];
  /** Name der Karte, wenn sie feststeht, aber nicht der Druck (Setnummer unlesbar oder mehrdeutig). */
  known: string | null;
  /** Karte, Set und Sprache sind eindeutig. */
  sure: boolean;
  /** Auf der Karte gelesene Auflage. */
  edition: EditionId | null;
};

export type Option = { id: string; label: string; hint: string };
/** Seltenheit, Auflage und, wenn Cardmarket mehrere Fassungen führt, die gewählte Produktnummer. */
export type Variant = { id: string; label: string; rarity: string; edition: EditionId | ''; version?: number };
export type Edition = { booster: string | null; display: string | null; clear: boolean; note: string };
export type CardDetails = { card: CardRef; rarities: Option[]; editions: Option[]; versions: number[]; edition: Edition; languages: Language[]; setDate: string | null };

/** angebot = Preisforderung, durchschnitt = Marktwert über viele Verkäufe, verkauf = tatsächlich bezahlt. */
export type PriceKind = 'angebot' | 'durchschnitt' | 'verkauf';
export type Price = {
  kind: PriceKind; condition: 'raw' | 'PSA 10'; label: string; amount: number; currency: 'EUR' | 'USD'; eur: number | null;
  source: string; date: string; url: string | null; note?: string;
};
export type Slot = { price: Price | null; missing?: string };
export type Valuation = {
  raw: Slot; lastSaleRaw: Slot;
  /** Weitere Preise zum Vergleich, z. B. Angebote oder die englische Ausgabe. */
  more: Price[];
  valueEur: number | null; fetchedAt: string; stale: boolean; salesSearchUrl: string; psaSearchUrl: string; cardmarketUrl: string | null;
};

/** Abstände als Anteil der Kartenbreite bzw. -höhe im entzerrten Bild. */
export type Lines = { outer: { left: number; right: number; top: number; bottom: number }; inner: { left: number; right: number; top: number; bottom: number } };
export type Centering = { lines: Lines; frame: 'gefunden' | 'unklar'; manual: boolean };

export type Issue = { code: 'keine-karte' | 'unscharf' | 'spiegelung' | 'schraeg' | 'angeschnitten' | 'zu-klein' | 'mehrere'; severity: 'stop' | 'warnung'; text: string };
export type Analysis = { quads: [number, number][][]; selected: number; issues: Issue[]; recognition: Recognition | null; centering: Centering | null };
/** `photo` ist die Aufnahme, `card` die daraus ausgeschnittene, entzerrte Karte (mit Rand für die Messlinien). */
export type ScanResult = Analysis & { photo: Blob; card: Blob | null; thumb: Blob | null; width: number; height: number };

export type Entry = {
  id: string; createdAt: string; card: CardRef; variant: Variant; edition: Edition; setDate: string | null;
  valuation: Valuation | null; centering: Centering | null;
};
