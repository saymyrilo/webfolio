import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { setCalm } from '../engine/calm';
import * as sfx from '../engine/sfx';
import { setShell } from '../shell/shellState';
import CloseBubble from './CloseBubble';

const run = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const bubble = () => document.querySelector<HTMLElement>('.pv-close')!;
const goo = () => document.querySelector<SVGSVGElement>('.pv-goo')!;
const blobY = () => Number(goo().querySelectorAll('circle')[1].getAttribute('cy'));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(sfx, 'popSfx').mockImplementation(() => {});
});
afterEach(() => {
  act(() => setShell({ menuOpen: false }));
  for (const el of document.querySelectorAll('.fdrop, .fmist')) el.remove();
  setCalm(false);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('splits off the menu button, then the real bubble takes over', () => {
  render(
    <StrictMode>
      <CloseBubble onClose={() => {}} />
    </StrictMode>,
  );
  expect(goo().style.display).toBe('block');
  expect(bubble().style.opacity).toBe('0');
  const y = blobY();
  run(300);
  expect(blobY()).toBeGreaterThan(y + 20);
  run(600);
  expect(goo().style.display).toBe('none');
  expect(bubble().style.opacity).toBe('');
  expect(screen.getByRole('button', { name: 'Close project' })).toBeInTheDocument();
});

it('merges back in while the menu is open (and cannot be reached), and comes out again after', () => {
  render(<CloseBubble onClose={() => {}} />);
  run(900);
  act(() => setShell({ menuOpen: true }));
  expect(goo().style.display).toBe('block');
  const y = blobY();
  run(550); // it lingers under the button before it slides up
  expect(blobY()).toBeLessThan(y - 10);
  run(400);
  expect(goo().style.display).toBe('none');
  expect(bubble().style.visibility).toBe('hidden');
  act(() => setShell({ menuOpen: false }));
  run(900);
  expect(bubble().style.visibility).toBe('');
});

it('turns round where it is when the menu opens halfway through', () => {
  render(<CloseBubble onClose={() => {}} />);
  run(250);
  const y = blobY();
  act(() => setShell({ menuOpen: true }));
  expect(blobY()).toBeCloseTo(y, 0);
  run(400);
  expect(bubble().style.visibility).toBe('hidden');
});

it('pops on click or Escape, once, even while still splitting off', () => {
  const onClose = vi.fn();
  render(<CloseBubble onClose={onClose} />);
  run(200);
  fireEvent.click(bubble());
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(goo().style.display).toBe('none');
  expect(bubble()).toHaveClass('popping');
  run(200);
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('calm: it is simply there, and closes at once', () => {
  setCalm(true);
  const onClose = vi.fn();
  render(<CloseBubble onClose={onClose} />);
  expect(goo().style.display).toBe('none');
  expect(bubble().style.opacity).toBe('');
  fireEvent.keyDown(window, { key: 'Escape' });
  run(1);
  expect(onClose).toHaveBeenCalledTimes(1);
});
