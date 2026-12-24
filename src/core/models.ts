import { resize, warp, type Image, type Quad } from './image.ts';

export type Tensor = { data: Float32Array; dims: number[] };
/** Führt ein Modell aus. Auf dem Handy über WebAssembly, in Tests und Werkzeugen über Node. */
export type Runtime = { run(model: string, input: Tensor, output?: string): Promise<Tensor>; text(name: string): string };

export const DIM = 768;

/** Bildfingerabdruck: Gesamteindruck und Mittel der Bildteile aus DINOv2-small, je normiert. */
export async function embed(rt: Runtime, cards: Image[]): Promise<Float32Array[]> {
  const S = 224, N = cards.length, input = new Float32Array(N * 3 * S * S), mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  for (let b = 0; b < N; b++) {
    const c = cards[b]!, r = c.width === S && c.height === S ? c : resize(c, S, S);
    for (let i = 0; i < S * S; i++) for (let ch = 0; ch < 3; ch++)
      input[(b * 3 + ch) * S * S + i] = (r.data[i * 3 + ch]! / 255 - mean[ch]!) / std[ch]!;
  }
  const out = await rt.run('dinov2-small', { data: input, dims: [N, 3, S, S] }, 'last_hidden_state');
  const d = out.data, [, T, D] = out.dims as [number, number, number];
  return cards.map((_, b) => {
    const v = new Float32Array(DIM), o = b * T * D;
    for (let k = 0; k < D; k++) v[k] = d[o + k]!;
    for (let t = 1; t < T; t++) for (let k = 0; k < D; k++) v[D + k]! += d[o + t * D + k]!;
    for (const from of [0, D]) {
      let q = 0;
      for (let k = from; k < from + D; k++) q += v[k]! ** 2;
      q = Math.sqrt(q * 2);
      for (let k = from; k < from + D; k++) v[k]! /= q;
    }
    return v;
  });
}

export const cardImage = (img: Image, quad: Quad, width = 448) => warp(img, quad, width, Math.round(width * 86 / 59));
