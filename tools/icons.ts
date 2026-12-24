// Erzeugt App-Symbole und Hintergrund aus den Vorlagen in vorlagen (symbol.jpg, hintergrund.webp).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
const root = join(import.meta.dirname, '..'), from = join(root, 'vorlagen/symbol.jpg'), res = join(root, 'android/app/src/main/res');
// Die Vorlage hat schwarze Ecken außerhalb des runden Rahmens: Für das Symbol zählt nur der Bereich darin
// sharp selbst kann auf Windows keine Pfade über 260 Zeichen schreiben, Node schon
const save = async (img: { toBuffer(): Promise<Buffer> }, path: string) => writeFileSync(path, await img.toBuffer());
const mask = (n: number) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}"><rect width="${n}" height="${n}" rx="${n * 0.235}"/></svg>`);
const round = (n: number) => sharp(from).resize(n, n).composite([{ input: mask(n), blend: 'dest-in' }]).png();
mkdirSync(join(root, 'assets/icons'), { recursive: true });
await save(round(192), join(root, 'assets/icons/icon-192.png')); await save(round(512), join(root, 'assets/icons/icon.png'));
for (const [d, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  const n = 48 * k, full = 108 * k, inner = Math.round(76 * k), dir = join(res, `mipmap-${d}`);
  await save(round(n), join(dir, 'ic_launcher.png')); await save(round(n), join(dir, 'ic_launcher_round.png'));
  // Android schneidet das Symbol selbst zu und zeigt nur die Mitte; der Rest ist ein weich auslaufender Hintergrund
  const crop = sharp(from).extract({ left: 26, top: 26, width: 972, height: 972 });
  await save(sharp({ create: { width: full, height: full, channels: 4, background: '#1a0b4a' } }).composite([{ input: await crop.clone().resize(inner, inner).composite([{ input: mask(inner), blend: 'dest-in' }]).png().toBuffer() }]).png(), join(dir, 'ic_launcher_foreground.png'));
}
await save(sharp(join(root, 'vorlagen/hintergrund.webp')).webp({ quality: 82 }), join(root, 'src/app/img/hintergrund.webp'));
