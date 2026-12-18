/**
 * The Projects aquarium, drawn in code: a stand-in for the agreed live-feed video (mockup projects-grid-v2's tank, without
 * its reference photos). Every piece is painted ONCE, on its own small canvas, and after that only moved with transforms:
 * the sand and far rocks, two sheets of caustic light, light rays, plants, the v2 fish. Painting a window-sized canvas every
 * frame took ~55 ms in the owner's Firefox (WebGL off means the CPU paints canvases). The one thing still painted per frame
 * is the air stone's narrow strip of bubbles. The water and the glass are plain CSS. With a video behind, only the rays are made.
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
type Fish = { el: HTMLElement; tail: HTMLElement; x: number; y: number; z: number; v: number; ph: number };
type Bub = { x: number; y: number; r: number; v: number };
type Plant = { el: HTMLElement; x: number; w: number; h: number; ph: number };
type Sheet = { el: HTMLElement; S: number; vx: number; vy: number };
type Ray = { el: HTMLElement; n: number; w: number };

export type Tank = {
  /**
   * One frame. `ox` is the wall's offset (the floor and light move with it at 0.12, the plants at 0.3, for depth); `steps`
   * 60 fps steps of motion have passed (0 in calm: a still picture).
   */
  step: (t: number, ox: number, steps: number) => void;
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
    for (const [at, a] of [[0, 0], [0.25, 0.1], [0.5, 0.32], [0.75, 0.1], [1, 0]]) across.addColorStop(at, `rgba(205,242,255,${a})`);
    g.fillStyle = across;
    g.fillRect(0, 0, S, S);
    const down = g.createLinearGradient(0, 0, 0, S);
    down.addColorStop(0, 'rgba(0,0,0,0)');
    down.addColorStop(1, '#000');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = down;
    g.fillRect(0, 0, S, S);
  });

// ---------------------------------------------------------------- pieces, each painted once

/** A `w × h` canvas (CSS px) painted once by `draw`; absolutely placed at 0, 0 by the CSS and moved by transforms. */
function piece(w: number, h: number, scale: number, draw: (g: G) => void): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w * scale));
  cv.height = Math.max(1, Math.round(h * scale));
  cv.style.width = `${w}px`;
  cv.style.height = `${h}px`;
  const g = cv.getContext('2d');
  if (g) {
    g.scale(scale, scale);
    draw(g);
  }
  return cv;
}

const FLOOR_TOP = 0.7; // the floor piece starts here, above the highest rock

/** The sand line's height at a world x (periodic in W). */
const sandLine = (W: number, H: number) => (x: number) =>
  H * 0.885 + Math.sin((x / W) * TAU * 2) * H * 0.014 + Math.sin((x / W) * TAU * 5 + 1) * H * 0.006;

/** Far rocks and sand, two windows wide so it can slide one window either way without a seam. */
function makeFloor(W: number, H: number, dpr: number, rnd: () => number): HTMLCanvasElement {
  const sandY = sandLine(W, H);
  const rocks = Array.from({ length: 9 }, () => ({ x: rnd() * W, r: H * (0.05 + rnd() * 0.09), y: H * (0.86 + rnd() * 0.04), a: 0.35 + rnd() * 0.25 }));
  const cv = piece(W * 2, H * (1 - FLOOR_TOP), dpr, (g) => {
    g.translate(0, -H * FLOOR_TOP);
    for (const k of rocks) {
      g.fillStyle = `rgba(8,52,110,${k.a})`;
      for (const dx of [-W, 0, W, 2 * W]) {
        g.beginPath();
        g.ellipse(k.x + dx, k.y, k.r * 1.3, k.r, 0, Math.PI, 0);
        g.fill();
      }
    }
    // the sand, under a little water haze
    const sand = g.createLinearGradient(0, H * 0.86, 0, H);
    sand.addColorStop(0, '#f0dca0');
    sand.addColorStop(1, '#cfa95f');
    g.fillStyle = sand;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W * 2; x += 8) g.lineTo(x, sandY(x));
    g.lineTo(W * 2, sandY(W * 2));
    g.lineTo(W * 2, H);
    g.fill();
    const haze = g.createLinearGradient(0, H * 0.86, 0, H);
    haze.addColorStop(0, 'rgba(30,140,200,.3)');
    haze.addColorStop(1, 'rgba(10,70,140,.12)');
    g.fillStyle = haze;
    g.fill();
  });
  cv.style.top = `${H * FLOOR_TOP}px`;
  return cv;
}

/** A sheet of caustic light one texture larger than the water, so it can drift by a texture and start again unseen. */
function makeSheet(W: number, H: number, sc: number, vx: number, vy: number, alpha: number): Sheet {
  const S = CN * sc;
  // soft light: one canvas pixel per CSS pixel is plenty
  const el = piece(W + S, H + S, 1, (g) => {
    const tile = caustic();
    const pat = tile && g.createPattern(tile, 'repeat');
    if (!pat) return;
    g.globalAlpha = alpha;
    g.scale(sc, sc);
    g.fillStyle = pat;
    g.fillRect(0, 0, (W + S) / sc, (H + S) / sc);
  });
  return { el, S, vx, vy };
}

const PAD = 2;

function makeFish(s: Species, size: number, z: number, dpr: number): { el: HTMLElement; tail: HTMLElement } {
  const alpha = 0.55 + 0.45 * z;
  const el = document.createElement('div');
  // the tail hangs from its right edge, where it meets the body, and wags about that point
  const tw = size * 0.55, th = size * 0.76;
  const tail = piece(tw + PAD * 2, th + PAD * 2, dpr, (g) => {
    g.translate(tw + PAD, th / 2 + PAD);
    g.globalAlpha = alpha;
    g.fillStyle = s.body[1];
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(-size * 0.55, -size * 0.38);
    g.lineTo(-size * 0.45, 0);
    g.lineTo(-size * 0.55, size * 0.38);
    g.closePath();
    g.fill();
  });
  tail.style.left = `${-size * 0.9 - tw - PAD}px`;
  tail.style.top = `${-th / 2 - PAD}px`;
  tail.style.transformOrigin = `${tw + PAD}px ${th / 2 + PAD}px`;
  const bh = size * 0.48;
  const body = piece(size * 2 + PAD * 2, bh * 2 + PAD * 2, dpr, (g) => {
    g.translate(size + PAD, bh + PAD);
    g.globalAlpha = alpha;
    const gr = g.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
    gr.addColorStop(0, s.body[0]);
    gr.addColorStop(1, s.body[1]);
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(0, 0, size, bh, 0, 0, TAU);
    g.fill();
    // its markings, the gloss and the eye
    if (s.stripe) {
      g.save();
      g.clip();
      g.fillStyle = s.stripe;
      if (s.n) for (let k = 0; k < s.n; k++) g.fillRect(-size * 0.55 + k * size * 0.6, -size, size * 0.16, size * 2);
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
  });
  body.style.left = `${-size - PAD}px`;
  body.style.top = `${-bh - PAD}px`;
  el.append(tail, body);
  return { el, tail };
}

/** Three blades; the piece is `w` wide, its bottom middle stands on the sand. */
function makePlant(w: number, h: number, col: string, dpr: number): { el: HTMLCanvasElement; w: number; h: number } {
  const cw = w * 6, ch = h * 1.06 + w;
  const el = piece(cw, ch, dpr, (g) => {
    g.translate(cw / 2, ch);
    g.strokeStyle = col;
    g.lineCap = 'round';
    for (let s = 0; s < 3; s++) {
      g.lineWidth = w * (1 - s * 0.28);
      g.beginPath();
      g.moveTo((s - 1) * w, 0);
      g.quadraticCurveTo((s - 1) * w * 1.6, -h * 0.55, (s - 1) * w * 0.8, -h * (0.8 + s * 0.12));
      g.stroke();
    }
  });
  el.style.transformOrigin = '50% 100%';
  return { el, w: cw, h: ch };
}

// ---------------------------------------------------------------- the tank

/** Fill `holder` with a tank for a `W × H` window; `video`: something real is playing behind, so only the light is added. */
export function makeTank(holder: HTMLElement, W: number, H: number, dpr: number, video: boolean): Tank {
  const rnd = hashRnd(0.37, 0.61);
  holder.replaceChildren();

  const rays: Ray[] = Array.from({ length: 5 }, (_, n) => {
    const w = 110 + 70 * Math.sin(n * 2.4);
    const el = piece(w, H, 0.25, (g) => g.drawImage(raySprite(), 0, 0, w, H));
    return { el, n, w };
  });
  const moveRays = (t: number) => {
    for (const { el, n, w } of rays) {
      const x = W * (0.06 + n * 0.21) + Math.sin(t / 4000 + n * 1.7) * 30 - w / 2;
      el.style.transform = `matrix(1,0,0.16,1,${x.toFixed(2)},0)`; // slanting down to the right
      el.style.opacity = (0.75 + 0.25 * Math.sin(t / 2600 + n * 2)).toFixed(3);
    }
  };
  if (video) {
    holder.append(...rays.map((r) => r.el));
    return { step: moveRays };
  }

  const floor = makeFloor(W, H, dpr, rnd);
  const water = document.createElement('div'); // clips the light at the sand
  water.className = 'pj-light';
  const sheets = [makeSheet(W, H * 0.9, 1.7, 1 / 60, 1 / 85, 0.2), makeSheet(W, H * 0.9, 2.3, -1 / 75, 1 / 110, 0.15)];
  water.append(...sheets.map((s) => s.el));

  const sandY = sandLine(W, H);
  const plants: Plant[] = Array.from({ length: 9 }, () => {
    const x = rnd();
    const h = H * (0.12 + rnd() * 0.16);
    const w = 5 + rnd() * 5;
    const ph = rnd() * TAU;
    return { ...makePlant(w, h, rnd() < 0.5 ? '#3fae4a' : '#2b8f5a', dpr), x, ph };
  });

  const size0 = 34 * Math.max(0.65, Math.min(W, H * 1.6) / 1100);
  const fish: Fish[] = Array.from({ length: W < 700 ? 8 : 14 }, (_, i) => ({
    s: SPECIES[i % SPECIES.length],
    x: rnd(),
    y: 0.14 + rnd() * 0.62,
    z: 0.45 + rnd() * 0.55,
    v: (0.00025 + rnd() * 0.0004) * (rnd() < 0.5 ? -1 : 1),
    ph: rnd() * TAU,
  }))
    .sort((a, b) => a.z - b.z) // far ones behind
    .map(({ s, ...f }) => ({ ...f, ...makeFish(s, size0 * f.z * s.len, f.z, dpr) }));

  // the air stone's column of bubbles: a strip just wide enough for them
  const bubbles: Bub[] = Array.from({ length: 26 }, () => ({ x: rnd(), y: rnd(), r: 1 + rnd() * 3, v: 0.0012 + rnd() * 0.0015 }));
  const bw = W * 0.05 + 18, bh = H * 0.92;
  const strip = piece(bw, bh, dpr, (g) => {
    g.fillStyle = 'rgba(255,255,255,.55)';
  });
  strip.style.left = `${W * 0.1 - 9}px`;
  const sg = strip.getContext('2d');

  holder.append(floor, water, ...rays.map((r) => r.el), ...plants.map((p) => p.el), ...fish.map((f) => f.el), strip);

  return {
    step: (t, ox, steps) => {
      const par = mod(ox * 0.12, W);
      floor.style.transform = `translate(${(par - W).toFixed(2)}px, 0)`;
      for (const s of sheets) {
        const x = mod(t * s.vx + ox * 0.12, s.S) - s.S;
        const y = mod(t * s.vy, s.S) - s.S;
        s.el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
      }
      moveRays(t);
      const pp = mod(ox * 0.3, W);
      for (const p of plants) {
        const x = mod(p.x * W + pp, W + 60) - 30;
        const base = sandY(x - par) + 6; // on the sand, which slides at the floor's pace
        const lean = -Math.sin(t / 1400 + p.ph) * 0.12;
        p.el.style.transform = `translate(${(x - p.w / 2).toFixed(2)}px, ${(base - p.h).toFixed(2)}px) matrix(1,0,${lean.toFixed(4)},1,0,0)`;
      }
      for (const f of fish) {
        f.x += f.v * steps;
        if (f.x > 1.1) f.x = -0.1;
        if (f.x < -0.1) f.x = 1.1;
        const x = f.x * (W + 200) - 100;
        const y = f.y * H + Math.sin(t / 900 + f.ph) * 10 * f.z;
        f.el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scaleX(${f.v < 0 ? -1 : 1})`;
        f.tail.style.transform = `rotate(${(Math.sin(t / 140 + f.ph) * 0.35).toFixed(3)}rad)`;
      }
      if (!sg) return;
      sg.clearRect(0, 0, bw, bh);
      sg.beginPath();
      for (const b of bubbles) {
        b.y -= b.v * steps;
        if (b.y < -0.02) b.y = 1.02;
        const x = 9 + b.x * W * 0.05 + Math.sin(t / 500 + b.r) * 4;
        const y = b.y * H * 0.9;
        sg.moveTo(x + b.r, y);
        sg.arc(x, y, b.r, 0, TAU);
      }
      sg.fill();
    },
  };
}
