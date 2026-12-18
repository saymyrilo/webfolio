import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { sayHiCta, sayHiLine } from '../../content/sayHi';
import { setCalm } from '../../engine/calm';
import { layout } from '../../engine/layout';
import * as sfx from '../../engine/sfx';
import SayHi from './SayHi';

/** Home's Section registers #talk; here a fake one stands in: top 7360, 2000 tall, in an 800 px window. */
function registerTalk() {
  const el = document.createElement('section');
  Object.defineProperty(el, 'offsetTop', { value: 7360 });
  Object.defineProperty(el, 'offsetHeight', { value: 2000 });
  layout.register('talk', el);
  layout.measure();
}
const setScrollY = (y: number) => Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
const frames = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const mount = () =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route index element={<SayHi />} />
        <Route path="/contact" element={<p>Contact page</p>} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(100_000);
  vi.spyOn(sfx, 'popSfx').mockImplementation(() => {});
  setScrollY(0);
  registerTalk();
});
afterEach(() => {
  for (const el of document.querySelectorAll('.fdrop, .fmist')) el.remove();
  setCalm(false);
  vi.useRealTimers();
  vi.restoreAllMocks();
  setScrollY(0);
});

it('gives screen readers a heading, the hello line and the link, and hides the canvas', () => {
  const { container } = mount();
  expect(screen.getByRole('heading', { level: 2, name: 'Say hi' })).toHaveAttribute('id', 'talk-title');
  expect(screen.getByText(sayHiLine)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: sayHiCta })).toHaveAttribute('href', '/contact');
  expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
});

it('has no readout and no "move the cursor" hint (owner: leave them out)', () => {
  const { container } = mount();
  expect(container.textContent).not.toMatch(/sync|rows|lag|move the cursor/i);
});

it('the hello line rises in letter by letter as the section scrolls in', () => {
  const { container } = mount();
  const line = container.querySelector<HTMLElement>('.talk-line')!;
  expect(line).toHaveAttribute('aria-hidden', 'true');
  expect(line.querySelectorAll('.ch')).toHaveLength(sayHiLine.replace(/\s/g, '').length);
  setScrollY(6560 + 400); // the top halfway up the window: not started (it starts at 75% in)
  frames(40);
  expect(line.style.getPropertyValue('--p')).toBe('0.000');
  setScrollY(6560 + 700); // 87.5% in
  frames(40);
  expect(line.style.getPropertyValue('--p')).toBe('0.500');
  setScrollY(7360); // pinned
  frames(40);
  expect(line.style.getPropertyValue('--p')).toBe('1.000');
});

it('Contact me pops with a sound, then goes to Contact', () => {
  setScrollY(7360);
  mount();
  const link = screen.getByRole('link', { name: sayHiCta });
  fireEvent.click(link);
  expect(link).toHaveClass('popping');
  expect(sfx.popSfx).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('Contact page')).toBeNull(); // the pop plays first
  frames(160);
  expect(screen.getByText('Contact page')).toBeInTheDocument();
});

it('in calm, Contact me goes at once, without droplets', () => {
  setCalm(true);
  mount();
  const before = document.querySelectorAll('.fdrop, .fmist').length;
  fireEvent.click(screen.getByRole('link', { name: sayHiCta }));
  expect(document.querySelectorAll('.fdrop, .fmist')).toHaveLength(before);
  frames(1);
  expect(screen.getByText('Contact page')).toBeInTheDocument();
});

it("holds the sky's gradient still against the window, as the mockup's fixed background did", () => {
  const { container } = mount();
  const sky = container.querySelector<HTMLElement>('.talk-sky-in')!;
  setScrollY(6560 + 300); // the section's top 500 px down the window
  frames(40);
  expect(sky.style.transform).toBe('translateY(-500px)');
  setScrollY(7900); // pinned
  frames(40);
  expect(sky.style.transform).toBe('translateY(0px)');
  setScrollY(8560 + 200); // the pin let go 200 px ago: the sky rides up with the section, its gradient stays put
  frames(40);
  expect(sky.style.transform).toBe('translateY(200px)');
});
