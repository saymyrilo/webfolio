/**
 * The Projects wall (mockup projects-grid-v2 + v44 wall motion) as pure functions: the grid's size from the window, where
 * each tile slot sits as the wall wraps sideways, which project a cell shows, and the motion: glide, shrink when fast, bob,
 * lean toward the mouse, drift toward the side the mouse points to, and the spotlight's ease. Steps are per 60 fps frame.
 */
import { clamp, lerp } from '../engine/math';

export const ROWS = 3;
/** 12 projects = 4 columns of 3, repeating sideways forever. */
export const PROJECT_COLS = 4;

/** Kept clear under the last row, so the hint bubble doesn't cover its title cards. */
const HINT_ROOM = 40;

export type WallGeo = {
  W: number;
  H: number;
  /** room above the first row for the top bar */
  top0: number;
  /** cell width and height; a tile sits in the middle of its cell */
  CW: number;
  CH: number;
  TW: number;
  TH: number;
  /** tile slots across (enough to cover the window plus a cell each side) and the width they span */
  cols: number;
  span: number;
};

/** About three columns in view on a laptop; fewer on narrow screens (1.4 on a phone), so a tile stays readable. */
export function wallGeometry(W: number, H: number): WallGeo {
  const top0 = Math.max(H * 0.08, 70);
  const CW = W / clamp(W / 400, 1.4, 3);
  const CH = (H - top0 - HINT_ROOM) / ROWS;
  const TW = Math.round(CW * 0.72);
  const TH = Math.round(Math.min(CH * 0.8, TW * 0.68));
  const cols = Math.ceil(W / CW) + 2;
  return { W, H, top0, CW, CH, TW, TH, cols, span: cols * CW };
}

export const mod = (a: number, n: number): number => ((a % n) + n) % n;

/** The left edge of tile slot `q`'s cell on screen, wrapped into [-CW, span - CW). */
export const slotX = (q: number, ox: number, g: WallGeo): number => mod(q * g.CW + ox, g.span) - g.CW;

/** Which of the wall's endless columns a cell whose left edge is at screen `x` belongs to. */
export const cellAt = (x: number, ox: number, CW: number): number => Math.round((x - ox) / CW);

/** The project (0–11) a cell shows. */
export const projectAt = (cell: number, row: number): number => mod(cell, PROJECT_COLS) * ROWS + row;

/** A tile's centre on screen: its cell's middle, bobbing gently on its own rhythm, pulled in a little while shrunk, leaning. */
export function tileCentre(
  q: number,
  r: number,
  ox: number,
  g: WallGeo,
  now: number,
  shrink: number,
  calm: boolean,
  hx: number,
  hy: number,
): { x: number; y: number } {
  const ph = q * 1.3 + r * 2.1;
  const fl = calm ? 0 : 1;
  const px = slotX(q, ox, g) + g.CW / 2 + Math.cos(now / 2300 + ph) * 2.5 * fl;
  const py = g.top0 + r * g.CH + g.CH / 2 + Math.sin(now / 1700 + ph) * 5 * fl;
  const k = 0.85 + 0.15 * shrink;
  return { x: g.W / 2 + (px - g.W / 2) * k + hx, y: g.H / 2 + (py - g.H / 2) * k + hy };
}

// ---------------------------------------------------------------- motion

/** A flick glides on and slows (0.92 a frame) until it stops. */
export function glideStep(m: { ox: number; wv: number }): void {
  m.ox += m.wv;
  m.wv *= 0.92;
  if (Math.abs(m.wv) < 0.02) m.wv = 0;
}

/** Faster scroll = smaller tiles (down to 0.55), easing back as it slows. */
export const shrinkStep = (shrink: number, wv: number): number => lerp(shrink, 1 - Math.min(0.45, Math.abs(wv) / 70), 0.15);

/** The drift speed the mouse asks for: none near the middle, faster toward the edges, gentler while over a tile. */
export function steerTarget(mx: number, W: number, overTile: boolean): number {
  const d = mx - W / 2;
  const n = Math.min(1.15, Math.abs(d) / (W / 2));
  if (n <= 0.12) return 0;
  return -Math.sign(d) * (0.35 + 6.2 * n ** 1.7) * 0.5 * (overTile ? 0.35 : 1);
}
export const steerStep = (sv: number, target: number): number => lerp(sv, target, 0.06);

/** How far a hovered tile leans toward the mouse (capped at 16 × 12 px). */
export const leanGoal = (mx: number, my: number, cx: number, cy: number): { gx: number; gy: number } => ({
  gx: clamp((mx - cx) * 0.06, -16, 16),
  gy: clamp((my - cy) * 0.06, -12, 12),
});

/** The offset at which world column `c` is in the middle of the window, and back (fractional). */
const offsetOf = (c: number, g: WallGeo): number => g.W / 2 - g.CW / 2 - c * g.CW;
const columnOf = (ox: number, g: WallGeo): number => (g.W / 2 - g.CW / 2 - ox) / g.CW;

/** Where the wall opens: whole columns, the first project's column leftmost (or in the middle on a phone). */
export const homeOffset = (g: WallGeo): number => offsetOf(Math.round((g.W / g.CW - 1) / 2), g);

/** An arrow key: the next column over, centred (`dir` 1 moves the view right). */
export const stepOffset = (from: number, dir: 1 | -1, g: WallGeo): number => offsetOf(Math.round(columnOf(from, g)) + dir, g);

/** After a resize the same column stays in the middle. */
export const resizeOffset = (ox: number, was: WallGeo, g: WallGeo): number => offsetOf(columnOf(ox, was), g);

/** The offset that brings the nearest column showing project `idx` to the middle of the window. */
export function centreOffset(idx: number, ox: number, g: WallGeo): number {
  const want = Math.floor(idx / ROWS);
  const now = Math.round(columnOf(ox, g));
  return offsetOf(now + mod(want - now + 1, PROJECT_COLS) - 1, g);
}

/** Ease toward a goal (a key press, a focused project) and land on it exactly. */
export function goalStep(m: { ox: number; goal: number | null }): void {
  if (m.goal === null) return;
  m.ox += (m.goal - m.ox) * 0.12;
  if (Math.abs(m.goal - m.ox) < 0.5) {
    m.ox = m.goal;
    m.goal = null;
  }
}

// ---------------------------------------------------------------- spotlight

export type Spot = { x: number; y: number; rx: number; ry: number; a: number };

/** A soft white vignette round the room; after resting on a tile, a spotlight whose clear middle hides under that tile. */
export const spotGoal = (tile: { x: number; y: number; w: number; h: number } | null, W: number, H: number): Spot =>
  tile ? { x: tile.x, y: tile.y, rx: tile.w * 0.42, ry: tile.h * 0.42, a: 0.82 } : { x: W / 2, y: H / 2, rx: W * 0.78, ry: H * 0.75, a: 0.3 };

/** Its position keeps up with the tile (0.2); its size and strength gather over about a second (0.05). */
export function spotStep(vs: Spot, to: Spot): void {
  vs.x = lerp(vs.x, to.x, 0.2);
  vs.y = lerp(vs.y, to.y, 0.2);
  vs.rx = lerp(vs.rx, to.rx, 0.05);
  vs.ry = lerp(vs.ry, to.ry, 0.05);
  vs.a = lerp(vs.a, to.a, 0.05);
}
