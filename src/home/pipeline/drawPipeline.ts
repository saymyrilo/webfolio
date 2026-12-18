/**
 * One frame of the pipeline picture (v44 drawPipe). The picture is four screens wide, one per stage; the canvas is one
 * screen, and the camera's x (0..3·W) says which part of the strip it shows. Glass panes mark each stage (a wide tank,
 * a narrow sorter, three table shelves, a dashboard), white tubes join them, and the bubbles hop from stage to stage
 * with the camera.
 */
import { sprite } from '../../engine/canvas';
import { clamp } from '../../engine/math';
import { LAST_STAGE, dropAt, pictureScale, type Drop } from './pipelineModel';

type G = CanvasRenderingContext2D;

/** A glossy bubble in one lane colour ("r,g,b"), painted once. */
const bubble = (col: string) =>
  sprite(`pipe-bub-${col}`, 64, (g, S) => {
    const r = S / 2;
    const gr = g.createRadialGradient(r - r * 0.35, r - r * 0.4, 0, r, r, r);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.42, `rgba(${col},.9)`);
    gr.addColorStop(1, `rgba(${col},.6)`);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(r, r, r - 1, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.85)';
    g.lineWidth = 2;
    g.stroke();
  });

function pane(g: G, x: number, y: number, w: number, h: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, 20);
  const lg = g.createLinearGradient(0, y, 0, y + h);
  lg.addColorStop(0, 'rgba(255,255,255,.55)');
  lg.addColorStop(0.5, 'rgba(255,255,255,.16)');
  lg.addColorStop(1, 'rgba(255,255,255,.35)');
  g.fillStyle = lg;
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,.9)';
  g.lineWidth = 1.5;
  g.stroke();
}

/** Paint the strip as seen from camera x `camX` on a `W × H` canvas (CSS px). */
export function drawPipeline(g: G, W: number, H: number, camX: number, drops: readonly Drop[]): void {
  const dpr = g.canvas.width / W || 1;
  const sc = pictureScale(W);
  g.setTransform(dpr, 0, 0, dpr, -camX * dpr, 0);
  g.clearRect(camX, 0, W, H);

  const top = H * 0.1;
  const h = H * 0.7;
  pane(g, W * 0.5 - W * 0.32, top, W * 0.64, h);
  pane(g, W * 1.5 - 130 * sc, top, 260 * sc, h);
  for (let l = 0; l < 3; l++) pane(g, W * 2.5 - 200 * sc, top + 22 + l * (h / 3), 400 * sc, h / 3 - 14);
  pane(g, W * 3.5 - 190 * sc, top, 380 * sc, h);

  g.strokeStyle = 'rgba(255,255,255,.45)';
  g.lineWidth = 16 * sc;
  g.lineCap = 'round';
  for (let i = 0; i < LAST_STAGE; i++) {
    g.beginPath();
    g.moveTo(i * W + W * 0.84, H * 0.45);
    g.bezierCurveTo((i + 1) * W, H * 0.2, (i + 1) * W, H * 0.7, (i + 1) * W + W * 0.16, H * 0.45);
    g.stroke();
  }

  const T = clamp(camX / W, 0, LAST_STAGE);
  for (const d of drops) {
    const { x, y } = dropAt(d, T, sc);
    if (x < camX - 20 || x > camX + W + 20) continue;
    g.drawImage(bubble(d.col), x - d.r, y - d.r, d.r * 2, d.r * 2);
  }
}
