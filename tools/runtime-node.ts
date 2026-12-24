// Laufzeit für Werkzeuge und Tests am PC. Die App nutzt src/app/runtime-web.ts mit denselben Modellen.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as ort from 'onnxruntime-node';
import sharp from 'sharp';
import type { Image } from '../src/core/image.ts';
import type { Runtime } from '../src/core/models.ts';

export const ASSETS = join(import.meta.dirname, '..', 'assets');
export function nodeRuntime(provider = 'cpu', files: Record<string, string> = {}): Runtime {
  const sessions = new Map<string, Promise<ort.InferenceSession>>();
  return {
    text: name => readFileSync(join(ASSETS, 'models', name), 'utf8'),
    async run(model, input, output) {
      let s = sessions.get(model);
      if (!s) sessions.set(model, s = ort.InferenceSession.create(join(ASSETS, 'models', files[model] ?? `${model}.onnx`), { executionProviders: [provider], logSeverityLevel: 3 }));
      const session = await s, out = (await session.run({ [session.inputNames[0]!]: new ort.Tensor('float32', input.data, input.dims) }))[output ?? session.outputNames[0]!]!;
      return { data: out.data as Float32Array, dims: [...out.dims] };
    },
  };
}
export async function decode(input: Buffer | string, maxSide = 3000): Promise<Image> {
  const { data, info } = await sharp(input).rotate().resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}
export const encodeJpeg = (img: Image, quality = 88) => sharp(img.data, { raw: { width: img.width, height: img.height, channels: 3 } }).jpeg({ quality }).toBuffer();
