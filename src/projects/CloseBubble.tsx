/**
 * A project's close bubble, under the menu button. It splits off the button like one soap bubble from another (two blobs
 * under an SVG goo filter, `bud.ts`), merges back in while the menu is open, and pops when it is used, by click or Escape.
 * Calm: no split, it is simply there.
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { isCalm } from '../engine/calm';
import { addFrameTask } from '../engine/loop';
import { clamp } from '../engine/math';
import { popBubble } from '../shell/popBubble';
import { getShell, useShell } from '../shell/shellState';
import { BUD_MS, BUD_X, budAt } from './bud';

const POP_MS = 120; // the bubble pops this long before the view closes

// Web Animations rather than classes: they restart by themselves, without forcing a layout (jsdom has none).
const wobble = (el: Element | null, frames: [number, string][], duration: number) =>
  el?.animate?.(
    frames.map(([offset, transform]) => ({ offset, transform })),
    { duration, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' },
  );
/** The menu button's little give as the bubble tears free or joins back. */
const jolt = () =>
  wobble(document.getElementById('menuBtn'), [[0, 'none'], [0.25, 'scale(1.08, 0.92)'], [0.55, 'scale(0.96, 1.05)'], [0.8, 'scale(1.02, 0.98)'], [1, 'none']], 500);
const settle = (el: Element) => wobble(el, [[0, 'scale(0.9, 1.12)'], [0.35, 'scale(1.08, 0.93)'], [0.65, 'scale(0.97, 1.03)'], [1, 'none']], 550);

export default function CloseBubble({ onClose }: { onClose: () => void }) {
  const { menuOpen } = useShell();
  const btnRef = useRef<HTMLButtonElement>(null);
  const gooRef = useRef<SVGSVGElement>(null);
  const aRef = useRef<SVGCircleElement>(null);
  const bRef = useRef<SVGCircleElement>(null);
  const xRef = useRef<SVGGElement>(null);
  const pos = useRef(0); // 0 inside the menu button, 1 out on its own
  const stop = useRef<(() => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** Nothing is moving: show the real bubble if it is out, hide it (also from the keyboard) while it is inside. */
  const rest = () => {
    stop.current?.();
    stop.current = null;
    if (gooRef.current) gooRef.current.style.display = 'none';
    const btn = btnRef.current;
    if (!btn) return;
    btn.style.opacity = '';
    btn.style.visibility = pos.current ? '' : 'hidden';
  };

  // out while the menu is closed, back inside while it is open; a change of mind turns round where it is
  useLayoutEffect(() => {
    const btn = btnRef.current, goo = gooRef.current, a = aRef.current, b = bRef.current, x = xRef.current;
    if (!btn || !goo || !a || !b || !x || btn.classList.contains('popping')) return;
    const to = menuOpen ? 0 : 1;
    if (isCalm()) pos.current = to;
    if (pos.current === to) return rest();

    let apart = budAt(pos.current).apart;
    const draw = () => {
      const s = budAt(pos.current);
      b.setAttribute('cy', s.y.toFixed(1));
      b.setAttribute('r', s.r.toFixed(1));
      a.setAttribute('r', s.from.toFixed(1));
      x.setAttribute('transform', `translate(${BUD_X} ${s.y.toFixed(1)})`);
      x.setAttribute('opacity', s.x.toFixed(2));
      if (s.apart !== apart) {
        apart = s.apart;
        jolt();
      }
    };
    draw();
    goo.style.display = 'block';
    btn.style.visibility = '';
    btn.style.opacity = '0'; // the drawing stands in for it
    const off = addFrameTask({
      write: (_t, dt) => {
        const calm = isCalm();
        pos.current = calm ? to : clamp(pos.current + ((to ? 1 : -1) * dt) / BUD_MS, 0, 1);
        if (pos.current !== to) return draw();
        rest();
        if (calm) return;
        if (to) settle(btn);
        else jolt();
      },
    });
    stop.current = off;
    return off;
  }, [menuOpen]);
  // gone: a new one starts inside again
  useLayoutEffect(
    () => () => {
      pos.current = 0;
    },
    [],
  );

  const close = () => {
    const btn = btnRef.current;
    if (!btn || getShell().menuOpen || btn.classList.contains('popping')) return;
    pos.current = 1; // popped while still splitting off: it is out at once
    rest();
    popBubble(btn);
    timer.current = setTimeout(onClose, isCalm() ? 0 : POP_MS);
  };
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = getShell();
      if (e.key === 'Escape' && !e.defaultPrevented && !s.menuOpen && !s.covered) latest.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      clearTimeout(timer.current);
    };
  }, []);

  return (
    <>
      <button ref={btnRef} type="button" className="pv-close" data-bubbly="" data-cursor="close" aria-label="Close project" onClick={close}>
        <i aria-hidden="true" />
        <i aria-hidden="true" />
      </button>
      <svg ref={gooRef} className="pv-goo" width="140" height="170" aria-hidden="true">
        <defs>
          {/* blur the blobs, then harden the edge, so near ones flow together; then a pale body, a white rim and a faint blue outline */}
          <filter id="pvGoo" filterUnits="userSpaceOnUse" x="40" y="0" width="90" height="150">
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b" />
            <feColorMatrix in="b" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 24 -11" result="g" />
            <feMorphology in="g" operator="erode" radius="1.1" result="in" />
            <feComposite in="g" in2="in" operator="out" result="rim" />
            <feMorphology in="g" operator="dilate" radius="1.2" result="out" />
            <feComposite in="out" in2="g" operator="out" result="edge" />
            <feColorMatrix in="edge" values="0 0 0 0 .43 0 0 0 0 .63 0 0 0 0 .8 0 0 0 .55 0" result="edgeC" />
            <feColorMatrix in="g" values="0 0 0 0 .91 0 0 0 0 .96 0 0 0 0 1 0 0 0 .64 0" result="body" />
            <feColorMatrix in="rim" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .95 0" result="rimW" />
            <feMerge>
              <feMergeNode in="edgeC" />
              <feMergeNode in="body" />
              <feMergeNode in="rimW" />
            </feMerge>
          </filter>
        </defs>
        <g filter="url(#pvGoo)" fill="#fff">
          <circle ref={aRef} cx={BUD_X} cy="39" r="23" />
          <circle ref={bRef} cx={BUD_X} cy="39" r="0" />
        </g>
        <g ref={xRef} opacity="0" strokeWidth="2" strokeLinecap="round">
          <line x1="-7" y1="-7" x2="7" y2="7" />
          <line x1="7" y1="-7" x2="-7" y2="7" />
        </g>
      </svg>
    </>
  );
}
