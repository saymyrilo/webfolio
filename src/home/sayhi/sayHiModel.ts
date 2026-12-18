/**
 * Say hi (v44 #talk) as pure functions: the section's timeline, the bubbles sampled from the words and the curved paths
 * they fly in on, the parting push of the cursor and the fish (v44 partOffset), the bubbles' spring, and the fish's swim.
 * Per-frame steps are written for 60 fps; the component runs them once per 60 fps frame that passed.
 */
import type { SectionBox } from '../../engine/layout';
import { clamp, ease, hashRnd, lerp } from '../../engine/math';

/** 0 when the section's top reaches the window's bottom edge, 1 when its pin lets go. */
export const talkProgress = (box: SectionBox, sy: number, vh: number): number =>
  box.h > 0 ? clamp((sy + vh - box.top) / box.h, 0, 1) : 0;

/** The bubbles gather over this first part of the timeline. */
export const GATHER_END = 0.42;
/** Each bubble waits up to this much of the gathering before it sets off. */
export const MAX_DELAY = 0.35;
export const gatherAt = (T: number): number => clamp(T / GATHER_END, 0, 1);
/** How far one bubble is home, 0..1, eased. */
export const homeAt = (pr: number, delay: number): number => ease(clamp((pr - delay) / (1 - MAX_DELAY), 0, 1));

// ---------------------------------------------------------------- the fish's crossing

export const FISH_FROM = 0.44;
export const FISH_SPAN = 0.54;
/** It starts and ends this far off the edges. */
export const FISH_OFF = 170;
/** Where the scroll says the fish is headed: off the left before its stretch, off the right after it. */
export const fishGoal = (T: number, W: number): number => lerp(-FISH_OFF, W + FISH_OFF, clamp((T - FISH_FROM) / FISH_SPAN, 0, 1));

export type Fish = { x: number; y: number; ph: number; face: number; dir: number; moved: number };

/** The fish is drawn this much smaller on narrow screens. */
export const fishScale = (W: number): number => clamp(W / 900, 0.55, 1);

/**
 * `frames` 60 fps steps of the fish: it glides after its goal (0.032 a frame), faces the way it swims (turning round
 * smoothly: it narrows, then faces the other way), beats its tail harder the faster it goes, and bobs along a gentle wave.
 */
export function fishStep(f: Fish | null, goal: number, cy: number, W: number, H: number, t: number, frames: number): Fish {
  const prev = f ?? { x: goal, y: cy, ph: 0, face: 1, dir: 1, moved: 0 };
  const x = prev.x + (goal - prev.x) * (1 - (1 - 0.032) ** frames);
  const moved = Math.abs(x - prev.x) / Math.max(1, frames);
  const dir = moved > 0.15 ? Math.sign(x - prev.x) : prev.dir;
  const face = prev.face + (dir - prev.face) * (1 - (1 - 0.07) ** frames);
  const ph = prev.ph + (0.09 + Math.min(0.5, moved * 0.06)) * frames;
  const y = cy + Math.sin((x / W) * 9) * H * 0.035 + Math.sin(t / 900) * 4;
  return { x, y, ph, face, dir, moved };
}

// ---------------------------------------------------------------- parting

/** A capsule (a segment with a radius) that pushes bubbles out of its way. */
export type Obstacle = { x1: number; y1: number; x2: number; y2: number; r: number; s: number; shoulder: number; spread: number; reach: number };

const PUSH = { s: 1.6, shoulder: 0.55, spread: 0.8, reach: 2.6 };

/** The cursor: a circle of r 50 × the window's scale (vscale). */
export const cursorObstacle = (x: number, y: number, vs: number): Obstacle => ({ x1: x, y1: y, x2: x, y2: y, r: 50 * vs, ...PUSH });

/** The fish: its whole body, tail to nose, with the same push as the cursor at its own size. */
export const fishObstacle = (f: Fish, fs: number): Obstacle => ({
  x1: f.x - 46 * f.face * fs,
  y1: f.y + 1,
  x2: f.x + 40 * f.face * fs,
  y2: f.y - 2,
  r: 32 * fs,
  ...PUSH,
});

/**
 * How far the obstacles push a bubble at (px, py), into `out`. Inside an obstacle's radius it is pushed out past the edge;
 * just outside, a soft shoulder that fades with distance curves the parted lines; beyond `reach` radii, nothing.
 */
export function partOffset(px: number, py: number, obs: readonly Obstacle[], out: [number, number]): void {
  out[0] = 0;
  out[1] = 0;
  for (const o of obs) {
    let qx = o.x1;
    let qy = o.y1;
    const sx = o.x2 - o.x1;
    const sy = o.y2 - o.y1;
    const L2 = sx * sx + sy * sy;
    if (L2 > 0) {
      const k = clamp(((px - o.x1) * sx + (py - o.y1) * sy) / L2, 0, 1);
      qx = o.x1 + sx * k;
      qy = o.y1 + sy * k;
    }
    const dx = px - qx;
    const dy = py - qy;
    const d = Math.hypot(dx, dy) || 0.001;
    if (d > o.r * o.reach) continue;
    const push = (d < o.r ? o.r - d : 0) + o.r * o.shoulder * Math.exp(-Math.max(0, d - o.r) / (o.r * o.spread));
    const sc = (push * o.s) / d;
    out[0] += dx * sc;
    out[1] += dy * sc;
  }
}

/** One 60 fps step of a bubble's spring toward its push: it glides out of the way and drifts back with a little float. */
export function springStep(p: { ox: number; oy: number; vx: number; vy: number }, tx: number, ty: number): void {
  p.vx = (p.vx + (tx - p.ox) * 0.05) * 0.89;
  p.vy = (p.vy + (ty - p.oy) * 0.05) * 0.89;
  p.ox += p.vx;
  p.oy += p.vy;
}

// ---------------------------------------------------------------- the words in bubbles

/** The sampling grid: 8 px on wide screens, finer on narrow ones so the words stay full. */
export const sampleStep = (W: number): number => Math.round(clamp(W / 150, 4, 8));

export type Pt = {
  /** home: its place in the words */
  hx: number;
  hy: number;
  /** where it flies in from */
  sx: number;
  sy: number;
  r: number;
  delay: number;
  /** the sideways bulge of its path, px at halfway */
  curl: number;
  ph: number;
  lime: boolean;
  /** its parting spring */
  ox: number;
  oy: number;
  vx: number;
  vy: number;
};

/**
 * One bubble per grid cell (every `step` px) where the words' alpha mask (RGBA, W × H) is inked. Each starts anywhere on
 * (or a little off) the screen and gets its own delay, bulge and phase from a seeded random, so a rebuild looks the same.
 */
export function buildPoints(data: Uint8ClampedArray, W: number, H: number, step: number): Pt[] {
  const pts: Pt[] = [];
  const size = 0.4 + (0.6 * step) / 8;
  const curlScale = clamp(W / 1000, 0.4, 1);
  for (let y = 0; y < H; y += step)
    for (let x = 0; x < W; x += step) {
      if (data[(y * W + x) * 4 + 3] <= 128) continue;
      const rnd = hashRnd(x / W, y / H);
      const sx = -W * 0.2 + rnd() * W * 1.4;
      const sy = -H * 0.2 + rnd() * H * 1.4;
      pts.push({
        hx: x,
        hy: y,
        sx,
        sy,
        r: (3 + rnd() * 1.5) * size,
        delay: rnd() * MAX_DELAY,
        curl: (rnd() - 0.5) * 260 * curlScale,
        ph: rnd() * 6,
        lime: rnd() < 0.12,
        ox: 0,
        oy: 0,
        vx: 0,
        vy: 0,
      });
    }
  return pts;
}

/**
 * Where a bubble `i` of the way home is drawn, into `out`: along a curved path whose sideways bulge is largest halfway;
 * restless while it travels, and once formed the words float on a slow wave (not in calm).
 */
export function pointAt(p: Pt, i: number, t: number, calm: boolean, out: [number, number]): void {
  const dx = p.hx - p.sx;
  const dy = p.hy - p.sy;
  const len = Math.hypot(dx, dy) || 1;
  const bulge = Math.sin(Math.PI * i) * p.curl;
  let gx = p.sx + dx * i - (dy / len) * bulge;
  let gy = p.sy + dy * i + (dx / len) * bulge;
  if (!calm) {
    if (i < 1) {
      gx += Math.sin(t / 700 + p.ph) * 5 * (1 - i);
      gy += Math.cos(t / 600 + p.ph * 1.3) * 5 * (1 - i);
    }
    gy += Math.sin(t / 1100 + p.hx / 140) * 7 * i;
  }
  out[0] = gx;
  out[1] = gy;
}
