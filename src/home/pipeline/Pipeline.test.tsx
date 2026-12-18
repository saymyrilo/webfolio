import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { pipelineStages } from '../../content/pipeline';
import { setCalm } from '../../engine/calm';
import { layout } from '../../engine/layout';
import Pipeline from './Pipeline';

/** Home's Section registers #pipeline; here a fake one stands in: top 3360, 3200 tall, so with an 800 px window the
 * stages sit at 3360, 4160, 4960 and 5760. */
function registerPipeline() {
  const el = document.createElement('section');
  Object.defineProperty(el, 'offsetTop', { value: 3360 });
  Object.defineProperty(el, 'offsetHeight', { value: 3200 });
  layout.register('pipeline', el);
  layout.measure();
}
const setScrollY = (y: number) => Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
const frames = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

let scrollTo: ReturnType<typeof vi.fn>;
const lastTop = () => (scrollTo.mock.calls.at(-1)?.[0] as ScrollToOptions | undefined)?.top;

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(100_000);
  scrollTo = vi.fn((o: ScrollToOptions) => setScrollY(o.top ?? 0)); // the page moves, as in a browser
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  setScrollY(0);
  registerPipeline();
  setCalm(true); // calm glides are one immediate scrollTo, and nothing plays by itself
});
afterEach(() => {
  setCalm(false);
  vi.useRealTimers();
  vi.restoreAllMocks();
  setScrollY(0);
});

it('gives screen readers a heading and every stage as text, and hides the canvas', () => {
  const { container } = render(<Pipeline />);
  expect(screen.getByRole('heading', { level: 2, name: 'Pipeline' })).toHaveAttribute('id', 'pipeline-title');
  const list = within(container.querySelector<HTMLElement>('ol.sr-only')!);
  for (const s of pipelineStages) {
    expect(list.getByRole('heading', { level: 3, name: s.title })).toBeInTheDocument();
    expect(list.getByText(s.desc)).toBeInTheDocument();
    expect(list.getByText(`Tools: ${s.tools.join(', ')}`)).toBeInTheDocument();
  }
  expect(container.querySelector('.pipe-text')).toHaveAttribute('aria-hidden', 'true');
  expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
});

it('has the five player buttons, the four stages and a stage slider', () => {
  render(<Pipeline />);
  const player = screen.getByRole('group', { name: 'Pipeline player' });
  for (const name of ['Play', 'Stop', 'Previous stage', 'Rewind', 'Fast forward']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
  for (const s of pipelineStages) expect(screen.getByRole('button', { name: s.title })).toBeInTheDocument();
  const slider = screen.getByRole('slider', { name: 'Pipeline stage' });
  expect(player).toContainElement(slider);
  expect(slider).toHaveAttribute('aria-valuemin', '0');
  expect(slider).toHaveAttribute('aria-valuemax', '3');
  expect(slider).toHaveAttribute('aria-valuetext', 'Ingest');
});

it('Fast forward, Previous stage, a stage name and Stop go to their stages', () => {
  setScrollY(3360);
  render(<Pipeline />);
  fireEvent.click(screen.getByRole('button', { name: 'Fast forward' }));
  expect(lastTop()).toBe(4160);
  setScrollY(4960);
  fireEvent.click(screen.getByRole('button', { name: 'Previous stage' }));
  expect(lastTop()).toBe(4160);
  fireEvent.click(screen.getByRole('button', { name: 'Rewind' }));
  expect(lastTop()).toBe(3360);
  fireEvent.click(screen.getByRole('button', { name: 'Serve' }));
  expect(lastTop()).toBe(5760);
  fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
  expect(lastTop()).toBe(3360);
});

it('the slider steps with the arrow keys and jumps with Home and End', () => {
  setScrollY(3360);
  render(<Pipeline />);
  const slider = screen.getByRole('slider', { name: 'Pipeline stage' });
  fireEvent.keyDown(slider, { key: 'ArrowRight' });
  expect(lastTop()).toBe(4160);
  fireEvent.keyDown(slider, { key: 'End' });
  expect(lastTop()).toBe(5760);
  fireEvent.keyDown(slider, { key: 'ArrowLeft' });
  expect(lastTop()).toBe(4960);
  fireEvent.keyDown(slider, { key: 'Home' });
  expect(lastTop()).toBe(3360);
});

it('dragging the knob scrubs; letting go settles on the nearest stage', () => {
  setScrollY(3360);
  render(<Pipeline />);
  const slider = screen.getByRole('slider', { name: 'Pipeline stage' });
  vi.spyOn(slider, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 628, top: 0, height: 9, right: 628, bottom: 9, x: 0, y: 0, toJSON: () => ({}) });
  fireEvent.pointerDown(slider, { clientX: 14, pointerId: 1, button: 0 });
  fireEvent.pointerMove(slider, { clientX: 314, pointerId: 1 }); // halfway along the 600 px between Ingest and Serve
  expect(lastTop()).toBe(4560);
  fireEvent.pointerUp(slider, { clientX: 314, pointerId: 1 });
  expect(lastTop()).toBe(4960); // halfway rounds on to Store
});

it('a click on the rail glides to the stage nearest the click', () => {
  setScrollY(3360);
  render(<Pipeline />);
  const slider = screen.getByRole('slider', { name: 'Pipeline stage' });
  vi.spyOn(slider, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 628, top: 0, height: 9, right: 628, bottom: 9, x: 0, y: 0, toJSON: () => ({}) });
  fireEvent.pointerDown(slider, { clientX: 220, pointerId: 1, button: 0 });
  fireEvent.pointerUp(slider, { clientX: 220, pointerId: 1 });
  expect(lastTop()).toBe(4160); // 206 / 600 of the way: Transform
});

it('Play rests on each stage, then moves on; Pause stops it', () => {
  setScrollY(3360);
  render(<Pipeline />);
  frames(40);
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  frames(2900);
  expect(scrollTo).not.toHaveBeenCalled(); // still resting on Ingest
  frames(300);
  expect(lastTop()).toBe(4160);
  frames(3300);
  expect(lastTop()).toBe(4960);
  fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
  expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
});

it('playing stops at Serve, and a wheel turn stops it at once', () => {
  setScrollY(4960);
  render(<Pipeline />);
  frames(40);
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  frames(3300);
  expect(lastTop()).toBe(5760);
  frames(40);
  expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument(); // arrived at Serve: done
  fireEvent.click(screen.getByRole('button', { name: 'Play' })); // from Serve it starts again at Ingest
  expect(lastTop()).toBe(3360);
  fireEvent.wheel(window);
  expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
});

it('plays by itself once you stop on it, but never in calm', () => {
  setScrollY(3360);
  render(<Pipeline />);
  frames(600);
  expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument(); // calm: no autoplay
  act(() => setCalm(false));
  frames(600);
  expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
});

it('the current stage, its text and the slider follow the scroll', () => {
  setScrollY(3360);
  const { container } = render(<Pipeline />);
  const current = () => screen.getAllByRole('button').find((b) => b.getAttribute('aria-current') === 'step')?.textContent;
  frames(40);
  expect(current()).toBe('Ingest');
  setScrollY(4960);
  frames(40);
  expect(current()).toBe('Store');
  expect(container.querySelector('.pipe-text h3')).toHaveTextContent('Store');
  expect(container.querySelector('.pipe-text .num')).toHaveTextContent('03 / 04');
  expect(screen.getByRole('slider', { name: 'Pipeline stage' })).toHaveAttribute('aria-valuetext', 'Store');
});

it('holding Fast forward scrubs on; letting go settles on the nearest stage and the click does nothing more', () => {
  setScrollY(3360);
  render(<Pipeline />);
  const ff = screen.getByRole('button', { name: 'Fast forward' });
  fireEvent.pointerDown(ff, { button: 0, pointerId: 1 });
  frames(200);
  expect(scrollTo).not.toHaveBeenCalled(); // not held long enough yet
  frames(800); // ~0.7 s of scrubbing at a stage per 0.9 s: about 620 px on
  expect(window.scrollY).toBeGreaterThan(3800);
  expect(window.scrollY).toBeLessThan(4160);
  fireEvent.pointerUp(ff, { pointerId: 1 });
  expect(lastTop()).toBe(4160); // settles on Transform
  fireEvent.click(ff); // the click that ends the press
  expect(lastTop()).toBe(4160);
});

it('an arrow key while playing glides from where you are: the playing glide is dropped', async () => {
  const { glideTarget } = await import('../../shell/scroll');
  setScrollY(3360);
  render(<Pipeline />);
  act(() => setCalm(false));
  frames(600); // pinned and still: it plays by itself
  frames(3100); // rested on Ingest, now gliding to Transform
  expect(glideTarget()).toBe(4160);
  fireEvent.keyDown(window, { key: 'ArrowDown' });
  expect(glideTarget()).toBeNull();
  expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
});
