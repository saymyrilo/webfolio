/**
 * Say hi (v44 #talk): a one-window stage pinned inside the 250vh section. As it scrolls in, bubbles fly in and gather into
 * "Say hi."; the cursor parts them; once they have formed, a little fish swims across with the scroll and parts them too.
 * Under the words, the hello line rises in, and "Contact me →" pops before the page flood takes you to Contact.
 * Left out on purpose (owner): the mockup's "syncing / rows / lag" readout and its "move the cursor through it" hint.
 *
 * One frame task, only while Say hi is in view and the page isn't covered: it redraws every frame while things move
 * (calm: only when the pointer or the size changed). The words are sampled from Fredoka on an offscreen canvas, rebuilt
 * on resize and once the font has loaded.
 */
import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import { useHref, useNavigate } from 'react-router-dom';
import { sayHiCta, sayHiLine, sayHiWords } from '../../content/sayHi';
import { isCalm } from '../../engine/calm';
import { sizeCanvas } from '../../engine/canvas';
import { layout } from '../../engine/layout';
import { addFrameTask } from '../../engine/loop';
import { clamp, vscale } from '../../engine/math';
import { popBubble } from '../../shell/popBubble';
import { pageHidden } from '../../shell/shellState';
import { drawFish, drawLetters, drawTrail, drawWake, type TrailPoint, type WakeBubble } from './drawSayHi';
import {
  buildPoints,
  cursorObstacle,
  fishGoal,
  fishObstacle,
  fishScale,
  fishStep,
  gatherAt,
  sampleStep,
  talkProgress,
  type Fish,
  type Obstacle,
  type Pt,
} from './sayHiModel';

const FRAME_MS = 1000 / 60;
const POP_MS = 150; // the pop plays this long before the page changes
const LINE_FROM = 0.75; // the hello line rises in over the last quarter of the section's entry
const WORDS_AT = 0.44; // the words' middle, as a share of the window's height

/** The hello line as letters grouped in unbreakable words; each letter knows its place (--i) for the rise. */
function LineLetters({ text }: { text: string }) {
  let i = 0;
  return (
    <>
      {text.split(/(\s+)/).map((tok, k) =>
        /^\s+$/.test(tok) ? (
          tok
        ) : (
          <span key={k} className="word">
            {[...tok].map((ch) => (
              <span key={i} className="ch" style={{ ['--i' as string]: i++ }}>
                {ch}
              </span>
            ))}
          </span>
        ),
      )}
    </>
  );
}

export default function SayHi() {
  const navigate = useNavigate();
  const contactHref = useHref('/contact');
  const pinRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const lineRef = useRef<HTMLParagraphElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const mouse = useRef<{ x: number; y: number } | null>(null);
  const dirty = useRef(true);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const pin = pinRef.current;
    const cv = cvRef.current;
    const line = lineRef.current;
    const sky = skyRef.current;
    if (!pin || !cv || !line || !sky) return;
    let alive = true;
    let g: CanvasRenderingContext2D | null = null;
    let W = 0;
    let H = 0;
    let pts: Pt[] = [];
    let fs = 1;
    let fish: Fish | null = null;
    const trail: TrailPoint[] = [];
    const wake: WakeBubble[] = [];
    let stale = false;
    let lineP = -1;
    let skyY = NaN;
    let wasCalm = isCalm();

    const build = () => {
      stale = false;
      W = pin.clientWidth;
      H = pin.clientHeight;
      // no 2D canvas at all (very old browsers, jsdom): the line and the link still work
      g = W && H && cv.getContext('2d') ? sizeCanvas(cv, W, H) : null;
      pts = [];
      fs = fishScale(W);
      fish = null;
      trail.length = 0;
      wake.length = 0;
      dirty.current = true;
      if (!g) return;
      const off = document.createElement('canvas');
      off.width = W;
      off.height = H;
      const og = off.getContext('2d', { willReadFrequently: true });
      if (!og) return;
      og.textAlign = 'center';
      og.textBaseline = 'middle';
      og.font = `500 ${Math.min(W / 3.6, H / 2)}px Fredoka, sans-serif`;
      og.fillText(sayHiWords, W / 2, H * WORDS_AT);
      pts = buildPoints(og.getImageData(0, 0, W, H).data, W, H, sampleStep(W));
    };
    build();
    // a resize while Say hi is off screen just marks it stale: it rebuilds the next time it is in view
    const offResize = layout.onResize(() => {
      if (layout.inView('talk')) build();
      else stale = true;
    });
    // the words are sampled from Fredoka: rebuild once it has surely loaded, in case the first build used a fallback
    document.fonts
      ?.load(`500 100px Fredoka`)
      .then(() => {
        if (alive) build();
      })
      .catch(() => {});

    const offFrame = addFrameTask({
      write: (t, dt) => {
        if (pageHidden() || !layout.inView('talk')) return;
        if (stale) build();
        const calm = isCalm();
        if (calm !== wasCalm) {
          wasCalm = calm;
          dirty.current = true; // calm's still frame replaces whatever was moving
        }
        // The mockup's sky is a viewport-fixed background (no seam with Pipeline above). A fixed background repaints on
        // every scroll, so the sticky sky's gradient layer is moved instead: back by the sky's own offset in the window.
        const box = layout.box('talk');
        const y0 = Math.round(Math.min(Math.max(box.top - layout.sy, 0), box.top + box.h - layout.vh - layout.sy));
        if (y0 !== skyY) {
          skyY = y0;
          sky.style.transform = `translateY(${-y0}px)`;
        }
        const lp = calm ? 1 : clamp((layout.enterProgress('talk') - LINE_FROM) / (1 - LINE_FROM), 0, 1);
        if (lp !== lineP) {
          lineP = lp;
          line.style.setProperty('--p', lp.toFixed(3));
        }
        if (!g) return;

        const T = calm ? 1 : talkProgress(box, layout.sy, layout.vh);
        const steps = clamp(Math.round(dt / FRAME_MS), 1, 4);
        const obstacles: Obstacle[] = [];
        const m = mouse.current;
        if (m) obstacles.push(cursorObstacle(m.x, m.y, vscale(layout.vw || W, layout.vh || H)));
        let fishOn = false;
        if (calm) fish = null;
        else {
          fish = fishStep(fish, fishGoal(T, W), H * WORDS_AT, W, H, t, steps);
          fishOn = fish.x > -160 && fish.x < W + 160;
          if (fishOn) {
            obstacles.push(fishObstacle(fish, fs));
            if (fish.moved > 0.15) trail.push({ x: fish.x - 52 * fish.face * fs, y: fish.y + 2, t });
            if (fish.moved > 0.5 && Math.random() < 0.6)
              wake.push({ x: fish.x - 40 * fish.face * fs, y: fish.y + (Math.random() - 0.5) * 10, r: (2 + Math.random() * 4) * fs, life: 1 });
          }
        }
        if (calm && !dirty.current) return; // nothing moves by itself in calm
        dirty.current = false;

        g.clearRect(0, 0, W, H);
        drawLetters(g, pts, gatherAt(T), t, calm, obstacles, steps);
        if (calm) return;
        drawTrail(g, trail, t);
        if (fish && fishOn) drawFish(g, fish, fs);
        drawWake(g, wake, steps);
      },
    });

    const pending = timers.current;
    return () => {
      alive = false;
      offFrame();
      offResize();
      for (const id of pending) clearTimeout(id);
    };
  }, []);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    mouse.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    dirty.current = true;
  };
  const onLeave = () => {
    mouse.current = null;
    dirty.current = true;
  };
  const onContact = (e: MouseEvent<HTMLAnchorElement>) => {
    // a new-tab or new-window click goes through as a plain link
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const el = e.currentTarget;
    if (el.classList.contains('popping')) return;
    popBubble(el);
    timers.current.push(
      setTimeout(() => navigate('/contact'), isCalm() ? 0 : POP_MS),
      // back to normal by the time you come back to Home
      setTimeout(() => el.classList.remove('popping'), 1600),
    );
  };

  return (
    <>
      <h2 id="talk-title" className="sr-only">
        Say hi
      </h2>
      <p className="sr-only">{sayHiLine}</p>
      <div className="talk-sky" aria-hidden="true">
        <div ref={skyRef} className="talk-sky-in" />
      </div>
      <div ref={pinRef} className="talk-pin" data-cursor="play" onPointerMove={onMove} onPointerLeave={onLeave}>
        <canvas ref={cvRef} className="talk-cv" aria-hidden="true" />
        <p ref={lineRef} className="talk-line" aria-hidden="true" style={{ ['--n' as string]: sayHiLine.replace(/\s/g, '').length }}>
          <LineLetters text={sayHiLine} />
        </p>
        <a className="talk-cta" href={contactHref} data-bubbly="" data-cursor="contact" onClick={onContact}>
          {sayHiCta}
        </a>
      </div>
    </>
  );
}
