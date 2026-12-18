/**
 * Pipeline (v44 #pipeline): a one-window stage pinned inside the 420vh section. A third tells the current stage, two
 * thirds show the picture (drawPipeline.ts) through a camera that springs from stage to stage, and under both runs a
 * Windows-Media-Player-style bar: the five buttons of new-refs/pics/play-buttons.jpg, the four stage points and a green
 * rail with a draggable knob. Every control moves the page itself (the stages are scroll positions, the same ones ↓/↑
 * stop at), so scrolling, the keys and the bar always agree.
 *
 * One frame task, only while Pipeline is in view: it writes the rail, runs playing and the ◀◀/▶▶ scrub, and redraws
 * the canvas when the camera moved. React state changes only when the stage or play/pause changes.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { pipelineEyebrow, pipelineStages } from '../../content/pipeline';
import { isCalm } from '../../engine/calm';
import { sizeCanvas } from '../../engine/canvas';
import { layout, pinProgressOf } from '../../engine/layout';
import { addFrameTask } from '../../engine/loop';
import { clamp } from '../../engine/math';
import { cancelGlide, glideTarget, glideTo, pipelineStageStops, viewportH, type GlideKind } from '../../shell/scroll';
import { pageHidden } from '../../shell/shellState';
import { drawPipeline } from './drawPipeline';
import { LAST_STAGE, fillW, knobX, layoutDrops, nextStage, prevStage, railFrac, springStep, stageAt, type Drop, type Spring } from './pipelineModel';

const HOLD_MS = 3000; // resting on each stage while playing
const STILL_MS = 280; // pinned and not scrolled for this long: it plays by itself (once per visit)
const SCRUB_AFTER_MS = 280; // ◀◀ / ▶▶ held this long start scrubbing
const SCRUB_STAGE_MS = 900; // scrubbing crosses a stage in this long
const DRAG_PX = 4; // a press on the rail that moves less than this is a click
const AT_PX = 4; // this close to a stage is on it
const FRAME_MS = 1000 / 60;
const NAV_KEYS = new Set(['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', ' ', 'PageDown', 'PageUp', 'Home', 'End']);

type Controller = {
  play(): void;
  pause(): void;
  stop(): void;
  prev(): void;
  goStage(i: number): void;
  scrubDown(dir: 1 | -1): void;
  scrubUp(): void;
  scrubClick(dir: 1 | -1): void;
  railDown(e: PointerEvent<HTMLDivElement>): void;
  railMove(e: PointerEvent<HTMLDivElement>): void;
  railUp(e: PointerEvent<HTMLDivElement>): void;
  railKey(e: KeyboardEvent<HTMLDivElement>): void;
};

/** A mouse click shouldn't leave focus on a control, or the arrow keys would stop walking the page. */
const blurIfMouse = (e: MouseEvent<HTMLElement>) => {
  if (e.detail > 0) e.currentTarget.blur();
};

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ICONS = {
  play: 'M8 4.5v15l12-7.5z',
  pause: 'M6 4h4.5v16H6zM13.5 4H18v16h-4.5z',
  stop: 'M6.5 6.5h11v11h-11z',
  prev: 'M5 5h2.6v14H5zM19 5v14L8.5 12z',
  rewind: 'M11.5 5v14L2.5 12zM21.5 5v14l-9-7z',
  forward: 'M12.5 5v14l9-7zM2.5 5v14l9-7z',
};

/** The grey groove the round buttons sit in, merged into one shape by a goo filter (v44 capsules). */
function Capsule({ id, w, h, circles }: { id: string; w: number; h: number; circles: readonly (readonly [number, number])[] }) {
  const cy = h / 2;
  const first = circles[0][0];
  const last = circles[circles.length - 1][0];
  const bridge = Math.min(...circles.map(([, r]) => r)) * 0.62;
  const shape = (
    <>
      {circles.map(([cx, r]) => (
        <circle key={cx} cx={cx} cy={cy} r={r} />
      ))}
      <rect x={first} y={cy - bridge} width={last - first} height={bridge * 2} />
    </>
  );
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <defs>
        <filter id={`${id}-goo`} x="-20%" y="-30%" width="140%" height="160%">
          <feGaussianBlur stdDeviation="2.4" />
          <feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -10" />
        </filter>
        <linearGradient id={`${id}-gr`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d4dbe8" />
          <stop offset=".45" stopColor="#eef1f7" />
          <stop offset="1" stopColor="#fdfeff" />
        </linearGradient>
      </defs>
      <g filter={`url(#${id}-goo)`} transform="translate(0 -1.3)" fill="#8d9fbd" opacity=".75">
        {shape}
      </g>
      <g filter={`url(#${id}-goo)`} transform="translate(0 1.1)" fill="#ffffff">
        {shape}
      </g>
      <g filter={`url(#${id}-goo)`} fill={`url(#${id}-gr)`}>
        {shape}
      </g>
    </svg>
  );
}

export default function Pipeline() {
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const pinRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLElement>(null);
  const knobRef = useRef<HTMLSpanElement>(null);
  const ctl = useRef<Controller | null>(null);

  useEffect(() => {
    const view = viewRef.current;
    const cv = cvRef.current;
    const bar = barRef.current;
    const rail = railRef.current;
    const fill = fillRef.current;
    const knob = knobRef.current;
    if (!view || !cv || !bar || !rail || !fill || !knob) return;

    const stops = () => pipelineStageStops(layout.box('pipeline'), viewportH());
    const progressNow = () => pinProgressOf(layout.box('pipeline'), window.scrollY, viewportH());
    const go = (i: number, kind: GlideKind = 'key') => {
      const y = stops()[i];
      if (y !== undefined) glideTo(y, kind);
    };
    /** Glide onto the nearest stage, if not on one already. */
    const settle = () => {
      const y = stops()[stageAt(progressNow())];
      if (y !== undefined && Math.abs(window.scrollY - y) > AT_PX) glideTo(y, 'key');
    };

    // ---- playing: rest on a stage, glide to the next, stop at Serve
    let playOn = false;
    let moving = false;
    let holdUntil = -1; // -1: the rest starts on the next frame
    let armed = true; // it plays by itself once per visit; any control, or leaving, decides that
    const setPlay = (on: boolean) => {
      if (playOn === on) return;
      playOn = on;
      setPlaying(on);
    };
    const play = () => {
      armed = false;
      if (playOn) return;
      const p = progressNow();
      const y = stops()[p >= 0.999 ? 0 : stageAt(p)]; // from Serve it starts again at Ingest
      if (y === undefined) return;
      setPlay(true);
      moving = Math.abs(window.scrollY - y) > AT_PX;
      holdUntil = -1;
      if (moving) glideTo(y, 'key');
    };
    /** Any control on the bar: playing stops, and it won't start by itself again this visit. */
    const takeOver = () => {
      armed = false;
      setPlay(false);
    };

    // ---- ◀◀ / ▶▶ held: scrub
    let scrub: { dir: 1 | -1; t0: number; y: number | null } | null = null;
    let scrubbed = false;

    // ---- the rail: drag the knob, or click to glide to the nearest stage
    let drag: { x0: number; moved: boolean; left: number; width: number } | null = null;

    ctl.current = {
      play,
      pause: () => {
        if (!playOn) return;
        takeOver();
        cancelGlide();
        settle();
      },
      stop: () => {
        takeOver();
        go(0);
      },
      prev: () => {
        takeOver();
        go(prevStage(progressNow()));
      },
      goStage: (i) => {
        takeOver();
        go(i);
      },
      scrubDown: (dir) => {
        takeOver();
        scrub = { dir, t0: -1, y: null };
        scrubbed = false;
      },
      scrubUp: () => {
        if (!scrub) return;
        const was = scrub.y !== null;
        scrub = null;
        if (was) {
          scrubbed = true;
          settle();
        }
      },
      scrubClick: (dir) => {
        if (scrubbed) {
          scrubbed = false; // the click that ends a scrub
          return;
        }
        takeOver();
        go(dir === 1 ? nextStage(progressNow()) : prevStage(progressNow()));
      },
      railDown: (e) => {
        if (e.button !== 0) return;
        takeOver();
        const r = rail.getBoundingClientRect();
        drag = { x0: e.clientX, moved: false, left: r.left, width: r.width };
        rail.setPointerCapture?.(e.pointerId);
        knob.classList.add('grab');
      },
      railMove: (e) => {
        if (!drag) return;
        if (!drag.moved && Math.abs(e.clientX - drag.x0) > DRAG_PX) drag.moved = true;
        const s = stops();
        if (drag.moved && s.length) glideTo(s[0] + railFrac(e.clientX, drag.left, drag.width) * (s[LAST_STAGE] - s[0]), 'jump');
      },
      railUp: (e) => {
        if (!drag) return;
        const d = drag;
        drag = null;
        knob.classList.remove('grab');
        if (d.moved) settle();
        else go(Math.round(railFrac(e.clientX, d.left, d.width) * LAST_STAGE));
      },
      railKey: (e) => {
        const p = progressNow();
        const to: Record<string, number> = { ArrowRight: nextStage(p), ArrowUp: nextStage(p), ArrowLeft: prevStage(p), ArrowDown: prevStage(p), Home: 0, End: LAST_STAGE };
        if (!(e.key in to)) return;
        e.preventDefault();
        takeOver();
        go(to[e.key]);
      },
    };

    // ---- the user takes the page back: a wheel, a touch, a key or a click anywhere but the bar stops playing
    let held = false;
    const inBar = (t: EventTarget | null) => t instanceof Node && bar.contains(t);
    const onWheel = () => setPlay(false);
    const onPress = (e: Event) => {
      held = true;
      if (!inBar(e.target)) setPlay(false);
    };
    const onRelease = () => {
      held = false;
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (inBar(e.target) || !playOn) return;
      // ↓/↑ and friends step from where you are, not from the end of playing's glide (a key glide builds on a running one)
      if (moving && NAV_KEYS.has(e.key)) cancelGlide();
      setPlay(false);
    };
    const CAPTURE: AddEventListenerOptions = { capture: true, passive: true };
    window.addEventListener('wheel', onWheel, CAPTURE);
    window.addEventListener('pointerdown', onPress, CAPTURE);
    window.addEventListener('touchstart', onPress, CAPTURE);
    window.addEventListener('pointerup', onRelease, CAPTURE);
    window.addEventListener('pointercancel', onRelease, CAPTURE);
    window.addEventListener('touchend', onRelease, CAPTURE);
    window.addEventListener('keydown', onKey, CAPTURE);

    // ---- the picture
    let g: CanvasRenderingContext2D | null = null;
    let W = 0;
    let H = 0;
    let drops: Drop[] = [];
    let railW = 0;
    let cam: Spring | null = null;
    let drawnX = Number.NaN;
    let railP = Number.NaN;
    let shown = -1;
    let lastSy = Number.NaN;
    let stillSince = 0;
    const size = () => {
      W = view.clientWidth;
      H = view.clientHeight;
      // no 2D canvas at all (very old browsers, jsdom): the text and the bar still work
      g = W && H && cv.getContext('2d') ? sizeCanvas(cv, W, H) : null;
      drops = g ? layoutDrops(W, H) : [];
      railW = rail.clientWidth;
      cam = null;
      drawnX = Number.NaN;
      railP = Number.NaN;
    };
    size();
    const offResize = layout.onResize(size);

    const offFrame = addFrameTask({
      write: (t, dt) => {
        if (!layout.inView('pipeline')) {
          armed = true; // next time you arrive, it plays by itself again
          setPlay(false);
          scrub = null;
          lastSy = Number.NaN;
          return;
        }
        if (pageHidden()) {
          setPlay(false);
          return;
        }
        const p = layout.pinProgress('pipeline');
        const st = stageAt(p);
        if (st !== shown) {
          shown = st;
          setStage(st);
        }
        if (p !== railP) {
          railP = p;
          fill.style.width = `${fillW(p, railW)}px`;
          knob.style.transform = `translateX(${knobX(p, railW)}px)`;
        }

        if (scrub) {
          if (scrub.t0 < 0) scrub.t0 = t;
          const s = stops();
          if (scrub.y === null && t - scrub.t0 >= SCRUB_AFTER_MS) scrub.y = window.scrollY;
          if (scrub.y !== null && s.length) {
            scrub.y = clamp(scrub.y + (scrub.dir * (s[LAST_STAGE] - s[0]) * dt) / LAST_STAGE / SCRUB_STAGE_MS, s[0], s[LAST_STAGE]);
            glideTo(scrub.y, 'jump');
          }
        }

        if (playOn) {
          if (glideTarget() !== null) moving = true;
          else if (moving) {
            moving = false;
            holdUntil = -1;
            if (st >= LAST_STAGE) setPlay(false); // arrived at Serve
          } else if (holdUntil < 0) holdUntil = t + HOLD_MS;
          else if (t >= holdUntil) {
            if (st >= LAST_STAGE) setPlay(false);
            else {
              go(st + 1, 'nudge');
              moving = true;
            }
          }
        } else if (armed && !isCalm() && !held && !scrub && !drag) {
          const sy = layout.sy;
          if (sy !== lastSy) {
            lastSy = sy;
            stillSince = t;
          } else if (t - stillSince >= STILL_MS && glideTarget() === null) {
            const s = stops();
            if (s.length && sy >= s[0] - 2 && sy <= s[LAST_STAGE] + 2) play();
          }
        }

        if (!g) return;
        const goal = p * W * LAST_STAGE;
        if (!cam || isCalm()) cam = { x: goal, v: 0 };
        else for (let n = clamp(Math.round(dt / FRAME_MS), 1, 4); n > 0; n--) cam = springStep(cam, goal);
        if (cam.x === drawnX) return;
        drawnX = cam.x;
        drawPipeline(g, W, H, cam.x, drops);
      },
    });

    return () => {
      offFrame();
      offResize();
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('pointerdown', onPress, { capture: true });
      window.removeEventListener('touchstart', onPress, { capture: true });
      window.removeEventListener('pointerup', onRelease, { capture: true });
      window.removeEventListener('pointercancel', onRelease, { capture: true });
      window.removeEventListener('touchend', onRelease, { capture: true });
      window.removeEventListener('keydown', onKey, { capture: true });
      ctl.current = null;
    };
  }, []);

  const s = pipelineStages[stage];
  const count = String(pipelineStages.length).padStart(2, '0');
  const scrubProps = (dir: 1 | -1) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button === 0) ctl.current?.scrubDown(dir);
    },
    onPointerUp: () => ctl.current?.scrubUp(),
    onPointerLeave: () => ctl.current?.scrubUp(),
    onPointerCancel: () => ctl.current?.scrubUp(),
    onClick: (e: MouseEvent<HTMLButtonElement>) => {
      ctl.current?.scrubClick(dir);
      blurIfMouse(e);
    },
  });

  return (
    <>
      <h2 id="pipeline-title" className="sr-only">
        Pipeline
      </h2>
      <ol className="sr-only">
        {pipelineStages.map((st) => (
          <li key={st.title}>
            <h3>{st.title}</h3>
            <p>{st.desc}</p>
            <p>{`Tools: ${st.tools.join(', ')}`}</p>
          </li>
        ))}
      </ol>
      <div className="pipe-sky" aria-hidden="true" />
      <div ref={pinRef} className="pipe-pin">
        <div key={stage} className="pipe-text" aria-hidden="true">
          {/* two unbreakable halves, so a narrow column wraps at the dot */}
          <p className="num">
            <span>{`${String(stage + 1).padStart(2, '0')} / ${count} ·`}</span> <span>{pipelineEyebrow}</span>
          </p>
          <h3>{s.title}</h3>
          <p className="desc">{s.desc}</p>
          <ul className="pipe-tools">
            {s.tools.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
        </div>
        <div ref={viewRef} className="pipe-view" data-cursor="scroll">
          <canvas ref={cvRef} className="pipe-cv" aria-hidden="true" />
        </div>
        <div ref={barRef} className="pipe-bar" role="group" aria-label="Pipeline player">
          <div className="pipe-transport">
            <div className="pipe-capsule a">
              <Capsule id="pipe-cap-a" w={88} h={52} circles={[[26, 25], [68, 19]]} />
              <button
                type="button"
                className={`tb lg${playing ? ' on' : ''}`}
                aria-label={playing ? 'Pause' : 'Play'}
                data-cursor={playing ? 'pause' : 'play'}
                onClick={(e) => {
                  if (playing) ctl.current?.pause();
                  else ctl.current?.play();
                  blurIfMouse(e);
                }}
              >
                <Icon d={playing ? ICONS.pause : ICONS.play} />
              </button>
              <button
                type="button"
                className="tb md"
                aria-label="Stop"
                data-cursor="stop"
                onClick={(e) => {
                  ctl.current?.stop();
                  blurIfMouse(e);
                }}
              >
                <Icon d={ICONS.stop} />
              </button>
            </div>
            <span className="pipe-divider" aria-hidden="true" />
            <div className="pipe-capsule b">
              <Capsule id="pipe-cap-b" w={112} h={40} circles={[[20, 19], [56, 19], [92, 19]]} />
              <button
                type="button"
                className="tb md"
                aria-label="Previous stage"
                data-cursor="back"
                onClick={(e) => {
                  ctl.current?.prev();
                  blurIfMouse(e);
                }}
              >
                <Icon d={ICONS.prev} />
              </button>
              <button type="button" className="tb md" aria-label="Rewind" data-cursor="rewind" {...scrubProps(-1)}>
                <Icon d={ICONS.rewind} />
              </button>
              <button type="button" className="tb md" aria-label="Fast forward" data-cursor="forward" {...scrubProps(1)}>
                <Icon d={ICONS.forward} />
              </button>
            </div>
          </div>
          <div className="pipe-track">
            <ol className="pipe-points">
              {pipelineStages.map((st, i) => (
                <li key={st.title} style={{ left: `${(i / LAST_STAGE) * 100}%` }}>
                  <button
                    type="button"
                    className={i <= stage ? 'on' : undefined}
                    aria-current={i === stage ? 'step' : undefined}
                    data-cursor="jump"
                    onClick={(e) => {
                      ctl.current?.goStage(i);
                      blurIfMouse(e);
                    }}
                  >
                    <span className="l">{st.title}</span>
                    <span className="d" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ol>
            <div
              ref={railRef}
              className="pipe-rail"
              role="slider"
              tabIndex={0}
              aria-label="Pipeline stage"
              aria-valuemin={0}
              aria-valuemax={LAST_STAGE}
              aria-valuenow={stage}
              aria-valuetext={s.title}
              onPointerDown={(e) => ctl.current?.railDown(e)}
              onPointerMove={(e) => ctl.current?.railMove(e)}
              onPointerUp={(e) => ctl.current?.railUp(e)}
              onPointerCancel={(e) => ctl.current?.railUp(e)}
              onKeyDown={(e) => ctl.current?.railKey(e)}
            >
              <i ref={fillRef} className="pipe-fill" />
              <span ref={knobRef} className="pipe-knob" data-cursor="drag" data-boxable="" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
