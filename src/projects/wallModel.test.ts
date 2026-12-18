import {
  PROJECT_COLS,
  ROWS,
  cellAt,
  centreOffset,
  glideStep,
  goalStep,
  homeOffset,
  leanGoal,
  projectAt,
  resizeOffset,
  shrinkStep,
  slotX,
  spotGoal,
  spotStep,
  steerTarget,
  stepOffset,
  tileCentre,
  wallGeometry,
} from './wallModel';

it('wallGeometry: three columns in view on a laptop, fewer on narrow screens, always three rows', () => {
  const g = wallGeometry(1440, 900);
  expect(g.CW).toBe(480);
  expect(g.top0).toBe(72);
  expect(g.top0 + 3 * g.CH).toBe(860); // and room under the last row for the hint
  expect(g.TW).toBe(346);
  expect(g.TH).toBe(210); // 0.8 of the cell's height (0.68 of the width would be taller)
  expect(g.cols).toBe(5);
  const phone = wallGeometry(375, 812);
  expect(phone.W / phone.CW).toBeCloseTo(1.4); // one tile and a bit of each neighbour
  expect(phone.top0).toBe(70); // room for the top bar
  expect(phone.TW).toBeGreaterThan(180);
  expect(phone.TH).toBe(Math.round(phone.TW * 0.68));
  for (const geo of [g, phone, wallGeometry(768, 1024)]) expect(geo.span).toBeGreaterThanOrEqual(geo.W + 2 * geo.CW);
});

it('slotX: the slots tile the whole width plus a cell each side, whatever the offset', () => {
  const g = wallGeometry(1211, 908);
  for (const ox of [0, 37.5, -912, 15_000.25]) {
    const xs = Array.from({ length: g.cols }, (_, q) => slotX(q, ox, g)).sort((a, b) => a - b);
    expect(xs[0]).toBeGreaterThanOrEqual(-g.CW);
    expect(xs[0]).toBeLessThan(0.0001);
    for (let k = 1; k < xs.length; k++) expect(xs[k] - xs[k - 1]).toBeCloseTo(g.CW);
    expect(xs[xs.length - 1] + g.CW).toBeGreaterThanOrEqual(g.W);
  }
});

it('projectAt: every four columns show all 12 projects once, then repeat; cellAt reads a slot back', () => {
  const seen = new Set<number>();
  for (let c = 0; c < PROJECT_COLS; c++) for (let r = 0; r < ROWS; r++) seen.add(projectAt(c, r));
  expect([...seen].sort((a, b) => a - b)).toEqual([...Array(12).keys()]);
  expect(projectAt(4, 1)).toBe(projectAt(0, 1));
  expect(projectAt(-1, 2)).toBe(projectAt(3, 2));
  const g = wallGeometry(1440, 900);
  expect(cellAt(slotX(2, 100, g), 100, g.CW)).toBe(1); // slot 2 sits one cell right of the world's cell 0 (+ the -CW lead)
});

it('glideStep: a flick glides on and slows to a stop (about 12.5 × its speed)', () => {
  const m = { ox: 0, wv: 20 };
  for (let i = 0; i < 400; i++) glideStep(m);
  expect(m.wv).toBe(0);
  expect(m.ox).toBeGreaterThan(240);
  expect(m.ox).toBeLessThan(252);
});

it('shrinkStep: tiles shrink while the wall moves fast and grow back when it slows', () => {
  let s = 1;
  for (let i = 0; i < 60; i++) s = shrinkStep(s, 70);
  expect(s).toBeCloseTo(0.55, 2);
  for (let i = 0; i < 60; i++) s = shrinkStep(s, 0);
  expect(s).toBeCloseTo(1, 2);
});

it('steerTarget: the wall drifts toward the side the mouse points to, faster near the edge, gently over a tile', () => {
  expect(steerTarget(600, 1200, false)).toBe(0); // the middle
  expect(steerTarget(650, 1200, false)).toBe(0); // within the dead zone
  const right = steerTarget(1150, 1200, false);
  expect(right).toBeLessThan(0); // tiles move left: the view moves right
  expect(steerTarget(50, 1200, false)).toBeCloseTo(-right);
  expect(Math.abs(steerTarget(900, 1200, false))).toBeLessThan(Math.abs(right));
  expect(steerTarget(1150, 1200, true)).toBeCloseTo(right * 0.35);
});

it('leanGoal: a hovered tile leans a few px toward the mouse, capped', () => {
  expect(leanGoal(110, 50, 100, 50)).toEqual({ gx: expect.closeTo(0.6), gy: 0 });
  expect(leanGoal(1000, -1000, 100, 50)).toEqual({ gx: 16, gy: -12 });
});

it('tileCentre: still in calm; with the motion on, each tile bobs a few px on its own rhythm', () => {
  const g = wallGeometry(1440, 900);
  const still = tileCentre(1, 0, 0, g, 1000, 1, true, 0, 0);
  expect(still.x).toBeCloseTo(slotX(1, 0, g) + g.CW / 2);
  expect(still.y).toBeCloseTo(g.top0 + g.CH / 2);
  const bob = tileCentre(1, 0, 0, g, 1000, 1, false, 0, 0);
  expect(Math.abs(bob.y - still.y)).toBeLessThanOrEqual(5);
  const small = tileCentre(1, 0, 0, g, 1000, 0.6, true, 0, 0);
  expect(Math.abs(small.x - g.W / 2)).toBeLessThan(Math.abs(still.x - g.W / 2)); // shrinking pulls tiles in a little
});

it('centreOffset: the nearest column showing a project glides to the middle', () => {
  const g = wallGeometry(1440, 900);
  for (const idx of [0, 5, 11]) {
    const ox = centreOffset(idx, 300, g);
    expect(Math.abs(ox - 300)).toBeLessThanOrEqual(2 * g.CW + 1e-6);
    const c = Math.round((g.W / 2 - g.CW / 2 - ox) / g.CW);
    expect(projectAt(c, idx % ROWS)).toBe(idx);
    expect(c * g.CW + ox + g.CW / 2).toBeCloseTo(g.W / 2);
  }
});

it('goalStep: the wall eases to a goal and lands on it exactly', () => {
  const m = { ox: 0, goal: 400 as number | null };
  let n = 0;
  while (m.goal !== null && n++ < 200) goalStep(m);
  expect(m.ox).toBe(400);
  expect(n).toBeLessThan(80);
});

it('spotStep: the vignette gathers onto a rested tile over about a second, and spreads out again', () => {
  const room = spotGoal(null, 1200, 800);
  expect(room).toEqual({ x: 600, y: 400, rx: 936, ry: 600, a: 0.3 });
  const tile = spotGoal({ x: 300, y: 200, w: 300, h: 200 }, 1200, 800);
  expect(tile).toEqual({ x: 300, y: 200, rx: 126, ry: 84, a: 0.82 });
  const vs = { ...room };
  for (let i = 0; i < 30; i++) spotStep(vs, tile);
  expect(vs.x).toBeCloseTo(300, 0); // the position keeps up quickly
  expect(vs.a).toBeLessThan(0.82); // the strength takes its time
  for (let i = 0; i < 100; i++) spotStep(vs, tile);
  expect(vs.a).toBeCloseTo(0.82, 2);
});

it('homeOffset: the wall opens on whole columns, starting with the first project', () => {
  const g = wallGeometry(1440, 900);
  expect(homeOffset(g)).toBeCloseTo(0); // three whole columns: cells 0, 1, 2
  const phone = wallGeometry(375, 812);
  expect(homeOffset(phone) + phone.CW / 2).toBeCloseTo(375 / 2); // the first column in the middle
});

it('stepOffset: an arrow key moves on to the next centred column, also from a drifted place', () => {
  const g = wallGeometry(1440, 900);
  expect(stepOffset(0, 1, g)).toBeCloseTo(-g.CW); // →: the view moves right
  expect(stepOffset(0, -1, g)).toBeCloseTo(g.CW);
  expect(stepOffset(30, 1, g)).toBeCloseTo(-g.CW);
});

it('resizeOffset: the column in the middle stays in the middle', () => {
  const a = wallGeometry(1440, 900);
  const b = wallGeometry(768, 1024);
  const ox = centreOffset(5, 300, a);
  const to = resizeOffset(ox, a, b);
  expect((b.W / 2 - b.CW / 2 - to) / b.CW).toBeCloseTo((a.W / 2 - a.CW / 2 - ox) / a.CW);
});
