/**
 * The picture's flight between its tile and the project view (v44 closeFull): a real tile (same dots, gloss, rim and title
 * card) that is resized every frame, never scaled, so the photo isn't squashed and the dots keep their size. Opening, it
 * starts on the tile and fills the window; closing, it leaves the banner and lands on the tile wherever that is by then.
 */
import type { Project } from '../content/projects';
import { addFrameTask } from '../engine/loop';
import { clamp, lerp } from '../engine/math';
import { fillTile, makeTile } from './tile';

export type Rect = { left: number; top: number; width: number; height: number };

const OPEN_MS = 550;
const CLOSE_MS = 680;
const LAND_MS = 200; // the frame fades out over the real tile
const RADIUS = 18;
const easeOut = (x: number) => 1 - (1 - x) ** 4;
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

export type Flight = {
  p: Project;
  tile: HTMLElement;
  /** The window-sized end of the flight: the whole window when opening, the banner when closing. */
  page: Rect;
  dir: 'open' | 'close';
  done?: () => void;
};

/** Start a flight; returns a stop that removes the frame and gives the tile back at once. */
export function fly({ p, tile, page, dir, done }: Flight): () => void {
  const frame = makeTile('div');
  frame.el.classList.add('fly');
  frame.el.setAttribute('aria-hidden', 'true');
  fillTile(frame, p, true);
  document.body.appendChild(frame.el);
  const closing = dir === 'close';
  if (closing) tile.style.opacity = '0'; // it waits hidden until the frame lands on it
  let t0 = -1;
  let fade: ReturnType<typeof setTimeout> | undefined;

  const set = (r: Rect, onPage: number) => {
    const st = frame.el.style;
    st.left = `${r.left}px`;
    st.top = `${r.top}px`;
    st.width = `${r.width}px`;
    st.height = `${r.height}px`;
    st.borderRadius = `${(RADIUS * (1 - onPage)).toFixed(2)}px`;
    st.boxShadow = `0 10px 24px rgba(0,40,90,${(0.3 * (1 - onPage)).toFixed(3)})`;
    // gloss, rim and title card: only on the half of the way nearer the tile
    st.setProperty('--gl', clamp((1 - onPage - 0.25) / 0.6, 0, 1).toFixed(3));
  };
  set(closing ? page : tile.getBoundingClientRect(), closing ? 1 : 0);

  let at: Rect = page;
  const off = addFrameTask({
    read: () => {
      at = tile.getBoundingClientRect(); // the wall may still be moving
    },
    write: (t) => {
      if (t0 < 0) t0 = t;
      const x = clamp((t - t0) / (closing ? CLOSE_MS : OPEN_MS), 0, 1);
      const onPage = closing ? 1 - easeInOut(x) : easeOut(x);
      set(
        {
          left: lerp(at.left, page.left, onPage),
          top: lerp(at.top, page.top, onPage),
          width: lerp(at.width, page.width, onPage),
          height: lerp(at.height, page.height, onPage),
        },
        onPage,
      );
      if (x < 1) return;
      off();
      if (closing) {
        tile.style.opacity = '';
        frame.el.style.transition = `opacity ${LAND_MS}ms ease-out`;
        frame.el.style.opacity = '0';
        fade = setTimeout(() => frame.el.remove(), LAND_MS + 20);
      } else frame.el.remove();
      done?.();
    },
  });

  return () => {
    off();
    clearTimeout(fade);
    frame.el.remove();
    tile.style.opacity = '';
  };
}
