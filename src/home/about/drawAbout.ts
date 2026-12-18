/**
 * Paints one frame of About's build-up for progress p (see aboutModel.ts for the timeline), ported from v44's
 * `drawAbout` after justus-john.com's KI section, in Aero glass:
 *  1 a glass prompt box types the question; an autocomplete ghost appears ("Tab accept") and is taken
 *  2 the question splits into token chips with ids ("Cirilo" splits in two, outlined green)
 *  3 the chips drop into an embedding grid, which sends out one column of numbers per token
 *  4 self-attention: arcs link the columns, a bead running along each
 *  5 feed-forward: a small network lights up, layer 01/12 … 12/12
 *  6 autoregressive: for each answer a bead runs out, three candidates show with odds, the card writes itself in
 * The canvas context must already carry the DPR transform (sizeCanvas does that).
 */
import { aboutCards, aboutQuestion, aboutTokens } from '../../content/about';
import { clamp, ease, lerp, seg } from '../../engine/math';
import { ACCEPTED_AT, cardWindow, GHOST_AT, typedChars } from './aboutModel';

type G = CanvasRenderingContext2D;

const INK = '#0b3f6b';
const SKY = '#1a8fe0';
const BLUE = '#2f9de8';
const GREEN = '#3cbf79';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
const TAU = Math.PI * 2;

/** The embedding's cell colours: Aero blues and greens instead of the reference's earth tones. */
const PAL = ['#8fd2fb', '#5cbcf2', '#9fe3b4', '#76d494', '#b5dcf5', '#3d97dc', '#a8d8f5', '#7cc6e2', '#a6e5bf', '#4fb3a8'];
const cellColour = (i: number, j: number) => PAL[((i * 7 + j * 13 + i * j * 3) >>> 0) % PAL.length];

/** Which columns attend to which. */
const PAIRS: readonly [number, number][] = [[0, 4], [1, 7], [2, 6], [3, 5], [2, 8], [4, 6], [5, 7], [0, 7], [1, 3]];
const ARC_COLOURS = [BLUE, GREEN, '#8bbcdc'];

/** A white glass panel with a gloss cap, a pale blue rim and a soft shadow. */
function glassBox(g: G, x: number, y: number, w: number, h: number, r: number, a: number) {
  if (a <= 0.002) return;
  g.save();
  g.globalAlpha = a;
  g.shadowColor = 'rgba(30,90,150,.16)';
  g.shadowBlur = 26;
  g.shadowOffsetY = 10;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = 'rgba(255,255,255,.92)';
  g.fill();
  g.shadowColor = 'transparent';
  const cap = g.createLinearGradient(0, y, 0, y + h * 0.5);
  cap.addColorStop(0, 'rgba(255,255,255,.9)');
  cap.addColorStop(1, 'rgba(225,244,255,0)');
  g.beginPath();
  g.roundRect(x + 2, y + 2, w - 4, h * 0.45, [r - 2, r - 2, 6, 6]);
  g.fillStyle = cap;
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = 'rgba(140,205,250,.75)';
  g.beginPath();
  g.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, r);
  g.stroke();
  g.restore();
}

/** A token chip centred on (x, y), with an optional small line (its id) under it. */
function chip(g: G, x: number, y: number, text: string, sub: string | null, a: number, hot: boolean, sc: number) {
  if (a <= 0.002) return;
  g.save();
  g.globalAlpha = a;
  g.font = `500 ${15 * sc}px ${MONO}`;
  const w = g.measureText(text).width + 20 * sc;
  const h = 30 * sc;
  g.beginPath();
  g.roundRect(x - w / 2, y - h / 2, w, h, 7 * sc);
  g.fillStyle = '#fff';
  g.fill();
  g.lineWidth = hot ? 1.6 : 1;
  g.strokeStyle = hot ? GREEN : 'rgba(130,190,235,.8)';
  g.stroke();
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, x, y + 1);
  if (sub !== null) {
    g.font = `400 ${11 * sc}px ${MONO}`;
    g.fillStyle = 'rgba(40,90,140,.6)';
    g.fillText(sub, x, y + h / 2 + 13 * sc);
  }
  g.restore();
}

/** A small spaced-out caption under a step. */
function caption(g: G, text: string, x: number, y: number, a: number) {
  if (a <= 0.01) return;
  g.save();
  g.globalAlpha = a * 0.75;
  g.font = `500 12px ${MONO}`;
  g.fillStyle = '#2a5f8f';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  // letterSpacing is newer than the rest of the canvas API: where it is missing the caption is just tighter
  (g as G & { letterSpacing?: string }).letterSpacing = '2px';
  g.fillText(text, x, y);
  g.restore();
}

/** −1 when `text` fits in `maxW` in the current font; otherwise the last space at which its first part still fits. */
function breakAt(g: G, text: string, maxW: number): number {
  if (g.measureText(text).width <= maxW) return -1;
  let at = text.lastIndexOf(' ');
  while (at > 0 && g.measureText(text.slice(0, at)).width > maxW) at = text.lastIndexOf(' ', at - 1);
  return at > 0 ? at : -1;
}

const dot = (g: G, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
};

export function drawAbout(g: G, W: number, H: number, p: number, caretOn: boolean): void {
  g.clearRect(0, 0, W, H);
  if (W <= 0 || H <= 0) return;
  const sc = clamp(Math.min(W / 1280, H / 800), 0.62, 1.25);
  const narrow = W < 820;
  const gx = narrow ? W * 0.5 : W * 0.4; // the diagram's centre line
  const N = aboutTokens.length;

  // ---- 1. the prompt box types the question
  const bw = Math.min(W * 0.86, 720 * sc);
  const bh = 112 * sc;
  const bx = W / 2 - bw / 2;
  // narrow: the eyebrow sits under the top bar, so the box starts below it
  const by = narrow ? Math.max(H * 0.13, 118) : H * 0.13;
  glassBox(g, bx, by, bw, bh, 16 * sc, 1);
  const textA = 1 - 0.8 * seg(p, 0.14, 0.18);
  const ty = by + 46 * sc;
  g.save();
  g.font = `700 ${20 * sc}px ${MONO}`;
  g.fillStyle = SKY;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillText('›', bx + 28 * sc, ty);
  g.restore();
  const tx0 = bx + 56 * sc;
  const typeFont = `500 ${Math.min(22 * sc, (bw - 84 * sc) / 21)}px ${MONO}`;
  g.font = typeFont;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  const typed = aboutQuestion.typed.slice(0, typedChars(p));
  const w1 = g.measureText(typed).width;
  const accepted = p > ACCEPTED_AT;
  g.save();
  g.globalAlpha = textA;
  g.fillStyle = INK;
  g.fillText(typed, tx0, ty);
  const ghostA = seg(p, GHOST_AT, GHOST_AT + 0.01);
  if (ghostA > 0) {
    g.globalAlpha = textA * (accepted ? 1 : 0.45 * ghostA);
    g.fillStyle = SKY;
    g.fillText(aboutQuestion.ghost, tx0 + w1, ty);
  }
  if (!accepted && caretOn) {
    g.globalAlpha = 1;
    g.fillStyle = SKY;
    g.fillRect(tx0 + w1 + 2, ty - 12 * sc, 9 * sc, 24 * sc);
  }
  const hintA = seg(p, 0.085, 0.095) * (1 - seg(p, 0.105, 0.115));
  if (hintA > 0) {
    g.globalAlpha = hintA;
    g.font = `500 ${12 * sc}px ${MONO}`;
    g.beginPath();
    g.roundRect(tx0 - 4, ty + 26 * sc, 38 * sc, 22 * sc, 5);
    g.fillStyle = 'rgba(210,236,255,.9)';
    g.fill();
    g.strokeStyle = 'rgba(120,190,240,.8)';
    g.stroke();
    g.fillStyle = '#2a5f8f';
    g.fillText('Tab', tx0 + 4 * sc, ty + 37 * sc);
    g.fillStyle = 'rgba(40,90,140,.7)';
    g.fillText('accept', tx0 + 44 * sc, ty + 37 * sc);
  }
  g.restore();

  // ---- 2. tokens lift out of the typed line into a row of chips
  g.font = `500 ${15 * sc}px ${MONO}`;
  const chipW = aboutTokens.map((t) => g.measureText(t.text).width + 20 * sc);
  const chipGap = 10 * sc;
  const rowW = chipW.reduce((a, b) => a + b, 0) + chipGap * (N - 1);
  const chipScale = Math.min(1, (W * 0.94) / rowW); // a phone squeezes the row to fit
  const chipY = by + bh + 70 * sc;
  let run = W / 2 - (rowW * chipScale) / 2;
  const chipX = chipW.map((w) => {
    const x = run + (w * chipScale) / 2;
    run += (w + chipGap) * chipScale;
    return x;
  });
  // where each word sits in the typed line, so the chips can lift out of the text
  g.font = typeFont;
  const full = aboutQuestion.typed + aboutQuestion.ghost;
  let from = 0;
  const srcX = aboutTokens.map(({ text }) => {
    const i = full.indexOf(text, from);
    from = i + text.length;
    return tx0 + g.measureText(full.slice(0, i)).width + g.measureText(text).width / 2;
  });
  const gridX = gx;
  const gridY = H * 0.5;
  const gs = 150 * sc;
  const colY = H * 0.8;
  const colGap = Math.min(66 * sc, (W * (narrow ? 0.9 : 0.6)) / N);
  const colX = aboutTokens.map((_, i) => gx + (i - (N - 1) / 2) * colGap);
  caption(g, 'tokens', W / 2, chipY - 40 * sc, seg(p, 0.13, 0.15) * (1 - seg(p, 0.25, 0.28)));
  aboutTokens.forEach(({ text, id }, i) => {
    const appear = ease(seg(p, 0.13 + i * 0.008, 0.16 + i * 0.008));
    const into = ease(seg(p, 0.25 + i * 0.006, 0.29 + i * 0.006));
    if (appear <= 0 || into >= 1) return;
    let x = lerp(srcX[i], chipX[i], appear);
    let y = lerp(ty, chipY, appear);
    let a = appear;
    let s = chipScale;
    if (into > 0) {
      x = lerp(chipX[i], gridX, into);
      y = lerp(chipY, gridY, into);
      s = chipScale * (1 - into * 0.8);
      a = 1 - into;
    }
    chip(g, x, y, text, into > 0 ? null : String(id), a, i === 2 || i === 3, sc * s);
  });

  // ---- 3. the embedding grid, then one column of numbers per token
  const gridA = seg(p, 0.24, 0.27) * (1 - seg(p, 0.37, 0.4));
  if (gridA > 0) {
    glassBox(g, gridX - gs / 2, gridY - gs / 2, gs, gs, 12 * sc, gridA);
    g.save();
    g.globalAlpha = gridA;
    const n = 11;
    const d = (gs - 24 * sc) / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        g.fillStyle = cellColour(i, j);
        g.beginPath();
        g.roundRect(gridX - gs / 2 + 12 * sc + i * d + 1.5, gridY - gs / 2 + 12 * sc + j * d + 1.5, d - 3, d - 3, 2);
        g.fill();
      }
    g.restore();
    caption(g, 'embedding', gridX, gridY + gs / 2 + 26 * sc, gridA);
  }
  const q = 9 * sc;
  aboutTokens.forEach((_, i) => {
    const out = ease(seg(p, 0.28 + i * 0.005, 0.32 + i * 0.005));
    if (out <= 0) return;
    const x = lerp(gridX, colX[i], out);
    const y = lerp(gridY, colY, out);
    g.save();
    g.globalAlpha = out;
    for (let j = 0; j < 6; j++) {
      g.fillStyle = cellColour(i + 3, j);
      g.beginPath();
      g.roundRect(x - q / 2, y - 3 * (q + 4) + j * (q + 4), q, q, 2);
      g.fill();
    }
    g.restore();
  });
  if (p > 0.33) {
    g.save();
    g.globalAlpha = seg(p, 0.33, 0.36) * 0.35;
    g.strokeStyle = '#5aa9e0';
    g.beginPath();
    g.moveTo(colX[0] - 20, colY);
    g.lineTo(colX[N - 1] + 20, colY);
    g.stroke();
    g.restore();
  }

  // ---- 4. self-attention: arcs between the columns, a bead at each tip
  const arcOut = 1 - seg(p, 0.52, 0.55);
  const top = colY - 3 * (13 * sc) - 6;
  caption(g, 'self-attention', gx, colY + 52 * sc, seg(p, 0.38, 0.4) * arcOut);
  if (arcOut > 0)
    PAIRS.forEach(([a, b], j) => {
      const k = ease(seg(p, 0.39 + j * 0.009, 0.43 + j * 0.009));
      if (k <= 0) return;
      const x1 = colX[a];
      const x2 = colX[b];
      const h = Math.abs(x2 - x1) * 0.42 + 20;
      const steps = 28;
      const n = Math.max(1, Math.round(steps * k));
      g.save();
      g.globalAlpha = arcOut * 0.85;
      g.strokeStyle = ARC_COLOURS[j % 3];
      g.lineWidth = 1.4;
      g.beginPath();
      let hx = x1;
      let hy = top;
      for (let s = 0; s <= n; s++) {
        const u = s / steps;
        hx = lerp(x1, x2, u);
        hy = top - Math.sin(u * Math.PI) * h;
        if (s) g.lineTo(hx, hy);
        else g.moveTo(hx, hy);
      }
      g.stroke();
      g.fillStyle = g.strokeStyle;
      dot(g, hx, hy, 3.2);
      g.restore();
    });

  // ---- 5. feed-forward: a pulse sweeps the network once per layer
  const nA = seg(p, 0.54, 0.57) * (1 - seg(p, 0.68, 0.71));
  const nw = Math.min(330 * sc, W * 0.8);
  const nh = 170 * sc;
  const nx = gx - nw / 2;
  const ny = H * 0.38;
  if (nA > 0) {
    glassBox(g, nx, ny, nw, nh, 14 * sc, nA);
    const lay = [4, 6, 5];
    const lx = [nx + nw * 0.16, nx + nw * 0.5, nx + nw * 0.84];
    const node = (l: number, i: number): [number, number] => [lx[l], ny + nh * 0.18 + nh * 0.64 * (i / (lay[l] - 1))];
    const lp = seg(p, 0.57, 0.67) * 12;
    const layerN = Math.min(12, Math.floor(lp) + 1);
    const wave = lp >= 12 ? 0 : lp % 1;
    g.save();
    g.globalAlpha = nA;
    for (let l = 0; l < 2; l++)
      for (let i = 0; i < lay[l]; i++)
        for (let j = 0; j < lay[l + 1]; j++) {
          const [x1, y1] = node(l, i);
          const [x2, y2] = node(l + 1, j);
          const hot = Math.max(0, 1 - Math.abs(wave - (l + 0.5) / 2) * 4);
          g.strokeStyle = hot > 0.05 ? `rgba(47,157,232,${0.15 + hot * 0.6})` : 'rgba(120,170,210,.18)';
          g.lineWidth = hot > 0.05 ? 1.2 : 0.8;
          g.beginPath();
          g.moveTo(x1, y1);
          g.lineTo(x2, y2);
          g.stroke();
        }
    for (let l = 0; l < 3; l++)
      for (let i = 0; i < lay[l]; i++) {
        const [x1, y1] = node(l, i);
        const lit = Math.max(0, 1 - Math.abs(wave - l / 2) * 3);
        g.fillStyle = l === 0 ? INK : lit > 0.1 ? GREEN : l === 1 ? '#5cbcf2' : '#9fdcff';
        dot(g, x1, y1, (4 + lit * 2.5) * sc);
      }
    g.restore();
    chip(g, nx + nw - 54 * sc, ny - 2, `layer ${String(layerN).padStart(2, '0')}/12`, null, nA, false, sc * 0.8);
    caption(g, 'feed-forward', gx, ny + nh + 26 * sc, nA);
    // the columns' numbers rise into the network
    const rise = seg(p, 0.54, 0.59);
    if (rise > 0 && rise < 1)
      colX.forEach((x, i) => {
        const u = ease(clamp(rise * 1.3 - i * 0.04, 0, 1));
        g.save();
        g.globalAlpha = (1 - u) * 0.9;
        g.fillStyle = BLUE;
        dot(g, lerp(x, lx[0], u), lerp(top, ny + nh / 2, u), 3);
        g.restore();
      });
  }

  // ---- 6. autoregressive: the answers, one card at a time
  const cardW = narrow ? Math.min(W * 0.86, 360) : Math.min(330 * sc, W * 0.25);
  const cardH = 78 * sc;
  const cardX = narrow ? W / 2 - cardW / 2 : W * 0.64;
  const cardY0 = narrow ? H * 0.34 : H * 0.31;
  const cardGap = 12 * sc;
  // under the last column, where the answers leave from; centred on a phone, where that would run off the edge
  caption(g, 'autoregressive', narrow ? gx : colX[N - 1], colY + 52 * sc, seg(p, 0.69, 0.72));
  aboutCards.forEach(({ title, desc, candidates }, k) => {
    const [a0, a1] = cardWindow(k);
    const u = seg(p, a0, a1);
    if (u <= 0) return;
    const y = cardY0 + k * (cardH + cardGap);
    const sx = colX[N - 1];
    const sy = top;
    const ex = cardX - 4;
    const ey = y + cardH / 2;
    // the path out to the card: a dotted curve with a bead running along it
    const pathA = seg(u, 0, 0.15) * (1 - seg(u, 0.85, 1));
    if (pathA > 0) {
      const c1x = sx + 60 * sc, c1y = sy + 30 * sc, c2x = ex - 80 * sc, c2y = ey + 60 * sc;
      g.save();
      g.globalAlpha = pathA * 0.7;
      g.setLineDash([2, 5]);
      g.strokeStyle = BLUE;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(sx, sy);
      g.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
      g.stroke();
      g.setLineDash([]);
      const v = ease(seg(u, 0.05, 0.4));
      const b = 1 - v;
      g.fillStyle = GREEN;
      dot(g, b * b * b * sx + 3 * b * b * v * c1x + 3 * b * v * v * c2x + v * v * v * ex, b * b * b * sy + 3 * b * b * v * c1y + 3 * b * v * v * c2y + v * v * v * ey, 4);
      g.restore();
    }
    // three candidates with their odds; the winner is outlined green
    const candA = seg(u, 0.3, 0.42) * (1 - seg(u, 0.8, 0.95));
    if (candA > 0 && !narrow)
      candidates.forEach(({ text, pct }, ci) =>
        chip(g, cardX - 70 * sc, y + 14 * sc + ci * 28 * sc, `${text}  ${pct}%`, null, candA * (ci ? 0.55 : 1), ci === 0, sc * 0.72),
      );
    // the card writes itself in
    const cardA = seg(u, 0.36, 0.5);
    glassBox(g, cardX, y, cardW, cardH, 12 * sc, cardA);
    if (cardA > 0) {
      g.save();
      g.globalAlpha = cardA;
      g.textBaseline = 'alphabetic';
      g.textAlign = 'left';
      const nt = Math.round(seg(u, 0.45, 0.7) * title.length);
      const nd = Math.round(seg(u, 0.62, 1) * desc.length);
      g.font = `700 ${17 * sc}px Nunito, sans-serif`;
      g.fillStyle = nt < title.length ? 'rgba(11,63,107,.55)' : INK;
      // the winning candidate's prefix shows first, then the rest of the title writes in
      g.fillText(title.slice(0, Math.max(nt, Math.min(title.length, candidates[0].text.length))), cardX + 18 * sc, y + 30 * sc);
      g.font = `400 ${13 * sc}px ${MONO}`;
      g.fillStyle = 'rgba(40,90,140,.8)';
      // a line too long for the card wraps at a space onto a second row (broken once, on the whole line, so typing doesn't reflow)
      const maxW = cardW - 30 * sc;
      const brk = breakAt(g, desc, maxW);
      const typedDesc = desc.slice(0, nd);
      if (brk < 0) g.fillText(typedDesc, cardX + 18 * sc, y + 54 * sc, maxW);
      else {
        g.fillText(typedDesc.slice(0, brk), cardX + 18 * sc, y + 49 * sc, maxW);
        if (nd > brk + 1) g.fillText(typedDesc.slice(brk + 1), cardX + 18 * sc, y + 65 * sc, maxW);
      }
      g.restore();
    }
  });
}
