import { resize, type Image } from './image.ts';
import type { Runtime, Tensor } from './models.ts';
import type { Language } from './types.ts';

export type Line = { text: string; score: number; box: [number, number, number, number] };

/** Zeichenliste der PaddleOCR-Beschreibung; Platz 0 ist „kein Zeichen“, am Ende steht das Leerzeichen. */
const alphabets = new Map<string, string[]>();
function alphabet(rt: Runtime, model: string) {
  let a = alphabets.get(model);
  if (!a) {
    const body = rt.text(model + '.yml').split('character_dict:')[1]!;
    a = ['', ...[...body.matchAll(/^\s*- (.*)$/gm)].map(m => {
      const v = m[1]!;
      return /^'.*'$/s.test(v) ? v.slice(1, -1).replaceAll("''", "'") : /^".*"$/s.test(v) ? JSON.parse(v) as string : v;
    }), ' '];
    alphabets.set(model, a);
  }
  return a;
}

function tensor(img: Image, mean: number[], std: number[]): Tensor {
  const n = img.width * img.height, t = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) t[c * n + i] = (img.data[i * 3 + 2 - c]! / 255 - mean[c]!) / std[c]!; // Modelle erwarten BGR
  return { data: t, dims: [1, 3, img.height, img.width] };
}

function crop(img: Image, x0: number, y0: number, x1: number, y1: number): Image {
  const width = x1 - x0, height = y1 - y0, data = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) data.set(img.data.subarray(((y + y0) * img.width + x0) * 3, ((y + y0) * img.width + x1) * 3), y * width * 3);
  return { data, width, height };
}

/** Findet Textzeilen (waagerecht, die Karte ist bereits entzerrt). */
export async function findLines(rt: Runtime, img: Image): Promise<Line['box'][]> {
  // Zum Finden der Zeilen reichen drei Viertel der Auflösung, gelesen wird in voller
  const w = Math.round(img.width * 0.75 / 32) * 32, h = Math.max(96, Math.round(img.height * 0.75 / 32) * 32);
  const out = await rt.run('PP-OCRv5_mobile_det', tensor(resize(img, w, h), [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]));
  const p = out.data, seen = new Uint8Array(w * h), boxes: Line['box'][] = [], stack: number[] = [];
  for (let i = 0; i < p.length; i++) {
    if (seen[i] || p[i]! < 0.3) continue;
    let x0 = w, y0 = h, x1 = 0, y1 = 0, n = 0, sum = 0;
    stack.push(i); seen[i] = 1;
    while (stack.length) {
      const j = stack.pop()!, x = j % w, y = (j / w) | 0;
      n++; sum += p[j]!; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (const k of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (k >= 0 && k < p.length && !seen[k] && p[k]! >= 0.3) { seen[k] = 1; stack.push(k); }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (n < 24 || bh < 4 || sum / n < 0.5) continue;
    const grow = bw * bh * 1.6 / (2 * (bw + bh)), kx = img.width / w, ky = img.height / h; // das Modell liefert geschrumpfte Zeilen
    boxes.push([Math.max(0, Math.floor((x0 - grow) * kx)), Math.max(0, Math.floor((y0 - grow) * ky)), Math.min(img.width, Math.ceil((x1 + grow) * kx)), Math.min(img.height, Math.ceil((y1 + grow) * ky))]);
  }
  return boxes.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

async function readLine(rt: Runtime, img: Image, model: string): Promise<{ text: string; score: number }> {
  const chars = alphabet(rt, model), width = Math.min(1600, Math.max(48, Math.round(img.width * 48 / img.height)));
  const out = await rt.run(model, tensor(resize(img, width, 48), [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]));
  const d = out.data, [, T, C] = out.dims as [number, number, number];
  let text = '', sum = 0, n = 0, last = 0;
  for (let t = 0; t < T; t++) {
    let best = 0;
    for (let c = 1; c < C; c++) if (d[t * C + c]! > d[t * C + best]!) best = c;
    if (best && best !== last) { text += chars[best] ?? ''; sum += d[t * C + best]!; n++; }
    last = best;
  }
  return { text, score: n ? sum / n : 0 };
}

export const LATIN = 'latin_PP-OCRv5_mobile_rec', JAPANESE = 'PP-OCRv5_mobile_rec';

export async function readLines(rt: Runtime, img: Image, model = LATIN, boxes?: Line['box'][]): Promise<Line[]> {
  const lines = await Promise.all((boxes ?? await findLines(rt, img)).map(async box => ({ ...await readLine(rt, crop(img, ...box), model), box })));
  return lines.filter(l => l.score > 0.5 && l.text.trim());
}

const WORDS: Record<Exclude<Language, 'ja'>, string> = {
  de: 'du kannst diese karte karten monster spielfeld friedhof gegner gegners deck hand deine deiner deinem beschwörung spezialbeschwörung zauber falle fallen effekt aktiviere aktivieren zerstöre wenn und der die das ein eine einen auf dein vom als während angriffsposition verbanne effektmonster drache krieger hexer maschine',
  en: 'you can this card cards monster field graveyard gy opponent opponents deck hand your summon special spell trap effect activate destroy when and the an on from during attack position target banish each turn once warrior spellcaster machine dragon fiend',
  fr: 'vous pouvez cette carte cartes monstre terrain cimetière adversaire deck main votre invoquer spécialement invocation magie piège effet activez activer détruisez lorsque et le la les un une sur depuis pendant position attaque ciblez bannissez chaque tour guerrier magicien machine',
  it: 'puoi questa carta carte mostro terreno cimitero avversario deck mano tuo tua evocare specialmente evocazione magia trappola effetto attiva attivare distruggi quando il lo la un una sul dal durante posizione attacco bersaglio bandisci ogni turno volta guerriero incantatore macchina drago',
  es: 'puedes esta carta cartas monstruo campo cementerio adversario deck mano tu invocar especial invocación mágica trampa efecto activa activar destruye cuando el la los un una en desde durante posición ataque selecciona destierra cada turno vez guerrero lanzador máquina dragón',
  pt: 'você pode este card cards monstro campo cemitério oponente deck mão seu sua invocar especial invocação magia armadilha efeito ative ativar destrua quando o a os um uma no do durante posição ataque escolha bana cada turno vez guerreiro mago máquina dragão',
};
const PLAIN = Object.entries(WORDS).map(([l, w]) => [l as Language, new Set(w.split(' ').map(strip))] as const);
function strip(s: string) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

/** Bestimmt die Sprache aus typischen Wörtern; `sure` nur bei deutlichem Vorsprung. */
export function detectLanguage(text: string): { language: Language; sure: boolean; hits: number } | null {
  const words = strip(text.toLowerCase()).split(/[^a-z]+/).filter(w => w.length > 1);
  const score = PLAIN.map(([language, set]) => ({ language, hits: words.reduce((n, w) => n + (set.has(w) ? w.length > 4 ? 2 : 1 : 0), 0) })).sort((a, b) => b.hits - a.hits);
  const [a, b] = [score[0]!, score[1]!];
  return a.hits < 2 ? null : { language: a.language, hits: a.hits, sure: a.hits >= 5 && a.hits >= b.hits * 1.5 };
}
