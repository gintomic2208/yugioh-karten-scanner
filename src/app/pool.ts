import type { Tensor } from '../core/models.ts';
import type { Job } from './model-worker.ts';

type Work = Omit<Job, 'id'>;
export type Helper = { busy: () => number; send: (job: Work) => Promise<Tensor>; close: () => void };

/** Verteilt Aufträge auf Helfer. Reicht der Speicher nicht, geht es mit weniger und frisch gestarteten Helfern weiter, statt abzubrechen. */
export function pool(spawn: () => Promise<Helper>, count: number, place: Record<string, number>, pause = 500) {
  const start = (n: number) => Promise.all(Array.from({ length: n }, spawn));
  let crew = start(count);
  const on = async (pick: (all: Helper[]) => Helper | undefined, job: Work, attempt = 1): Promise<Tensor | null> => {
    const mine = crew, all = await mine, h = pick(all);
    if (!h) return null; // Diesen Helfer gibt es nicht mehr
    try { return await h.send(job); } catch (e) {
      // Gleichzeitig gescheiterte Aufträge lösen zusammen nur einen Neustart aus. Auch der letzte Helfer startet neu, denn sein Speicher schrumpft sonst nie
      if (crew === mine) crew = (async () => { for (const x of all) x.close(); await new Promise(ok => setTimeout(ok, pause)); return start(Math.max(1, all.length - 1)); })();
      if (attempt > count) throw e;
      return on(pick, job, attempt + 1);
    }
  };
  const best = (model: string) => (all: Helper[]) => all[place[model] ?? -1] ?? [...all].sort((a, b) => a.busy() - b.busy())[0];
  return {
    run: async (job: Work) => (await on(best(job.model), job))!,
    /** Lädt ein Modell vor: auf seinem festen Platz oder auf allen Helfern. */
    load: async (model: string) => { await Promise.all(model in place ? [on(best(model), { model })] : (await crew).map((_, i) => on(all => all[i], { model }))); },
  };
}
