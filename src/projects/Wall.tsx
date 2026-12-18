/**
 * The Projects grid (mockup projects-grid-v2 + v44 wall motion): an aquarium filling the window, and in front of it 12
 * glossy tiles in 3 rows that wrap sideways forever. Scroll, drag or ←/→ move them; they drift toward the side the mouse
 * points to, shrink while moving fast, bob, and lean toward the mouse. Rest on a tile for 1 s and a spotlight gathers.
 *
 * One frame task moves everything (tiles are plain elements, refilled as they wrap). The visible tiles repeat, so they are
 * hidden from assistive tech; a visually hidden list holds one link per project, and focusing one brings its tile to the
 * middle with a ring round it. The wall stays mounted under an open project (`covered`), inert and asleep.
 */
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type MouseEvent, type Ref } from 'react';
import { Link, useHref } from 'react-router-dom';
import { projects, projectsHint, projectsTankVideo } from '../content/projects';
import { isCalm, useCalm } from '../engine/calm';
import { sizeCanvas } from '../engine/canvas';
import { layout } from '../engine/layout';
import { addFrameTask } from '../engine/loop';
import { clamp, lerp } from '../engine/math';
import { popBubble } from '../shell/popBubble';
import { getShell, pageHidden } from '../shell/shellState';
import { drawTank, makeTank, type Tank } from './tank';
import { fillTile, makeTile, type TileParts } from './tile';
import {
  ROWS,
  cellAt,
  centreOffset,
  glideStep,
  goalStep,
  homeOffset,
  leanGoal,
  projectAt,
  resizeOffset,
  shrinkStep,
  slotX,
  spotGoal,
  spotStep,
  steerStep,
  steerTarget,
  stepOffset,
  tileCentre,
  wallGeometry,
  type Spot,
  type WallGeo,
} from './wallModel';

const FRAME_MS = 1000 / 60;
const REST_MS = 1000; // resting this long on a tile gathers the spotlight
const LEAVE_MS = 250; // and leaving the tiles this long lets it go
const CLICK_PX = 6; // a press that moved less than this is a click, not a drag
const SLEEP_MS = 700; // keep moving while a project grows over the wall, then sleep
const POP_MS = 160;

export type WallHandle = {
  /** The on-screen tile showing project `idx` nearest the middle, if any. */
  tileFor: (idx: number) => HTMLElement | null;
  /** Put keyboard focus back on project `idx` (its hidden link), which also centres and rings its tile. */
  focus: (idx: number) => void;
};

type Slot = TileParts & { q: number; r: number; key: number; hx: number; hy: number; x: number; y: number };

type Props = {
  ref?: Ref<WallHandle>;
  /** A project view is open over the wall. */
  covered: boolean;
  /** A tile (or its hidden link) was activated. */
  onOpen: (idx: number, tile: HTMLElement | null, byKey: boolean) => void;
};

const plainClick = (e: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

export default function Wall({ ref, covered, onOpen }: Props) {
  const base = useHref('/projects');
  const calmNow = useCalm();
  const [hint, setHint] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const tilesRef = useRef<HTMLDivElement>(null);
  const tankRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const vigRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const coveredRef = useRef(covered);
  const openRef = useRef(onOpen);
  const api = useRef<{ tileFor: (idx: number) => HTMLElement | null; ring: (idx: number) => void } | null>(null);

  useLayoutEffect(() => {
    coveredRef.current = covered;
    openRef.current = onOpen;
  });
  useImperativeHandle(
    ref,
    () => ({
      tileFor: (idx) => api.current?.tileFor(idx) ?? null,
      focus: (idx) => listRef.current?.querySelectorAll('a')[idx]?.focus({ preventScroll: true }),
    }),
    [],
  );

  useEffect(() => {
    const root = rootRef.current;
    const holder = tilesRef.current;
    const cv = tankRef.current;
    const vig = vigRef.current;
    if (!root || !holder || !cv || !vig) return;

    let geo: WallGeo | null = null;
    let g: CanvasRenderingContext2D | null = null;
    let tank: Tank | null = null;
    let slots: Slot[] = [];
    const m = { ox: 0, wv: 0, goal: null as number | null };
    let sv = 0;
    let shrink = 1;
    let drag: { id: number; x: number } | null = null;
    let moved = 0;
    const mouse = { x: 0, y: 0, on: false }; // a real mouse over the wall (never a finger)
    let hot: Slot | null = null;
    let spotlit = false;
    let restTimer: ReturnType<typeof setTimeout> | undefined;
    let leaveTimer: ReturnType<typeof setTimeout> | undefined;
    let ringIdx = -1;
    let ringed: Slot | null = null;
    let spot: Spot | null = null;
    let spotCss = '';
    let stillSig = '';
    let coveredAt = -1;

    const visible = (s: Slot) => geo !== null && s.x > 0 && s.x < geo.W;
    const nearest = (idx: number): Slot | null => {
      let best: Slot | null = null;
      for (const s of slots) if (s.key === idx && visible(s) && geo && (!best || Math.abs(s.x - geo.W / 2) < Math.abs(best.x - geo.W / 2))) best = s;
      return best;
    };

    const build = () => {
      const W = root.clientWidth || window.innerWidth;
      const H = root.clientHeight || window.innerHeight;
      const was = geo;
      geo = wallGeometry(W, H);
      m.ox = was ? resizeOffset(m.ox, was, geo) : homeOffset(geo);
      m.goal = null;
      m.wv = 0;
      stillSig = '';
      spot = null;
      if (!was || was.cols !== geo.cols) {
        holder.replaceChildren();
        hot = ringed = null;
        slots = [];
        for (let r = 0; r < ROWS; r++)
          for (let q = 0; q < geo.cols; q++) {
            const t = makeTile('a');
            t.el.tabIndex = -1;
            t.el.dataset.cursor = 'click to open';
            holder.append(t.el);
            slots.push({ ...t, q, r, key: -1, hx: 0, hy: 0, x: 0, y: 0 });
          }
      }
      for (const s of slots) {
        s.el.style.width = `${geo.TW}px`;
        s.el.style.height = `${geo.TH}px`;
      }
      // no 2D canvas at all (very old browsers, jsdom): the tiles still work, over a plain blue
      g = cv.getContext('2d') ? sizeCanvas(cv, W, H) : null;
      tank = g ? makeTank(g, W, H, cv.width / W) : null;
      place(performance.now(), 1, isCalm());
    };

    /** Put every tile in its place, refilling the ones that wrapped round to another project. */
    const place = (now: number, steps: number, calm: boolean) => {
      if (!geo) return;
      const ease = 1 - 0.92 ** steps;
      for (const s of slots) {
        const idx = projectAt(cellAt(slotX(s.q, m.ox, geo), m.ox, geo.CW), s.r);
        if (s.key !== idx) {
          s.key = idx;
          fillTile(s, projects[idx]);
          s.el.setAttribute('href', `${base}/${projects[idx].slug}`);
        }
        const lean = s === hot && mouse.on && !calm && !drag ? leanGoal(mouse.x, mouse.y, s.x - s.hx, s.y - s.hy) : { gx: 0, gy: 0 };
        s.hx = calm ? 0 : lerp(s.hx, lean.gx, ease);
        s.hy = calm ? 0 : lerp(s.hy, lean.gy, ease);
        const c = tileCentre(s.q, s.r, m.ox, geo, now, shrink, calm, s.hx, s.hy);
        s.x = c.x;
        s.y = c.y;
        s.el.style.transform = `translate(${(c.x - geo.TW / 2).toFixed(2)}px, ${(c.y - geo.TH / 2).toFixed(2)}px) scale(${shrink.toFixed(4)})`;
      }
      const next = ringIdx >= 0 ? nearest(ringIdx) : null;
      if (next !== ringed) {
        ringed?.el.classList.remove('ring');
        next?.el.classList.add('ring');
        ringed = next;
      }
    };

    const light = (steps: number, calm: boolean) => {
      if (!geo) return;
      const on = ringed ?? (spotlit ? hot : null);
      const to = spotGoal(on ? { x: on.x, y: on.y, w: geo.TW * shrink, h: geo.TH * shrink } : null, geo.W, geo.H);
      if (!spot || calm) spot = { ...to };
      else for (let n = 0; n < steps; n++) spotStep(spot, to);
      const css = `radial-gradient(${spot.rx.toFixed(0)}px ${spot.ry.toFixed(0)}px at ${spot.x.toFixed(0)}px ${spot.y.toFixed(0)}px, rgba(255,255,255,0) 58%, rgba(255,255,255,${spot.a.toFixed(3)}) 100%)`;
      if (css !== spotCss) {
        spotCss = css;
        vig.style.background = css;
      }
    };

    build();
    const offResize = layout.onResize(build);

    const offFrame = addFrameTask({
      write: (t, dt) => {
        if (!geo || pageHidden()) return;
        if (!coveredRef.current) coveredAt = -1;
        else if (coveredAt < 0) coveredAt = t;
        if (coveredAt >= 0 && t - coveredAt > SLEEP_MS) return;
        const calm = isCalm();
        const steps = clamp(Math.round(dt / FRAME_MS), 1, 4);
        const steer = mouse.on && !calm && !drag && m.goal === null && ringIdx < 0 && coveredAt < 0 ? steerTarget(mouse.x, geo.W, hot !== null) : 0;
        for (let n = 0; n < steps; n++) {
          if (!drag) glideStep(m);
          goalStep(m);
          sv = calm ? 0 : steerStep(sv, steer);
          if (Math.abs(sv) > 0.01) m.ox += sv;
          shrink = calm ? 1 : shrinkStep(shrink, m.wv);
        }
        if (calm) {
          // nothing moves by itself in calm: only redraw when the wall was moved or a tile was picked out
          const sig = `${m.ox.toFixed(1)}|${ringIdx}|${spotlit && hot ? slots.indexOf(hot) : -1}`;
          if (sig === stillSig) return;
          stillSig = sig;
        } else stillSig = '';
        place(t, steps, calm);
        light(steps, calm);
        if (g && tank) drawTank(g, tank, calm ? 0 : t, m.ox, calm ? 0 : steps, projectsTankVideo !== null);
      },
    });

    // ---- scroll, drag, keys
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 16 : 1);
      m.goal = null;
      if (isCalm()) m.ox -= d; // straight there: no glide
      else m.wv -= d * 0.35;
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target instanceof Element && e.target.closest('.pj-hint'))) return;
      drag = { id: e.pointerId, x: e.clientX };
      moved = 0;
      m.wv = 0;
      m.goal = null;
      root.classList.add('dragging');
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.on = e.target instanceof Node && root.contains(e.target);
      }
      if (!drag || e.pointerId !== drag.id) return;
      const d = e.clientX - drag.x;
      drag.x = e.clientX;
      moved += Math.abs(d);
      m.ox += d;
      m.wv = isCalm() ? 0 : d;
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      root.classList.remove('dragging');
    };
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget) mouse.on = false; // the mouse left the window
    };
    const onKey = (e: KeyboardEvent) => {
      const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      const s = getShell();
      if (!dir || !geo || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || s.menuOpen || s.covered || coveredRef.current) return;
      e.preventDefault();
      m.wv = 0;
      mouse.on = false; // the mouse stops steering until it moves again
      const to = stepOffset(m.goal ?? m.ox, dir, geo);
      if (isCalm()) m.ox = to;
      else m.goal = to;
    };

    // ---- hover and click, on the holder: tiles come and go
    const slotOf = (target: EventTarget | null): Slot | null => {
      const el = target instanceof Element ? target.closest('.tile') : null;
      return el ? (slots.find((s) => s.el === el) ?? null) : null;
    };
    const onOver = (e: PointerEvent) => {
      const s = e.pointerType === 'touch' ? null : slotOf(e.target);
      if (s === hot) return;
      hot?.el.classList.remove('hot');
      hot = s;
      s?.el.classList.add('hot');
      clearTimeout(leaveTimer);
      if (s) {
        if (!spotlit) {
          clearTimeout(restTimer);
          restTimer = setTimeout(() => (spotlit = hot !== null), REST_MS);
        }
      } else
        leaveTimer = setTimeout(() => {
          clearTimeout(restTimer);
          spotlit = false;
        }, LEAVE_MS);
    };
    const onClick = (e: globalThis.MouseEvent) => {
      const s = slotOf(e.target);
      if (!s) return;
      if (moved >= CLICK_PX) e.preventDefault(); // the end of a drag
      else if (plainClick(e)) {
        e.preventDefault();
        openRef.current(s.key, s.el, false);
      }
    };

    api.current = {
      tileFor: (idx) => nearest(idx)?.el ?? null,
      ring: (idx) => {
        ringIdx = idx;
        if (idx < 0 || !geo) return;
        m.wv = 0;
        const to = centreOffset(idx, m.ox, geo);
        if (isCalm()) m.ox = to;
        else m.goal = to;
      },
    };

    root.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointerover', onOver);
    root.addEventListener('pointerleave', onOver);
    holder.addEventListener('click', onClick);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    document.addEventListener('pointerout', onOut);
    window.addEventListener('keydown', onKey);
    return () => {
      api.current = null;
      offFrame();
      offResize();
      clearTimeout(restTimer);
      clearTimeout(leaveTimer);
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointerover', onOver);
      root.removeEventListener('pointerleave', onOver);
      holder.removeEventListener('click', onClick);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.removeEventListener('pointerout', onOut);
      window.removeEventListener('keydown', onKey);
      holder.replaceChildren();
    };
  }, [base]);

  // a live feed still holds still in calm, and while a project covers it
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (calmNow || covered) v.pause();
    else v.play().catch(() => {});
  }, [calmNow, covered]);

  const ring = useCallback((idx: number) => api.current?.ring(idx), []);
  const onLink = (idx: number, e: MouseEvent) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    onOpen(idx, api.current?.tileFor(idx) ?? null, true);
  };

  return (
    <>
      <div className="pj-tank" aria-hidden="true">
        {projectsTankVideo && <video ref={videoRef} src={`${import.meta.env.BASE_URL}media/${projectsTankVideo}`} muted loop playsInline autoPlay />}
        <canvas ref={tankRef} />
      </div>
      <div ref={rootRef} className="pj" data-cursor="drag" inert={covered}>
        <h1 className="sr-only">Projects</h1>
        <ul ref={listRef} className="sr-only">
          {projects.map((p, i) => (
            <li key={p.slug}>
              <Link to={`/projects/${p.slug}`} data-testid="project-tile" onFocus={() => ring(i)} onBlur={() => ring(-1)} onClick={(e) => onLink(i, e)}>
                {p.name}, {p.tags}
              </Link>
            </li>
          ))}
        </ul>
        <div ref={tilesRef} className="pj-tiles" aria-hidden="true" />
        <div ref={vigRef} className="pj-vig" aria-hidden="true" />
        {hint && (
          <button
            type="button"
            className="pj-hint"
            data-bubbly=""
            data-cursor="pop"
            onClick={(e) => {
              if (e.currentTarget.classList.contains('popping')) return;
              popBubble(e.currentTarget);
              setTimeout(() => setHint(false), isCalm() ? 0 : POP_MS);
            }}
          >
            {projectsHint}
          </button>
        )}
      </div>
    </>
  );
}
