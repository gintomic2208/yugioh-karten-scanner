import type { Catalog } from './catalog.ts';
import { cardView, clarity, findFrame } from './centering.ts';
import type { Image, Quad } from './image.ts';
import type { Runtime } from './models.ts';
import { locate } from './locate.ts';
import { photoIssues } from './quality.ts';
import { recognize } from './recognize.ts';
import type { Analysis } from './types.ts';

/** Wertet ein Foto aus. Ohne `selected` wird die auffälligste Karte genommen. `view` ist die entzerrte Karte. */
export async function analyse(rt: Runtime, catalog: Catalog, img: Image, known?: { quads: Quad[]; selected: number }): Promise<{ analysis: Analysis; view: Image | null }> {
  const { quads, selected, similar } = known ? { ...known, similar: undefined } : await locate(rt, catalog, img);
  const rough = quads[selected];
  if (!rough) return {
    view: null,
    analysis: { quads, selected: -1, recognition: null, centering: null, issues: [{ code: 'keine-karte', severity: 'stop', text: 'Auf dem Foto ist keine Kartenvorderseite zu erkennen. Lege die Karte mit dem Bild nach oben auf einen einfarbigen Untergrund und fotografiere sie von oben.' }] },
  };
  const { upright, ...recognition } = await recognize(rt, catalog, img, rough, similar), quad = upright, view = cardView(img, quad);
  return { view, analysis: { quads: quads.map((q, i) => i === selected ? quad : q), selected, issues: photoIssues(img, quad, clarity(view), quads.length), recognition, centering: findFrame(view) } };
}
