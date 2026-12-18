import { act, fireEvent, render, screen } from '@testing-library/react';
import { aboutCards } from '../../content/about';
import { setCalm } from '../../engine/calm';
import { layout } from '../../engine/layout';
import { ABOUT_STEPS } from './aboutModel';
import About from './About';

/** Home's Section registers #about with the layout store; here a fake one stands in: top 1600, 1760 tall. */
function registerAbout() {
  const el = document.createElement('section');
  Object.defineProperty(el, 'offsetTop', { value: 1600 });
  Object.defineProperty(el, 'offsetHeight', { value: 1760 });
  layout.register('about', el);
  layout.measure();
}
const setScrollY = (y: number) => Object.defineProperty(window, 'scrollY', { configurable: true, value: y });

let scrollTo: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(100_000);
  scrollTo = vi.fn();
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  setScrollY(0);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  setScrollY(0);
});

it('gives screen readers a heading, the question and every answer, and hides the canvas', () => {
  const { container } = render(<About />);
  expect(screen.getByRole('heading', { level: 2, name: 'About' })).toHaveAttribute('id', 'about-title');
  expect(screen.getByText('What can Cirilo build with my data?')).toBeInTheDocument();
  for (const c of aboutCards) expect(screen.getByText(`${c.title}: ${c.desc}`)).toBeInTheDocument();
  expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
});

it('lists the six steps as anchors', () => {
  render(<About />);
  const nav = screen.getByRole('navigation', { name: 'About steps' });
  const buttons = nav.querySelectorAll('button');
  expect([...buttons].map((b) => b.textContent)).toEqual(ABOUT_STEPS.map((s, i) => `${String(i + 1).padStart(2, '0')}${s.label}`));
});

it('clicking a step goes to its anchor', () => {
  registerAbout();
  setCalm(true); // calm glides are one immediate scrollTo
  render(<About />);
  fireEvent.click(screen.getByRole('button', { name: /Embedding/ }));
  expect(scrollTo).toHaveBeenLastCalledWith({ top: 1955, behavior: 'instant' });
});

it('marks the step you are in as current, following the scroll', () => {
  registerAbout();
  setScrollY(1600); // About's top: the list only updates while About is on screen
  render(<About />);
  const current = () => screen.getAllByRole('button').find((b) => b.getAttribute('aria-current') === 'step')?.textContent;
  act(() => {
    vi.advanceTimersByTime(40);
  });
  expect(current()).toMatch(/Prompt/);
  setScrollY(1826); // the Tokens anchor
  act(() => {
    vi.advanceTimersByTime(40);
  });
  expect(current()).toMatch(/Tokens/);
  setScrollY(2560); // the hold's end
  act(() => {
    vi.advanceTimersByTime(40);
  });
  expect(current()).toMatch(/Answers/);
});
