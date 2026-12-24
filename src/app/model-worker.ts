// Führt die Modelle aus. Davon laufen mehrere nebeneinander, weil WebAssembly in der WebView nur einen Kern nutzt.
import * as ort from 'onnxruntime-web/wasm';
import type { Tensor } from '../core/models.ts';

ort.env.wasm.numThreads = 1;
const sessions = new Map<string, Promise<ort.InferenceSession>>();
const session = (model: string) => {
  let s = sessions.get(model);
  if (!s) {
    sessions.set(model, s = fetch(`/models/${model}.onnx`).then(r => { if (!r.ok) throw new Error(`${model}: ${r.status}`); return r.arrayBuffer(); })
      .then(b => ort.InferenceSession.create(new Uint8Array(b), { executionProviders: ['wasm'], logSeverityLevel: 3 })));
    s.catch(() => sessions.delete(model));
  }
  return s;
};

export type Job = { id: number; model: string; input?: Tensor; output?: string | undefined };
self.onmessage = ({ data: port }: MessageEvent<MessagePort>) => { port.onmessage = async ({ data }: MessageEvent<Job | null>) => {
  if (!data) return self.close(); // gibt den Speicher frei
  const { id, model, input, output } = data;
  try {
    const s = await session(model);
    if (!input) return port.postMessage({ id });
    const out = (await s.run({ [s.inputNames[0]!]: new ort.Tensor('float32', input.data, input.dims) }))[output ?? s.outputNames[0]!]!;
    port.postMessage({ id, value: { data: out.data as Float32Array, dims: [...out.dims] } });
  } catch (e) { port.postMessage({ id, error: String(e) }); }
}; };
