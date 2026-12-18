/**
 * Pipeline (v44 #pipeline) as pure functions: which stage a progress through the pin is in, the stage before and after,
 * where the knob sits on the rail, the camera's spring, and the bubbles' paths across the four stage screens.
 * Progress p runs 0..1 through the pin; stage i sits at p = i / 3.
 */
import { pipelineStages } from '../../content/pipeline';
import { clamp, ease } from '../../engine/math';

export const LAST_STAGE = pipelineStages.length - 1;

export const stageFrac = (i: number): number => i / LAST_STAGE;

/** The nearest stage. */
export const stageAt = (p: number): number => Math.min(LAST_STAGE, Math.round(p * LAST_STAGE));

/** A hair (5% of a stage) short of or past a stage counts as on it. */
const ON = 0.05;
export const prevStage = (p: number): number => Math.max(0, Math.ceil(p * LAST_STAGE - ON) - 1);
export const nextStage = (p: number): number => Math.min(LAST_STAGE, Math.floor(p * LAST_STAGE + ON) + 1);

/** The rail reaches this far past Ingest and Serve, so the knob sits right under each stage point. */
export const RAIL_PAD = 14;
export const knobX = (p: number, railW: number): number => RAIL_PAD + p * (railW - RAIL_PAD * 2);
/** The green fill: up to the knob, and all the way to the end at Serve. */
export const fillW = (p: number, railW: number): number => knobX(p, railW) + p * RAIL_PAD;
/** A pointer's x on a rail (its left edge and width) as a progress. */
export const railFrac = (x: number, left: number, w: number): number => clamp((x - left - RAIL_PAD) / (w - RAIL_PAD * 2), 0, 1);

// ---------------------------------------------------------------- camera

const SPRING_K = 0.022;
const SPRING_DAMP = 0.88;
export type Spring = { x: number; v: number };

/**
 * One 60 fps step of the camera chasing `goal`: it overshoots a stage change by ~5% and settles in about a second,
 * like the nav pill. Close enough, it lands exactly, so a still page stops redrawing.
 */
export function springStep(s: Spring, goal: number): Spring {
  const v = (s.v + (goal - s.x) * SPRING_K) * SPRING_DAMP;
  const x = s.x + v;
  if (Math.abs(goal - x) < 0.25 && Math.abs(v) < 0.05) return { x: goal, v: 0 };
  return { x, v };
}

// ---------------------------------------------------------------- bubbles

/** A seeded random stream (v44's hashRnd): the same picture on every load and resize. */
export function hashRnd(a: number, b: number): () => number {
  let h = (Math.floor(a * 977) * 73856093) ^ (Math.floor(b * 977) * 19349663);
  return () => {
    h = (Math.imul(h, 1103515245) + 12345) | 0;
    return ((h >>> 8) & 0xffff) / 65536;
  };
}

/** Bubble colours as "r,g,b", one per lane. */
export const DROP_COLORS = ['120,200,255', '150,240,120', '255,200,110', '255,140,200'] as const;

export type Drop = { p: readonly (readonly [number, number])[]; col: string; r: number; delay: number };

const N_DROPS = 56;
const BAR_HEIGHTS = [3, 5, 4, 8, 6, 8, 7];

/** How much the fixed-size parts of the picture shrink on a narrow stage. */
export const pictureScale = (W: number): number => clamp(W / 700, 0.5, 1);

/**
 * Each bubble's place on each of the four stage screens (screen i spans x i·W..(i+1)·W): scattered (Ingest), in four
 * lanes (Transform), in three table rows (Store), stacked into seven bars (Serve).
 */
export function layoutDrops(W: number, H: number): Drop[] {
  const sc = pictureScale(W);
  const top = H * 0.14;
  const h = H * 0.62;
  const drops: Drop[] = [];
  for (let k = 0; k < N_DROPS; k++) {
    const col = k % 4;
    const rnd = hashRnd(k / N_DROPS, 0.37);
    const p0: [number, number] = [W * 0.5 + (rnd() - 0.5) * W * 0.6, top + rnd() * h];
    const p1: [number, number] = [W * 1.5 + (col - 1.5) * 54 * sc, top + 20 + (Math.floor(k / 4) * (h - 40)) / 14];
    const layer = k % 3;
    const pos = Math.floor(k / 3);
    const p2: [number, number] = [W * 2.5 + (-180 + (pos % 19) * 20) * sc, top + 40 + layer * (h / 3) + (pos >= 19 ? 14 : 0)];
    const bi = k % 7;
    const hi = Math.floor(k / 7);
    const p3: [number, number] = [W * 3.5 + (-150 + bi * 50) * sc, top + h - (hi % BAR_HEIGHTS[bi]) * 24 * sc];
    drops.push({ p: [p0, p1, p2, p3], col: DROP_COLORS[col], r: (7 + rnd() * 3) * Math.max(0.7, sc), delay: rnd() * 0.25 });
  }
  return drops;
}

const LIFT = 80;

/**
 * Where a bubble is when the camera is `T` screens along (0..3): it waits for its own small delay, then hops along an
 * arc to the next stage's point, a little ahead of the camera, so the whole picture bounces with it.
 */
export function dropAt(d: Drop, T: number, sc = 1): { x: number; y: number } {
  const s = clamp(T - d.delay, 0, LAST_STAGE - 0.001);
  const i = Math.floor(s);
  const f = T - d.delay < 0 ? 0 : ease(Math.min(1, (s - i) * 1.4));
  const [x0, y0] = d.p[i];
  const [x1, y1] = d.p[Math.min(LAST_STAGE, i + 1)];
  return { x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f - Math.sin(f * Math.PI) * LIFT * sc };
}
