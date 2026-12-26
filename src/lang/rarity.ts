import type { Ui } from './index.ts';

// Nur belegte Bezeichnungen aus Konamis Kartendatenbank, ergänzt aus Yugipedia (siehe DOKU.md); was fehlt, bleibt englisch. Auf Deutsch verwendet Konami die englischen Namen.
export const RARITY: Partial<Record<Ui, Record<string, string>>> = {
  es: {
    Common: 'Común', Rare: 'Rara', 'Super Rare': 'Súper Rara', 'Ultra Rare': 'Ultra Rara', 'Secret Rare': 'Rara Secreta', 'Ultimate Rare': 'Rara Definitiva', 'Ghost Rare': 'Rara Fantasmal', 'Gold Rare': 'Rara Dorada', 'Gold Secret Rare': 'Secreta Dorada',
    'Platinum Secret Rare': 'Secreta Rara de Platino', 'Prismatic Secret Rare': 'Rara Secreta Prismática', 'Premium Gold Rare': 'Rara Dorada Premium', 'Ultra Rare (Pharaoh’s Rare)': 'Ultra Rara (Rara de Faraón)', 'Starlight Rare': 'Rara Luz Estelar',
    'Quarter Century Secret Rare': 'Rara Secreta Cuarto de Siglo', "Collector's Rare": 'Rara de Coleccionista', 'Ghost/Gold Rare': 'Raro Fantasmal/Dorado', 'Mosaic Rare': 'Mosaico Raro',
  },
  fr: {
    Common: 'Commun', 'Secret Rare': 'Secrète Rare', 'Ultimate Rare': 'Ultime Rare', 'Gold Secret Rare': 'Gold Secrète', 'Platinum Secret Rare': 'Platinium Secrète Rare', 'Prismatic Secret Rare': 'Secrète Rare Prismatique', 'Premium Gold Rare': 'Gold Rare Premium',
    'Ultra Rare (Pharaoh’s Rare)': 'Ultra Rare (Pharaonique Rare)', 'Quarter Century Secret Rare': 'Secrète Rare Quart de Siècle', "Collector's Rare": 'Collector Rare', 'Mosaic Rare': 'Mosaïque Rare',
  },
  ja: {
    Common: 'ノーマル', Rare: 'レア', 'Super Rare': 'スーパーレア', 'Ultra Rare': 'ウルトラレア', 'Secret Rare': 'シークレットレア', 'Ultimate Rare': 'アルティメットレア', 'Holographic Rare': 'ホログラフィックレア', 'Extra Secret Rare': 'エクストラシークレットレア',
    'Prismatic Secret Rare': 'プリズマティックシークレットレア', 'Quarter Century Secret Rare': 'クォーターセンチュリーシークレットレア', '20th Secret Rare': '20thシークレットレア', '10000 Secret Rare': '10000シークレットレア', "Collector's Rare": 'コレクターズレア',
    'Gold Rare': 'ゴールドレア', 'Gold Secret Rare': 'ゴールドシークレットレア', 'Premium Gold Rare': 'プレミアムゴールドレア', 'Grand Master Rare': 'グランドマスターレア', 'Super Parallel Rare': 'スーパーパラレルレア', 'Ultra Parallel Rare': 'パラレル仕様ウルトラレア',
    'Secret Parallel Rare': 'シークレットパラレルレア', 'Extra Secret Parallel Rare': 'エクストラシークレットパラレルレア', 'Holographic Parallel Rare': 'ホログラフィックパラレルレア', 'Millennium Rare': 'ミレニアムレア', 'Millennium Super Rare': 'ミレニアムスーパーレア',
    'Millennium Ultra Rare': 'ミレニアムウルトラレア', 'Millennium Secret Rare': 'ミレニアムシークレットレア', 'Millennium Gold Rare': 'ミレニアムゴールドレア', 'Kaiba Corporation Common': '海馬コーポレイションノーマル', 'Kaiba Corporation Rare': '海馬コーポレイションレア', 'Kaiba Corporation Ultra Rare': '海馬コーポレイションウルトラレア',
  },
};
