import { BUD_FROM, BUD_TO, budAt } from './bud';

it('starts inside the menu button and ends as its own bubble under it', () => {
  expect(budAt(0).y).toBeCloseTo(BUD_FROM);
  expect(budAt(0)).toMatchObject({ r: 8, from: 23, x: 0, apart: false });
  expect(budAt(1).y).toBeCloseTo(BUD_TO);
  expect(budAt(1)).toMatchObject({ r: 25, x: 1, apart: true });
  expect(budAt(1).from).toBeCloseTo(23);
});

it('stays joined by a neck until it tears: the blobs are near enough to flow together, then no longer', () => {
  const gap = (k: number) => budAt(k).y - BUD_FROM - budAt(k).r - budAt(k).from;
  const tear = Array.from({ length: 101 }, (_, i) => i / 100).find((k) => budAt(k).apart)!;
  for (let k = 0; k < tear - 0.02; k += 0.01) expect(gap(k)).toBeLessThan(7);
  expect(gap(tear)).toBeGreaterThan(5);
  expect(budAt(tear).r).toBeGreaterThan(23);
});

it('tears free once, shows its × late, and overshoots a little before it rests', () => {
  const steps = Array.from({ length: 101 }, (_, i) => budAt(i / 100));
  expect(steps.filter((s, i) => i > 0 && s.apart !== steps[i - 1].apart)).toHaveLength(1);
  expect(budAt(0.5).x).toBe(0);
  const far = Math.max(...steps.map((s) => s.y));
  expect(far).toBeGreaterThan(BUD_TO + 1);
  expect(far).toBeLessThan(BUD_TO + 12);
  expect(Math.min(...steps.map((s) => s.from))).toBeCloseTo(20.5);
});
