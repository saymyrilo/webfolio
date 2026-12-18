import { pipelineStages } from '../../content/pipeline';
import { ease } from '../../engine/math';
import {
  LAST_STAGE,
  RAIL_PAD,
  dropAt,
  fillW,
  hashRnd,
  knobX,
  layoutDrops,
  nextStage,
  prevStage,
  railFrac,
  springStep,
  stageAt,
  stageFrac,
} from './pipelineModel';

it('has four stages, Ingest to Serve, each a third of the pin apart', () => {
  expect(pipelineStages.map((s) => s.title)).toEqual(['Ingest', 'Transform', 'Store', 'Serve']);
  expect(LAST_STAGE).toBe(3);
  expect([0, 1, 2, 3].map(stageFrac)).toEqual([0, 1 / 3, 2 / 3, 1]);
});

it('stageAt: the nearest stage', () => {
  expect(stageAt(0)).toBe(0);
  expect(stageAt(0.16)).toBe(0);
  expect(stageAt(0.17)).toBe(1);
  expect(stageAt(0.5)).toBe(2); // halfway between Transform and Store rounds on
  expect(stageAt(1)).toBe(3);
});

it('prevStage / nextStage: the stage before or after, counting a hair short of a stage as on it', () => {
  expect(nextStage(0)).toBe(1);
  expect(nextStage(1 / 3)).toBe(2);
  expect(nextStage(1 / 3 - 0.01)).toBe(2); // just short of Transform: next is Store
  expect(nextStage(0.4)).toBe(2);
  expect(nextStage(1)).toBe(3);
  expect(prevStage(1)).toBe(2);
  expect(prevStage(2 / 3 + 0.01)).toBe(1); // just past Store: previous is Transform
  expect(prevStage(0.5)).toBe(1);
  expect(prevStage(0)).toBe(0);
});

it('the knob sits under each stage point, and the green reaches past Ingest and Serve', () => {
  const W = 600;
  expect(knobX(0, W)).toBe(RAIL_PAD);
  expect(knobX(1, W)).toBe(W - RAIL_PAD);
  expect(knobX(0.5, W)).toBe(W / 2);
  expect(fillW(0, W)).toBe(RAIL_PAD);
  expect(fillW(1, W)).toBe(W); // full at Serve
});

it('railFrac: a pointer x on the rail as a progress, clamped to 0..1', () => {
  expect(railFrac(100 + RAIL_PAD, 100, 600)).toBe(0);
  expect(railFrac(100 + 300, 100, 600)).toBe(0.5);
  expect(railFrac(50, 100, 600)).toBe(0);
  expect(railFrac(900, 100, 600)).toBe(1);
});

it('the camera spring overshoots a 1.2 s stage glide by ~5%, then settles exactly', () => {
  const GLIDE = 70; // frames at 60 fps
  let s = { x: 0, v: 0 };
  let max = 0;
  let frames = 0;
  while (frames < 400 && !(frames > GLIDE && s.x === 1000 && s.v === 0)) {
    s = springStep(s, 1000 * ease(Math.min(1, frames / GLIDE)));
    max = Math.max(max, s.x);
    frames++;
  }
  expect(max).toBeGreaterThan(1030);
  expect(max).toBeLessThan(1090);
  expect(frames).toBeLessThan(170); // settled ~1.4 s after the glide ends
  expect(s).toEqual({ x: 1000, v: 0 });
});

it('hashRnd is seeded: the same seed gives the same numbers, all in 0..1', () => {
  const a = hashRnd(0.25, 0.37);
  const b = hashRnd(0.25, 0.37);
  const xs = Array.from({ length: 20 }, () => a());
  expect(Array.from({ length: 20 }, () => b())).toEqual(xs);
  expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
  expect(new Set(xs).size).toBeGreaterThan(15);
});

it('layoutDrops: 56 bubbles, the same every time, one path point per stage screen', () => {
  const W = 800;
  const H = 600;
  const drops = layoutDrops(W, H);
  expect(drops).toHaveLength(56);
  expect(layoutDrops(W, H)).toEqual(drops);
  for (const d of drops) {
    expect(d.p).toHaveLength(4);
    d.p.forEach(([x], i) => {
      expect(x).toBeGreaterThanOrEqual(i * W);
      expect(x).toBeLessThanOrEqual((i + 1) * W);
    });
    expect(d.delay).toBeGreaterThanOrEqual(0);
    expect(d.delay).toBeLessThan(0.25);
  }
});

it('dropAt: at the start each bubble is at its Ingest point, at the end at its Serve point', () => {
  const [d] = layoutDrops(800, 600);
  expect(dropAt(d, 0)).toEqual({ x: d.p[0][0], y: d.p[0][1] });
  const end = dropAt(d, 3);
  expect(end.x).toBeCloseTo(d.p[3][0]);
  expect(end.y).toBeCloseTo(d.p[3][1]);
});
