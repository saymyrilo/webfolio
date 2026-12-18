/**
 * About (v44 #about): a full-window stage pinned inside the 640vh section, where scrolling scrubs the ML build-up
 * in drawAbout.ts, plus a step list whose entries are the build-up's anchors (the same positions as the keyboard
 * stops). The canvas draws in one frame task, only while About is in view and the page isn't covered, and only when
 * the progress moved (or, before the question is accepted, when the caret blinks). The step list's current entry is
 * written to the DOM only when it changes. Home's Section owns #about and registers it with the layout store.
 */
import { useEffect, useRef, type MouseEvent } from 'react';
import { aboutCards, aboutQuestion } from '../../content/about';
import { isCalm } from '../../engine/calm';
import { sizeCanvas } from '../../engine/canvas';
import { layout } from '../../engine/layout';
import { addFrameTask } from '../../engine/loop';
import { aboutStepStops, glideTo, viewportH } from '../../shell/scroll';
import { pageHidden } from '../../shell/shellState';
import { ABOUT_STEPS, ACCEPTED_AT, calmProgress, stepIndexAt } from './aboutModel';
import { drawAbout } from './drawAbout';

const CARET_MS = 530;

function goToStep(i: number, e: MouseEvent<HTMLButtonElement>) {
  const y = aboutStepStops(layout.box('about'), viewportH())[i];
  if (y !== undefined) glideTo(y, 'key');
  // a mouse click shouldn't leave focus on the button, or the arrow keys would stop walking the steps
  if (e.detail > 0) e.currentTarget.blur();
}

export default function About() {
  const pinRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const stepsRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const pin = pinRef.current;
    const cv = cvRef.current;
    const list = stepsRef.current;
    if (!pin || !cv || !list) return;
    let g: CanvasRenderingContext2D | null = null;
    let W = 0;
    let H = 0;
    let drawnP = -1;
    let drawnCaret = false;
    let shownStep = -1;
    const size = () => {
      W = pin.clientWidth;
      H = pin.clientHeight;
      // no 2D canvas at all (very old browsers, jsdom): the step list and the text still work
      g = W && H && cv.getContext('2d') ? sizeCanvas(cv, W, H) : null;
      drawnP = -1;
    };
    size();
    const offResize = layout.onResize(size);
    const buttons = [...list.querySelectorAll('button')];

    const offFrame = addFrameTask({
      write: (t) => {
        if (pageHidden() || !layout.inView('about')) return;
        const raw = layout.pinProgress('about');
        const calm = isCalm();
        const step = stepIndexAt(raw);
        if (step !== shownStep) {
          shownStep = step;
          buttons.forEach((b, i) => {
            b.classList.toggle('is-done', i < step);
            b.classList.toggle('is-on', i === step);
            if (i === step) b.setAttribute('aria-current', 'step');
            else b.removeAttribute('aria-current');
          });
        }
        if (!g) return;
        const p = calm ? calmProgress(raw) : raw;
        const caret = calm || ((t / CARET_MS) | 0) % 2 === 0;
        if (p === drawnP && (p > ACCEPTED_AT || caret === drawnCaret)) return;
        drawnP = p;
        drawnCaret = caret;
        drawAbout(g, W, H, p, caret);
      },
    });
    return () => {
      offFrame();
      offResize();
    };
  }, []);

  return (
    <>
      <h2 id="about-title" className="sr-only">
        About
      </h2>
      <div className="sr-only">
        <p>{aboutQuestion.typed + aboutQuestion.ghost}</p>
        <ul>
          {aboutCards.map((c) => (
            <li key={c.title}>{`${c.title}: ${c.desc}`}</li>
          ))}
        </ul>
      </div>
      <div ref={pinRef} className="about-pin">
        <canvas ref={cvRef} className="about-cv" aria-hidden="true" />
        <p className="eyebrow about-eyebrow" aria-hidden="true">
          About · what I build
        </p>
        <nav className="about-steps" aria-label="About steps">
          <ol ref={stepsRef}>
            {ABOUT_STEPS.map((s, i) => (
              <li key={s.id}>
                <button type="button" data-cursor={s.label.toLowerCase()} onClick={(e) => goToStep(i, e)}>
                  <span className="n">{String(i + 1).padStart(2, '0')}</span>
                  <span className="l">{s.label}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </>
  );
}
