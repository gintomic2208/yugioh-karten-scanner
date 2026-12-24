import { useEffect, useRef, useState } from 'preact/hooks';
import { measure } from '../core/centering-math.ts';
import { H, MARGIN, W } from '../core/centering.ts';
import type { Centering, Lines } from '../core/types.ts';
import { Notice, percent } from './ui.tsx';

type Ring = keyof Lines; type Side = keyof Lines['outer'];
const NAMES = { outer: 'Kartenkante', inner: 'Innenrahmen', left: 'links', right: 'rechts', top: 'oben', bottom: 'unten' } as const;
const LINES = (['outer', 'inner'] as const).flatMap(ring => (['left', 'right', 'top', 'bottom'] as const).map(side => ({ ring, side })));
const SVG_W = W + 2 * MARGIN, SVG_H = H + 2 * MARGIN;
const upright = (s: Side) => s === 'left' || s === 'right';

/** Messlinien auf dem eigenen Foto; jede Linie lässt sich ziehen oder mit den Tasten fein verschieben. */
export function CenteringView({ card, value, onChange }: { card: Blob; value: Centering; onChange: (c: Centering) => void }) {
  const [url, setUrl] = useState(''), [active, setActive] = useState<{ ring: Ring; side: Side } | null>(null), svg = useRef<SVGSVGElement>(null);
  // Während des Ziehens zählt der lokale Stand, gespeichert wird beim Loslassen
  const [lines, setLines] = useState(value.lines), latest = useRef(lines);
  useEffect(() => { const u = URL.createObjectURL(card); setUrl(u); return () => URL.revokeObjectURL(u); }, [card]);
  useEffect(() => { latest.current = value.lines; setLines(value.lines); }, [value]);

  const move = (ring: Ring, side: Side, to: number) => {
    const l = latest.current, gap = 0.004, inner = l.inner, outer = l.outer, first = side === 'left' || side === 'top';
    const room = MARGIN / (upright(side) ? W : H);
    // Linien dürfen sich nicht überkreuzen, sonst wäre das Verhältnis sinnlos
    const [lo, hi] = ring === 'outer' ? (first ? [-room, inner[side] - gap] : [inner[side] + gap, 1 + room]) : first ? [outer[side] + gap, 0.45] : [0.55, outer[side] - gap];
    latest.current = { ...l, [ring]: { ...l[ring], [side]: Math.min(hi, Math.max(lo, to)) } };
    setLines(latest.current);
  };
  const save = () => onChange({ ...value, lines: latest.current, manual: true });
  const at = (e: PointerEvent, side: Side) => {
    const r = svg.current!.getBoundingClientRect();
    return upright(side) ? ((e.clientX - r.left) / r.width * SVG_W - MARGIN) / W : ((e.clientY - r.top) / r.height * SVG_H - MARGIN) / H;
  };
  const drag = (e: PointerEvent, ring: Ring, side: Side) => {
    e.preventDefault(); setActive({ ring, side });
    const target = e.currentTarget as Element, offset = latest.current[ring][side] - at(e, side);
    target.setPointerCapture(e.pointerId);
    const go = (m: Event) => move(ring, side, at(m as PointerEvent, side) + offset);
    const end = () => { target.removeEventListener('pointermove', go); target.removeEventListener('pointerup', end); target.removeEventListener('pointercancel', end); save(); };
    target.addEventListener('pointermove', go); target.addEventListener('pointerup', end); target.addEventListener('pointercancel', end);
  };
  const nudge = (d: number) => { if (active) { move(active.ring, active.side, latest.current[active.ring][active.side] + d / (upright(active.side) ? W : H)); save(); } };

  const m = measure(lines), known = value.manual || value.frame === 'gefunden';
  return <div class="centering">
    {!known && <Notice kind="warn">Auf dieser Karte ist kein Rahmen sicher zu erkennen, etwa bei Full-Art-Karten. Ziehe die vier Innenlinien auf eine durchgehende Randlinie. Gibt es keine, lässt sich das Centering so nicht messen.</Notice>}
    <div class="stage">
      {url && <img src={url} alt="Deine Karte, entzerrt" />}
      <svg ref={svg} viewBox={`0 0 ${SVG_W} ${SVG_H}`} role="group" aria-label="Messlinien">
        {LINES.map(({ ring, side }) => {
          const p = MARGIN + lines[ring][side] * (upright(side) ? W : H), box = lines[ring], on = active?.ring === ring && active.side === side;
          const [x1, y1, x2, y2] = upright(side) ? [p, MARGIN + box.top * H, p, MARGIN + box.bottom * H] : [MARGIN + box.left * W, p, MARGIN + box.right * W, p];
          // Greifflächen liegen je Ring an anderer Stelle, damit eng benachbarte Linien einzeln greifbar bleiben
          const t = ring === 'outer' ? 0.3 : 0.7, cx = upright(side) ? p : x1 + (x2 - x1) * t, cy = upright(side) ? y1 + (y2 - y1) * t : p;
          return <g key={ring + side} class={`${ring} ${on ? 'on' : ''}`} onPointerDown={e => drag(e as unknown as PointerEvent, ring, side)}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} /><circle class="grab" cx={cx} cy={cy} r="75" /><circle class="knob" cx={cx} cy={cy} r="20" />
          </g>;
        })}
      </svg>
    </div>
    <div class="nudge">
      <span>{active ? `${NAMES[active.ring]} ${NAMES[active.side]}` : 'Linie antippen und ziehen'}</span>
      <button type="button" disabled={!active} onClick={() => nudge(-1)} aria-label="Linie ein Stück nach links oder oben">−</button>
      <button type="button" disabled={!active} onClick={() => nudge(1)} aria-label="Linie ein Stück nach rechts oder unten">+</button>
    </div>
    {known && m && <>
      <dl class="ratios"><div><dt>links / rechts</dt><dd>{percent(m.leftRight.a)}/{percent(m.leftRight.b)}</dd></div><div><dt>oben / unten</dt><dd>{percent(m.topBottom.a)}/{percent(m.topBottom.b)}</dd></div></dl>
      <p class="verdict">{m.grade ? <>Vorderseite erfüllt die PSA-Centering-Vorgabe für <b>Note {m.grade}</b>.</> : <>Vorderseite liegt außerhalb der PSA-Vorgaben (schlechter als 90/10).</>}{m.borderline && ' Knapp an der Grenze: Messfehler können hier entscheiden.'}</p>
      {!value.manual && <p class="fine">Automatisch gemessen. Bitte prüfe, ob die Linien genau auf Kante und Rahmen liegen.</p>}
    </>}
    <p class="fine">Centering allein sagt keine PSA-Note voraus. Ecken, Kanten, Oberfläche und die Rückseite zählen ebenfalls und werden hier nicht geprüft.</p>
  </div>;
}
