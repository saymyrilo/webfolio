import {
  FISH_OFF,
  MAX_DELAY,
  buildPoints,
  cursorObstacle,
  fishGoal,
  fishObstacle,
  fishStep,
  gatherAt,
  homeAt,
  partOffset,
  pointAt,
  sampleStep,
  springStep,
  talkProgress,
  type Fish,
} from './sayHiModel';

const box = { top: 7360, h: 2000 };

it('talkProgress: 0 as the section starts rising into view, 1 when it lets go', () => {
  expect(talkProgress(box, 6560, 800)).toBe(0); // its top at the window's bottom edge
  expect(talkProgress(box, 7360, 800)).toBe(0.4); // its top at the window's top: pinned
  expect(talkProgress(box, 8560, 800)).toBe(1); // the hold's end
  expect(talkProgress(box, 0, 800)).toBe(0);
  expect(talkProgress({ top: 0, h: 0 }, 100, 800)).toBe(0); // not measured yet
});

it('the bubbles gather over the first 42% of the section, each a little after its own delay', () => {
  expect(gatherAt(0)).toBe(0);
  expect(gatherAt(0.21)).toBe(0.5);
  expect(gatherAt(0.42)).toBe(1);
  expect(gatherAt(0.9)).toBe(1);
  expect(homeAt(0, 0)).toBe(0);
  expect(homeAt(0.3, MAX_DELAY)).toBe(0); // its delay hasn't passed yet
  expect(homeAt(1, MAX_DELAY)).toBe(1); // even the latest bubble is home once gathering ends
  expect(homeAt(0.5, 0)).toBeGreaterThan(0.5);
});

it('the fish crosses from off the left to off the right over the last part of the section', () => {
  const W = 1200;
  expect(fishGoal(0.3, W)).toBe(-FISH_OFF);
  expect(fishGoal(0.44, W)).toBe(-FISH_OFF);
  expect(fishGoal(0.71, W)).toBeCloseTo(W / 2);
  expect(fishGoal(0.98, W)).toBe(W + FISH_OFF);
  expect(fishGoal(1, W)).toBe(W + FISH_OFF);
});

it('partOffset: a bubble inside the gap is pushed outward, a far one is left alone', () => {
  const out: [number, number] = [0, 0];
  const cursor = cursorObstacle(500, 300, 1);
  partOffset(500 + 10, 300, [cursor], out);
  expect(out[0]).toBeGreaterThan(cursor.r - 10); // at least out to the gap's edge
  expect(out[1]).toBeCloseTo(0);
  partOffset(500, 300 - 20, [cursor], out);
  expect(out[0]).toBeCloseTo(0);
  expect(out[1]).toBeLessThan(0); // above the cursor: pushed up
  partOffset(500 + cursor.r * 3, 300, [cursor], out);
  expect(out).toEqual([0, 0]);
});

it('partOffset: the fish pushes along its whole body, not just from its middle', () => {
  const f: Fish = { x: 600, y: 300, ph: 0, face: 1, dir: 1, moved: 0 };
  const body = fishObstacle(f, 1);
  const out: [number, number] = [0, 0];
  partOffset(600 - 40, 300 + 12, [body], out); // beside its tail end
  expect(out[1]).toBeGreaterThan(5); // pushed down, away from the body
  expect(Math.abs(out[0])).toBeLessThan(Math.abs(out[1]));
});

it('the cursor gap scales with the window', () => {
  expect(cursorObstacle(0, 0, 1).r).toBe(50);
  expect(cursorObstacle(0, 0, 0.5).r).toBe(25);
});

it('sampleStep: an 8 px grid on wide screens, finer on narrow ones', () => {
  expect(sampleStep(1440)).toBe(8);
  expect(sampleStep(1211)).toBe(8);
  expect(sampleStep(768)).toBe(5);
  expect(sampleStep(375)).toBe(4);
});

/** A 40 × 40 alpha mask with a solid square from 8 to 23. */
function squareMask(): Uint8ClampedArray {
  const W = 40;
  const data = new Uint8ClampedArray(W * W * 4);
  for (let y = 8; y < 24; y++) for (let x = 8; x < 24; x++) data[(y * W + x) * 4 + 3] = 255;
  return data;
}

it('buildPoints: one bubble per inked grid cell, the same every time', () => {
  const pts = buildPoints(squareMask(), 40, 40, 4);
  expect(pts).toHaveLength(16); // x and y in 8, 12, 16, 20
  expect(buildPoints(squareMask(), 40, 40, 4)).toEqual(pts);
  expect(new Set(pts.map((p) => `${p.hx},${p.hy}`)).size).toBe(16);
  for (const p of pts) {
    expect(p.delay).toBeGreaterThanOrEqual(0);
    expect(p.delay).toBeLessThan(MAX_DELAY);
    expect(p.sx).toBeGreaterThanOrEqual(-40 * 0.2);
    expect(p.sx).toBeLessThanOrEqual(40 * 1.2);
    expect(p.r).toBeGreaterThan(0);
  }
});

it('pointAt: a bubble starts at its start point and ends at home; in calm nothing floats', () => {
  const [p] = buildPoints(squareMask(), 40, 40, 4);
  const out: [number, number] = [0, 0];
  pointAt(p, 0, 1234, true, out);
  expect(out).toEqual([p.sx, p.sy]);
  pointAt(p, 1, 1234, true, out);
  expect(out[0]).toBeCloseTo(p.hx);
  expect(out[1]).toBeCloseTo(p.hy);
  pointAt(p, 1, 1234, false, out); // formed words float a few px
  expect(Math.abs(out[1] - p.hy)).toBeLessThanOrEqual(7);
});

it('springStep: a bubble glides toward its push and settles there', () => {
  const p = { ox: 0, oy: 0, vx: 0, vy: 0 };
  let max = 0;
  for (let i = 0; i < 400; i++) {
    springStep(p, 40, 0);
    max = Math.max(max, p.ox);
  }
  expect(max).toBeGreaterThan(40); // a little bounce past it
  expect(p.ox).toBeCloseTo(40, 1);
});

it('fishStep: the fish glides after its goal, faces the way it swims, and turns round smoothly', () => {
  let f = fishStep(null, 100, 300, 1200, 800, 0, 1);
  expect(f.x).toBe(100); // starts where it is headed
  for (let i = 0; i < 30; i++) f = fishStep(f, 900, 300, 1200, 800, i * 16, 1);
  expect(f.x).toBeGreaterThan(100);
  expect(f.x).toBeLessThan(900); // still on its way
  expect(f.dir).toBe(1);
  for (let i = 0; i < 4; i++) f = fishStep(f, -500, 300, 1200, 800, 500 + i * 16, 1);
  expect(f.dir).toBe(-1);
  expect(f.face).toBeGreaterThan(-1); // still turning
  for (let i = 0; i < 120; i++) f = fishStep(f, -500, 300, 1200, 800, 600 + i * 16, 1);
  expect(f.face).toBeCloseTo(-1, 1);
});
