/**
 * The Projects aquarium, drawn in code: a stand-in for the agreed live-feed video (mockup projects-grid-v2's tank, without
 * its reference photos). A back layer made once per size (deep water, far rocks, sand) slides a little with the wall for
 * depth; then each frame: two layers of caustic light, light rays from the surface, swaying plants, the v2 fish, an air
 * stone's bubble column, and the lamp glass's darker corners. With a video behind, only the rays and the glass are drawn.
 */
import { sprite } from '../engine/canvas';
import { hashRnd } from '../engine/math';
import { mod } from './wallModel';

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

type Species = { body: [string, string]; stripe: string | null; n: number; len: number };
const SPECIES: Species[] = [
  { body: ['#ff8a1f', '#ff5a00'], stripe: '#fff', n: 3, len: 1 }, // orange, white bands
  { body: ['#2d6bff', '#123fb0'], stripe: '#ffd23a', n: 0, len: 1.2 }, // blue, a yellow tail patch
  { body: ['#ffe44a', '#f2b800'], stripe: null, n: 0, len: 0.9 }, // yellow
  { body: ['#9cf2ff', '#3cb6e6'], stripe: '#0b3f6b', n: 2, len: 0.8 }, // pale, dark bands
];
type Fish = { s: Species; x: number; y: number; z: number; v: number; ph: number };
type Bub = { x: number; y: number; r: number; v: number };
type Plant = { x: number; h: number; w: number; ph: number; col: string };

export type Tank = {
  W: number;
  H: number;
  back: HTMLCanvasElement | null;
  ray: HTMLCanvasElement;
  glass: CanvasGradient;
  fish: Fish[];
  bubbles: Bub[];
  plants: Plant[];
  /** the sand line's height at a world x (periodic in W) */
  sandY: (x: number) => number;
};

// ---------------------------------------------------------------- caustics: a tileable texture made once

const CN = 192;
let causticTile: HTMLCanvasElement | null = null;
function caustic(): HTMLCanvasElement | null {
  if (causticTile) return causticTile;
  const c = document.createElement('canvas');
  c.width = c.height = CN;
  const g = c.getContext('2d');
  if (!g) return null;
  const img = g.createImageData(CN, CN);
  // integer frequencies over the tile keep it seamless; bright where the waves cancel out: a mesh of thin wavy lines
  const w = (x: number, y: number, a: number, b: number, c2: number, d: number) => Math.sin((TAU * (a * x + b * y)) / CN + 1.4 * Math.sin((TAU * (c2 * x + d * y)) / CN));
  for (let y = 0; y < CN; y++)
    for (let x = 0; x < CN; x++) {
      const f = (w(x, y, 2, 1, 1, -1) + w(x, y, -1, 2, 2, 1) + w(x, y, 3, -2, -1, 2)) / 3;
      const v = (1 - Math.min(1, Math.abs(f) * 2.2)) ** 5;
      const i = (y * CN + x) * 4;
      img.data[i] = 225;
      img.data[i + 1] = 250;
      img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(v * 255);
    }
  g.putImageData(img, 0, 0);
  causticTile = c;
  return c;
}

/** One light ray: soft at both sides, fading with depth; stretched and slanted when drawn. */
const raySprite = (): HTMLCanvasElement =>
  sprite('tank-ray', 128, (g, S) => {
    const across = g.createLinearGradient(0, 0, S, 0);
    for (const [at, a] of [[0, 0], [0.25, 0.06], [0.5, 0.2], [0.75, 0.06], [1, 0]]) across.addColorStop(at, `rgba(205,242,255,${a})`);
    g.fillStyle = across;
    g.fillRect(0, 0, S, S);
    const down = g.createLinearGradient(0, 0, 0, S);
    down.addColorStop(0, 'rgba(0,0,0,0)');
    down.addColorStop(1, '#000');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = down;
    g.fillRect(0, 0, S, S);
  });

// ---------------------------------------------------------------- building

/** Everything that depends only on the size: the back layer, gradients, and the creatures' starting places (seeded). */
export function makeTank(g: G, W: number, H: number, dpr: number): Tank {
  const rnd = hashRnd(0.37, 0.61);
  const sandY = (x: number) => H * 0.885 + Math.sin((x / W) * TAU * 2) * H * 0.014 + Math.sin((x / W) * TAU * 5 + 1) * H * 0.006;

  let back: HTMLCanvasElement | null = document.createElement('canvas');
  back.width = Math.round(W * dpr);
  back.height = Math.round(H * dpr);
  const b = back.getContext('2d');
  if (b) {
    b.scale(dpr, dpr);
    const water = b.createLinearGradient(0, 0, 0, H);
    water.addColorStop(0, '#62d2ff');
    water.addColorStop(0.3, '#1d86d6');
    water.addColorStop(0.72, '#0c519e');
    water.addColorStop(1, '#083a76');
    b.fillStyle = water;
    b.fillRect(0, 0, W, H);
    // the surface, catching the light
    const top = b.createLinearGradient(0, 0, 0, H * 0.08);
    top.addColorStop(0, 'rgba(235,252,255,.55)');
    top.addColorStop(1, 'rgba(235,252,255,0)');
    b.fillStyle = top;
    b.fillRect(0, 0, W, H * 0.08);
    // far rocks and coral heads, hazy blue; each drawn at x and x ± W so the layer wraps without a seam
    for (let k = 0; k < 9; k++) {
      const x = rnd() * W;
      const r = H * (0.05 + rnd() * 0.09);
      const y = H * (0.86 + rnd() * 0.04);
      b.fillStyle = `rgba(8,52,110,${0.35 + rnd() * 0.25})`;
      for (const dx of [-W, 0, W]) {
        b.beginPath();
        b.ellipse(x + dx, y, r * 1.3, r, 0, Math.PI, 0);
        b.fill();
      }
    }
    // the sand, under a little water haze
    const sand = b.createLinearGradient(0, H * 0.86, 0, H);
    sand.addColorStop(0, '#f0dca0');
    sand.addColorStop(1, '#cfa95f');
    b.fillStyle = sand;
    b.beginPath();
    b.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) b.lineTo(x, sandY(x));
    b.lineTo(W, H);
    b.fill();
    const haze = b.createLinearGradient(0, H * 0.86, 0, H);
    haze.addColorStop(0, 'rgba(30,140,200,.3)');
    haze.addColorStop(1, 'rgba(10,70,140,.12)');
    b.fillStyle = haze;
    b.fill();
  } else back = null;

  const ray = raySprite();
  const glass = g.createRadialGradient(W / 2, H * 0.35, H * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  glass.addColorStop(0, 'rgba(0,0,0,0)');
  glass.addColorStop(1, 'rgba(0,25,70,.38)');

  const many = W < 700 ? 8 : 14;
  const fish = Array.from({ length: many }, (_, i) => ({
    s: SPECIES[i % SPECIES.length],
    x: rnd(),
    y: 0.14 + rnd() * 0.62,
    z: 0.45 + rnd() * 0.55,
    v: (0.00025 + rnd() * 0.0004) * (rnd() < 0.5 ? -1 : 1),
    ph: rnd() * TAU,
  })).sort((a, b2) => a.z - b2.z);
  const bubbles = Array.from({ length: 26 }, () => ({ x: 0.1 + rnd() * 0.05, y: rnd(), r: 1 + rnd() * 3, v: 0.0012 + rnd() * 0.0015 }));
  const plants = Array.from({ length: 9 }, () => ({
    x: rnd(),
    h: H * (0.12 + rnd() * 0.16),
    w: 5 + rnd() * 5,
    ph: rnd() * TAU,
    col: rnd() < 0.5 ? '#3fae4a' : '#2b8f5a',
  }));
  return { W, H, back, ray, glass, fish, bubbles, plants, sandY };
}

// ---------------------------------------------------------------- drawing

function drawFish(g: G, f: Fish, W: number, H: number, t: number, size0: number): void {
  const size = size0 * f.z * f.s.len;
  const x = f.x * (W + 200) - 100;
  const y = f.y * H + Math.sin(t / 900 + f.ph) * 10 * f.z;
  g.save();
  g.translate(x, y);
  g.scale(f.v < 0 ? -1 : 1, 1);
  g.globalAlpha = 0.55 + 0.45 * f.z;
  // the tail
  g.save();
  g.translate(-size * 0.9, 0);
  g.rotate(Math.sin(t / 140 + f.ph) * 0.35);
  g.fillStyle = f.s.body[1];
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(-size * 0.55, -size * 0.38);
  g.lineTo(-size * 0.45, 0);
  g.lineTo(-size * 0.55, size * 0.38);
  g.closePath();
  g.fill();
  g.restore();
  // the body, its markings, the gloss and the eye
  const gr = g.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
  gr.addColorStop(0, f.s.body[0]);
  gr.addColorStop(1, f.s.body[1]);
  g.fillStyle = gr;
  g.beginPath();
  g.ellipse(0, 0, size, size * 0.48, 0, 0, TAU);
  g.fill();
  if (f.s.stripe) {
    g.save();
    g.clip();
    g.fillStyle = f.s.stripe;
    if (f.s.n) for (let k = 0; k < f.s.n; k++) g.fillRect(-size * 0.55 + k * size * 0.6, -size, size * 0.16, size * 2);
    else g.fillRect(-size * 1.1, size * 0.18, size * 0.5, size * 0.4);
    g.restore();
  }
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.beginPath();
  g.ellipse(size * 0.1, -size * 0.22, size * 0.55, size * 0.12, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(size * 0.62, -size * 0.08, size * 0.11, 0, TAU);
  g.fill();
  g.fillStyle = '#061a33';
  g.beginPath();
  g.arc(size * 0.65, -size * 0.08, size * 0.06, 0, TAU);
  g.fill();
  g.restore();
}

/**
 * One frame of the tank. `ox` is the wall's offset (the back layer moves with it at 0.12, the plants at 0.3, for depth);
 * `steps` 60 fps steps of motion have passed (0 in calm: a still picture); `video`: only the rays and the glass.
 */
export function drawTank(g: G, k: Tank, t: number, ox: number, steps: number, video: boolean): void {
  const { W, H } = k;
  const par = mod(ox * 0.12, W);
  if (video) g.clearRect(0, 0, W, H);
  else {
    if (k.back) {
      g.drawImage(k.back, par - W, 0, W, H);
      g.drawImage(k.back, par, 0, W, H);
    } else {
      g.fillStyle = '#0e4fa0';
      g.fillRect(0, 0, W, H);
    }
    // caustic light from the surface: two layers drifting different ways make it shimmer
    const tile = caustic();
    if (tile) {
      const pat = g.createPattern(tile, 'repeat');
      if (pat) {
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = pat;
        for (const [sc, vx, vy, a] of [
          [1.7, 1 / 60, 1 / 85, 0.11],
          [2.3, -1 / 75, 1 / 110, 0.08],
        ] as const) {
          g.globalAlpha = a;
          pat.setTransform(new DOMMatrix([sc, 0, 0, sc, t * vx + ox * 0.12, t * vy]));
          g.fillRect(0, 0, W, H * 0.9);
        }
        g.restore();
      }
    }
  }
  // light rays from the top
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let n = 0; n < 5; n++) {
    const x0 = W * (0.06 + n * 0.21) + Math.sin(t / 4000 + n * 1.7) * 30;
    const w = 110 + 70 * Math.sin(n * 2.4);
    g.save();
    g.globalAlpha = 0.75 + 0.25 * Math.sin(t / 2600 + n * 2);
    g.transform(1, 0, 0.16, 1, x0 - w / 2, 0); // slanting down to the right
    g.drawImage(k.ray, 0, 0, w, H);
    g.restore();
  }
  g.restore();
  if (!video) {
    // plants, swaying more toward their tips
    const pp = mod(ox * 0.3, W);
    g.lineCap = 'round';
    for (const p of k.plants) {
      const x = mod(p.x * W + pp, W + 60) - 30;
      const base = k.sandY(x - par) + 6; // on the sand, which slides at the back layer's pace
      const sway = Math.sin(t / 1400 + p.ph) * p.h * 0.12;
      g.strokeStyle = p.col;
      for (let s = 0; s < 3; s++) {
        g.lineWidth = p.w * (1 - s * 0.28);
        g.beginPath();
        g.moveTo(x + (s - 1) * p.w, base);
        g.quadraticCurveTo(x + (s - 1) * p.w * 1.6 - sway * 0.3, base - p.h * 0.55, x + (s - 1) * p.w * 0.8 + sway, base - p.h * (0.8 + s * 0.12));
        g.stroke();
      }
    }
    // the fish, far ones first
    const size0 = 34 * Math.max(0.65, Math.min(W, H * 1.6) / 1100);
    for (const f of k.fish) {
      f.x += f.v * steps;
      if (f.x > 1.1) f.x = -0.1;
      if (f.x < -0.1) f.x = 1.1;
      drawFish(g, f, W, H, t, size0);
    }
    // the air stone's bubble column
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.strokeStyle = 'rgba(255,255,255,.8)';
    g.lineWidth = 1;
    for (const b of k.bubbles) {
      b.y -= b.v * steps;
      if (b.y < -0.02) b.y = 1.02;
      g.beginPath();
      g.arc(b.x * W + Math.sin(t / 500 + b.r) * 4, b.y * H * 0.9, b.r, 0, TAU);
      g.fill();
    }
  }
  // the lamp's glass: darker toward the corners
  g.fillStyle = k.glass;
  g.fillRect(0, 0, W, H);
}
