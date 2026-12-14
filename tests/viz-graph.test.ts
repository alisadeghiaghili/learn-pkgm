// @vitest-environment jsdom
/**
 * Issues #1 & #2 — the SVG visualization must (1) show dependency packages in
 * their own colors and (2) never let content overflow its container.
 *
 * Issue #1 repro: before the fix, requested and transitive ("dependency")
 * packages were distinguished only by a subtle fill/stroke difference
 * (amber outline vs near-invisible dark-gray outline on the dark background),
 * so the dependency tree read as one undifferentiated mass.
 */
import { describe, expect, it } from 'vitest';
import { renderGraph } from '../src/viz/graph';
import { stateFromStart } from '../src/core/state';
import type { ProjectState } from '../src/core/types';

/** flask + its real transitive stack; only flask is requested. */
function flaskState(): ProjectState {
  return stateFromStart({
    envs: [
      {
        name: '.venv',
        kind: 'venv',
        python: '3.12',
        packages: [
          { name: 'flask', version: '3.0.3', requested: true },
          // stateFromStart defaults requested=true, so transitive deps must
          // opt out explicitly (same as the level definitions do).
          { name: 'blinker', version: '1.8.2', requested: false },
          { name: 'click', version: '8.1.7', requested: false },
          { name: 'itsdangerous', version: '2.2.0', requested: false },
          { name: 'jinja2', version: '3.1.4', requested: false },
          { name: 'markupsafe', version: '2.1.5', requested: false },
          { name: 'werkzeug', version: '3.0.4', requested: false },
        ],
      },
    ],
    activeEnv: '.venv',
  });
}

function parse(svg: string): Document {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  expect(doc.querySelector('parsererror'), 'SVG must parse').toBeNull();
  return doc;
}

function strokesOf(nodes: Element[]): Set<string> {
  return new Set(nodes.map((n) => n.getAttribute('stroke') ?? ''));
}

describe('dependency colors — issue #1', () => {
  it('gives transitive DAG nodes their own color, distinct from requested', () => {
    const doc = parse(renderGraph(flaskState()));
    const req = doc.querySelectorAll('g.dag-node.dag-requested rect');
    const dep = doc.querySelectorAll('g.dag-node.dag-dep rect');
    expect(req.length, 'flask is a requested node').toBe(1);
    expect(dep.length, 'the transitive stack are dependency nodes').toBe(6);
    const reqStrokes = strokesOf([...req]);
    const depStrokes = strokesOf([...dep]);
    expect(depStrokes.size, 'one dependency color').toBe(1);
    for (const s of reqStrokes) {
      expect(depStrokes.has(s), `dependency color ${s} must differ from requested`).toBe(false);
    }
  });

  it('explains the two colors with a legend', () => {
    const doc = parse(renderGraph(flaskState()));
    const texts = [...doc.querySelectorAll('text')].map((t) => t.textContent ?? '');
    expect(texts).toContain('requested');
    expect(texts.some((t) => t === 'dependency')).toBe(true);
  });

  it('uses the same dependency color for transitive chips on env cards', () => {
    const doc = parse(renderGraph(flaskState()));
    const depStrokes = strokesOf([...doc.querySelectorAll('g.dag-node.dag-dep rect')]);
    const chipDep = strokesOf([...doc.querySelectorAll('g.pkg-chip.chip-dep rect')]);
    expect(chipDep.size, 'transitive chips share the DAG dependency color').toBe(1);
    for (const s of chipDep) expect(depStrokes.has(s), `chip color ${s} matches DAG`).toBe(true);
    const chipReq = strokesOf([...doc.querySelectorAll('g.pkg-chip.chip-requested rect')]);
    expect(chipReq.size).toBe(1);
    for (const s of chipReq) {
      expect(depStrokes.has(s), 'requested chips stay visually distinct').toBe(false);
    }
  });
});

/** n packages in one venv; the first is requested, the rest transitive. */
function pkgState(n: number): ProjectState {
  const packages = Array.from({ length: n }, (_, i) => ({
    name: `pkg-${i}`,
    version: '1.0.0',
    requested: i === 0,
  }));
  return stateFromStart({
    envs: [{ name: '.venv', kind: 'venv', python: '3.12', packages }],
    activeEnv: '.venv',
  });
}

function viewBoxHeight(doc: Document): number {
  return +doc.documentElement.getAttribute('viewBox')!.split(/\s+/)[3];
}

describe('container auto-sizing — issue #2', () => {
  it('keeps every package chip (and the +N more line) inside its env card', () => {
    for (const n of [1, 7, 8, 12]) {
      const doc = parse(renderGraph(pkgState(n)));
      const card = doc.querySelector('g.env-card')!;
      const cardRect = card.querySelector('rect')!;
      const cardBottom =
        +cardRect.getAttribute('y')! + +cardRect.getAttribute('height')!;
      const chips = card.querySelectorAll('g.pkg-chip rect');
      expect(chips.length, `${n} packages: visible chip count`).toBe(Math.min(n, 8));
      for (const chip of chips) {
        const bottom = +chip.getAttribute('y')! + +chip.getAttribute('height')!;
        expect(bottom, `${n} packages: chip must fit the card`).toBeLessThanOrEqual(cardBottom);
      }
      const more = [...card.querySelectorAll('text')].find((t) =>
        /^\+\d+ more$/.test(t.textContent ?? ''),
      );
      if (n > 8) {
        expect(more, `${n} packages: "+N more" line present`).toBeTruthy();
        expect(+more!.getAttribute('y')!).toBeLessThanOrEqual(cardBottom);
      } else {
        expect(more, `${n} packages: no overflow line`).toBeUndefined();
      }
    }
  });

  it('grows the card as packages are added and shrinks it when empty', () => {
    const cardH = (n: number): number =>
      +parse(renderGraph(pkgState(n))).querySelector('g.env-card rect')!.getAttribute('height')!;
    expect(cardH(0)).toBeLessThan(cardH(4));
    expect(cardH(4)).toBeLessThan(cardH(8));
    expect(cardH(8)).toBeLessThan(cardH(12)); // the +N more line needs its room
  });

  it('sizes the SVG canvas to contain the cards AND the dependency DAG', () => {
    const doc = parse(renderGraph(flaskState()));
    const viewH = viewBoxHeight(doc);
    const dag = doc.querySelector('rect.dep-dag');
    expect(dag, 'DAG container exists').toBeTruthy();
    const dagBottom = +dag!.getAttribute('y')! + +dag!.getAttribute('height')!;
    expect(dagBottom, 'DAG must fit inside the SVG canvas').toBeLessThanOrEqual(viewH);
    for (const node of doc.querySelectorAll('g.dag-node rect')) {
      const b = +node.getAttribute('y')! + +node.getAttribute('height')!;
      expect(b, 'every DAG node fits the canvas').toBeLessThanOrEqual(viewH);
    }
  });

  it('keeps a mixed-height env row fully inside the canvas', () => {
    const state = stateFromStart({
      envs: [
        {
          name: 'full',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'flask', version: '3.0.3', requested: true },
            { name: 'blinker', version: '1.8.2', requested: false },
            { name: 'click', version: '8.1.7', requested: false },
            { name: 'itsdangerous', version: '2.2.0', requested: false },
            { name: 'jinja2', version: '3.1.4', requested: false },
            { name: 'markupsafe', version: '2.1.5', requested: false },
            { name: 'werkzeug', version: '3.0.4', requested: false },
            { name: 'requests', version: '2.31.0', requested: false },
          ],
        },
        { name: 'bare', kind: 'venv', python: '3.12' },
      ],
      activeEnv: 'full',
    });
    const doc = parse(renderGraph(state));
    const viewH = viewBoxHeight(doc);
    expect(doc.querySelectorAll('g.env-card').length, 'two env cards').toBe(2);
    for (const r of doc.querySelectorAll('g.env-card > rect')) {
      const b = +r.getAttribute('y')! + +r.getAttribute('height')!;
      expect(b, 'card must fit the canvas').toBeLessThanOrEqual(viewH);
    }
  });
});
