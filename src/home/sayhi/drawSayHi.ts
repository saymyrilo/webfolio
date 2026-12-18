/**
 * Say hi's frame (v44 drawTalk / drawFish): the bubbles that gather into the words (each springing out of the way of the
 * cursor and the fish), the fish's fading trail, the fish itself and the wake of tiny bubbles behind it.
 */
import { sprite } from '../../engine/canvas';
import { homeAt, partOffset, pointAt, springStep, type Fish, type Obstacle, type Pt } from './sayHiModel';

type G = CanvasRenderingContext2D;

const glossy = (key: string, mid: string, edge: string) =>
  sprite(key, 64, (g, S) => {
    const r = S / 2;
    const gr = g.createRadialGradient(r - r * 0.35, r - r * 0.4, 0, r, r, r);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.45, mid);
    gr.addColorStop(1, edge);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(r, r, r, 0, Math.PI * 2);
    g.fill();
  });
const skyBubble = () => glossy('sayhi-sky', 'rgba(210,240,255,.9)', 'rgba(40,150,230,.8)');
const limeBubble = () => glossy('sayhi-lime', 'rgba(226,255,196,.95)', 'rgba(90,190,40,.85)');

const G2: [number, number] = [0, 0];
const PO: [number, number] = [0, 0];

/**
 * The bubbles, `pr` of the way through gathering. A formed bubble near an obstacle springs toward its push (`steps`
 * 60 fps steps); in calm it goes straight there, with no bounce.
 */
export function drawLetters(g: G, pts: Pt[], pr: number, t: number, calm: boolean, obstacles: readonly Obstacle[], steps: number): void {
  const sky = skyBubble();
  const lime = limeBubble();
  for (const p of pts) {
    const i = calm ? 1 : homeAt(pr, p.delay);
    pointAt(p, i, t, calm, G2);
    if (obstacles.length && i > 0.95) partOffset(G2[0], G2[1], obstacles, PO);
    else PO[0] = PO[1] = 0;
    if (calm) {
      p.ox = PO[0];
      p.oy = PO[1];
      p.vx = p.vy = 0;
    } else for (let n = 0; n < steps; n++) springStep(p, PO[0], PO[1]);
    const r = p.r * (0.45 + 0.55 * i);
    g.globalAlpha = 0.16 + 0.84 * i;
    g.drawImage(p.lime ? lime : sky, G2[0] + p.ox - r, G2[1] + p.oy - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
}

export type TrailPoint = { x: number; y: number; t: number };
export const TRAIL_MS = 1400;

/** The fish's fading white trail (points older than 1.4 s are dropped; a jump of > 60 px is a gap). */
export function drawTrail(g: G, trail: TrailPoint[], t: number): void {
  while (trail.length && t - trail[0].t > TRAIL_MS) trail.shift();
  if (trail.length < 2) return;
  g.lineWidth = 2;
  g.lineCap = 'round';
  for (let k = 1; k < trail.length; k++) {
    const a = trail[k - 1];
    const b = trail[k];
    if (Math.hypot(b.x - a.x, b.y - a.y) > 60) continue;
    g.strokeStyle = `rgba(255,255,255,${(1 - (t - b.t) / TRAIL_MS) * 0.6})`;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
}

/** A glossy little Aero fish, `fs` times its full size; its tail beats with its phase, and it narrows as it turns round. */
export function drawFish(g: G, f: Fish, fs: number): void {
  const wag = Math.sin(f.ph) * 0.45;
  const face = Math.abs(f.face) < 0.08 ? 0.08 * Math.sign(f.face || 1) : f.face;
  g.save();
  g.translate(f.x, f.y);
  g.scale(face * fs, fs);
  // the tail
  g.save();
  g.translate(-34, 0);
  g.rotate(wag);
  const tg = g.createLinearGradient(-30, -20, 0, 20);
  tg.addColorStop(0, 'rgba(215,255,150,.95)');
  tg.addColorStop(1, 'rgba(70,180,40,.8)');
  g.fillStyle = tg;
  g.beginPath();
  g.moveTo(4, 0);
  g.quadraticCurveTo(-22, -26, -34, -24);
  g.quadraticCurveTo(-24, 0, -34, 24);
  g.quadraticCurveTo(-22, 26, 4, 0);
  g.fill();
  g.restore();
  // the body
  const bg = g.createLinearGradient(0, -24, 0, 24);
  bg.addColorStop(0, '#d8fbff');
  bg.addColorStop(0.45, '#2aa6f0');
  bg.addColorStop(1, '#0b5fb0');
  g.fillStyle = bg;
  g.beginPath();
  g.ellipse(4, 0, 42, 22, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,.9)';
  g.lineWidth = 1.5;
  g.stroke();
  // the fin, the gloss and the eye
  g.fillStyle = 'rgba(215,255,150,.85)';
  g.beginPath();
  g.moveTo(-6, -18);
  g.quadraticCurveTo(8, -38, 22, -18);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,.75)';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-18, -9);
  g.quadraticCurveTo(6, -18, 30, -8);
  g.stroke();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(28, -4, 5.5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#06325c';
  g.beginPath();
  g.arc(29.5, -4, 2.8, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

export type WakeBubble = { x: number; y: number; r: number; life: number };

/** The wake: tiny bubbles that drift up and back and fade, `steps` 60 fps steps at a time. */
export function drawWake(g: G, wake: WakeBubble[], steps: number): void {
  const sky = skyBubble();
  for (let k = wake.length - 1; k >= 0; k--) {
    const b = wake[k];
    b.y -= 0.6 * steps;
    b.x -= 0.4 * steps;
    b.life -= 0.02 * steps;
    if (b.life <= 0) {
      wake.splice(k, 1);
      continue;
    }
    g.globalAlpha = b.life;
    g.drawImage(sky, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
  }
  g.globalAlpha = 1;
}
