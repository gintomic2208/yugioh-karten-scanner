// Lädt die Erkennungsmodelle und den fertigen Kartenindex einmalig herunter und prüft ihre Prüfsummen.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = join(import.meta.dirname, '..');
/** Die App enthält die kleine int8-Fassung von DINOv2; der Index wird mit der vollen Genauigkeit berechnet. */
export const files = [
  { name: 'tools/models/dinov2-small.onnx', url: 'https://huggingface.co/onnx-community/dinov2-small/resolve/main/onnx/model.onnx', sha256: 'f22797eabf810a75e41de68d378541ebea372122b25c4ce3ef25ff618250c20a' },
  { name: 'assets/models/dinov2-small.onnx', url: 'https://huggingface.co/onnx-community/dinov2-small/resolve/main/onnx/model_quantized.onnx', sha256: 'c179f8f7f592449c4c1bca4cd124a7538021428c5ffb89afde9503935b197efb' },
  { name: 'assets/models/PP-OCRv5_mobile_det.onnx', url: 'https://huggingface.co/PaddlePaddle/PP-OCRv5_mobile_det_onnx/resolve/main/inference.onnx', sha256: 'a431985659dc921974177a95adcfbb90fd9e51989a5e04d70d0b75f597b6e61d' },
  { name: 'assets/models/PP-OCRv5_mobile_rec.onnx', url: 'https://huggingface.co/PaddlePaddle/PP-OCRv5_mobile_rec_onnx/resolve/main/inference.onnx', sha256: 'da72dc72ca4dc220df0dfde68c1dedc31c58d3e76a25871122e5056227d50092' },
  { name: 'assets/models/PP-OCRv5_mobile_rec.yml', url: 'https://huggingface.co/PaddlePaddle/PP-OCRv5_mobile_rec_onnx/resolve/main/inference.yml', sha256: '5dfeb2777f6d0db8177d8128a8acfcf6e6276dc4ac73ea3bf0dc06d6a5e85d8e' },
  { name: 'assets/models/latin_PP-OCRv5_mobile_rec.onnx', url: 'https://huggingface.co/PaddlePaddle/latin_PP-OCRv5_mobile_rec_onnx/resolve/main/inference.onnx', sha256: '7888113072263cb471b93f66dd5e2ad70548dc526fa1ace760d0d973dd121498' },
  { name: 'assets/models/latin_PP-OCRv5_mobile_rec.yml', url: 'https://huggingface.co/PaddlePaddle/latin_PP-OCRv5_mobile_rec_onnx/resolve/main/inference.yml', sha256: '0bbe984570f597af3638e50bdf2e8276f3ab26a61966096538b3b0d1849f5c84' },
];
/** Selbst berechnet dauert der Index Stunden, deshalb liegt er fertig beim Release. */
const index = { name: 'assets/kartenindex.tar.gz', url: 'https://github.com/gintomic2208/yugioh-karten-scanner/releases/download/v1.0.0/kartenindex.tar.gz', sha256: '71695ca60edb47aaa0551bdaa772d364f6d7b30074fe246144454c99aedd7f84' };

export async function setup() {
  const needIndex = !existsSync(join(root, 'assets/index/catalog.json'));
  for (const f of needIndex ? [...files, index] : files) {
    const target = join(root, f.name);
    if (existsSync(target)) continue;
    mkdirSync(dirname(target), { recursive: true });
    console.log('Lade', f.name, '…');
    const res = await fetch(f.url);
    if (!res.ok) throw new Error(`${f.name}: Server antwortet mit ${res.status}`);
    const data = Buffer.from(await res.arrayBuffer());
    if (createHash('sha256').update(data).digest('hex') !== f.sha256) throw new Error(`${f.name}: Prüfsumme stimmt nicht`);
    writeFileSync(target + '.teil', data);
    renameSync(target + '.teil', target);
  }
  if (!needIndex) return;
  // Das tar von Windows, denn das von Git Bash versteht keine Laufwerksbuchstaben
  execFileSync(process.platform === 'win32' ? join(process.env['SystemRoot'] ?? 'C:/Windows', 'System32/tar.exe') : 'tar', ['-xzf', 'kartenindex.tar.gz'], { cwd: join(root, 'assets') });
  rmSync(join(root, index.name));
}
if (import.meta.main) { await setup(); console.log('Modelle vorhanden:', files.map(f => readFileSync(join(root, f.name)).length)); }
