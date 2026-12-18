/**
 * Pop a bubbly element (v44 popBubbleEl): it swells and fades (the `.popping` class), a pop plays, and unless calm a
 * mist ring spreads from it and 22 droplets fly off its rim and fall. The droplets are small fixed divs moved by the
 * shared frame loop and removed when they fade.
 */
import { isCalm } from '../engine/calm';
import { addFrameTask } from '../engine/loop';
import { popSfx } from '../engine/sfx';

const DROPS = 22;
const MIST_MS = 380;

type Drop = { el: HTMLDivElement; x: number; y: number; vx: number; vy: number; life: number; max: number };

export function popBubble(el: HTMLElement, rand: () => number = Math.random): void {
  el.classList.add('popping');
  popSfx(rand);
  if (isCalm()) return;
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;

  const mist = document.createElement('div');
  mist.className = 'fmist';
  Object.assign(mist.style, { left: `${cx}px`, top: `${cy}px`, width: `${r.width}px`, height: `${r.height}px` });
  document.body.appendChild(mist);
  setTimeout(() => mist.remove(), MIST_MS);

  const drops: Drop[] = [];
  for (let i = 0; i < DROPS; i++) {
    const a = rand() * Math.PI * 2;
    const sp = 1.5 + rand() * 3;
    const d = document.createElement('div');
    d.className = 'fdrop';
    const size = 2 + rand() * 3;
    d.style.width = d.style.height = `${size}px`;
    document.body.appendChild(d);
    drops.push({ el: d, x: cx + (Math.cos(a) * r.width) / 2, y: cy + (Math.sin(a) * r.height) / 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.8, life: 0, max: 24 + rand() * 16 });
  }
  const stop = addFrameTask({
    write: (_t, dt) => {
      const steps = Math.max(1, Math.round(dt / (1000 / 60)));
      for (let k = drops.length - 1; k >= 0; k--) {
        const d = drops[k];
        for (let n = 0; n < steps; n++) {
          d.life++;
          d.vy += 0.16;
          d.vx *= 0.98;
          d.x += d.vx;
          d.y += d.vy;
        }
        if (d.life >= d.max) {
          d.el.remove();
          drops.splice(k, 1);
          continue;
        }
        d.el.style.transform = `translate(${d.x}px, ${d.y}px)`;
        d.el.style.opacity = String(1 - d.life / d.max);
      }
      if (!drops.length) stop();
    },
  });
}
