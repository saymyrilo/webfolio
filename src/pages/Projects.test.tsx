import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { projects, projectsHint } from '../content/projects';
import { setCalm } from '../engine/calm';
import * as sfx from '../engine/sfx';
import Projects from './Projects';

const frames = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const mount = (path = '/projects') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="projects/:slug?" element={<Projects />} />
      </Routes>
    </MemoryRouter>,
  );
const wall = () => document.querySelector<HTMLElement>('.pj')!;
const tiles = () => [...document.querySelectorAll<HTMLElement>('.pj-tiles .tile')];
const tileX = (el: HTMLElement) => Number(/translate\((-?[\d.]+)px/.exec(el.style.transform)![1]);
const tileOf = (name: string) => tiles().find((t) => t.textContent!.startsWith(name))!;
const pointer = (type: string, target: Element | Window, x: number, init: object = {}) =>
  fireEvent(target, new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 400, button: 0, ...init }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1440);
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(900);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => null) as never);
  vi.spyOn(sfx, 'popSfx').mockImplementation(() => {});
  setCalm(true); // still tiles: positions are exact
});
afterEach(() => {
  for (const el of document.querySelectorAll('.fdrop, .fmist, .fly')) el.remove();
  setCalm(false);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('fills the wall with three rows of tiles, hidden from assistive tech, and lists each project once', () => {
  mount();
  expect(tiles()).toHaveLength(15); // 5 columns × 3 rows cover 1440 px and a cell each side
  expect(document.querySelector('.pj-tiles')).toHaveAttribute('aria-hidden', 'true');
  expect(new Set(tiles().map((t) => t.getAttribute('href'))).size).toBe(12);
  expect(screen.getAllByTestId('project-tile')).toHaveLength(12);
  expect(screen.getByRole('heading', { level: 1, name: 'Projects' })).toBeInTheDocument();
});

it('scrolling either way and dragging move the tiles sideways only', () => {
  mount();
  const t = tileOf('NYC');
  const x = tileX(t);
  fireEvent.wheel(wall(), { deltaY: 100 });
  frames(40);
  expect(tileX(t)).toBeCloseTo(x - 100, 0);
  const y = t.style.transform.split(',')[1];
  pointer('pointerdown', wall(), 700);
  pointer('pointermove', window, 760);
  pointer('pointerup', window, 760);
  frames(40);
  expect(tileX(t)).toBeCloseTo(x - 40, 0);
  expect(t.style.transform.split(',')[1]).toBe(y);
});

it('→ brings the next column to the middle', () => {
  mount();
  const t = tileOf('NYC');
  const x = tileX(t);
  fireEvent.keyDown(window, { key: 'ArrowRight' });
  frames(40);
  expect(tileX(t)).toBeCloseTo(x - 480, 0);
});

it('a click opens the project; the end of a drag does not', () => {
  mount();
  const t = tileOf('Weather ETL');
  pointer('pointerdown', t, 700);
  pointer('pointermove', window, 720);
  pointer('pointerup', window, 720);
  pointer('click', t, 720);
  expect(document.querySelector('.pv')).toBeNull();
  pointer('pointerdown', t, 700);
  pointer('pointerup', window, 700);
  pointer('click', t, 700);
  expect(screen.getByRole('heading', { level: 1, name: 'Weather ETL' })).toHaveFocus();
  expect(wall()).toHaveAttribute('inert');
});

it('focusing a project in the hidden list rings its tile and brings it to the middle', () => {
  mount();
  const link = screen.getByRole('link', { name: /^Fish Species CV/ });
  act(() => link.focus());
  frames(40);
  const ring = document.querySelector<HTMLElement>('.tile.ring')!;
  expect(ring).toHaveTextContent('Fish Species CV');
  expect(tileX(ring) + 346 / 2).toBeCloseTo(720, 0);
  act(() => link.blur());
  frames(40);
  expect(document.querySelector('.tile.ring')).toBeNull();
});

it('opened from the keyboard, Escape closes it and puts focus back on its link', () => {
  mount();
  fireEvent.click(screen.getByRole('link', { name: /^Fish Species CV/ }));
  expect(screen.getByRole('heading', { level: 1, name: 'Fish Species CV' })).toBeInTheDocument();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(sfx.popSfx).toHaveBeenCalledTimes(1);
  frames(20);
  expect(document.querySelector('.pv')).toBeNull();
  expect(screen.getByRole('link', { name: /^Fish Species CV/ })).toHaveFocus();
});

it('with motion on, the picture grows out of the tile and flies back into it', () => {
  setCalm(false);
  mount();
  fireEvent.click(tileOf('Weather ETL'));
  expect(document.querySelector('.pv')).toHaveClass('growing');
  expect(document.querySelectorAll('.tile.fly')).toHaveLength(1);
  frames(700);
  expect(document.querySelector('.pv')).toHaveClass('open');
  expect(document.querySelector('.tile.fly')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Close project' }));
  frames(150); // the bubble pops first
  expect(document.querySelector('.pv')).toHaveClass('closing');
  expect(document.querySelectorAll('.tile.fly')).toHaveLength(1);
  expect(tiles().filter((t) => t.style.opacity === '0')).toHaveLength(1); // the real tile waits for it
  frames(1100);
  expect(document.querySelector('.pv')).toBeNull();
  expect(document.querySelector('.tile.fly')).toBeNull();
  expect(tiles().filter((t) => t.style.opacity === '0')).toHaveLength(0);
});

it('the hint pops away when clicked', () => {
  mount();
  fireEvent.click(screen.getByRole('button', { name: projectsHint }));
  frames(5);
  expect(screen.queryByRole('button', { name: projectsHint })).toBeNull();
});

it('a project links to its neighbours, round the ends of the list', () => {
  mount(`/projects/${projects[0].slug}`);
  expect(screen.getByRole('link', { name: projects[11].name })).toHaveAttribute('href', `/projects/${projects[11].slug}`);
  fireEvent.click(screen.getByRole('link', { name: projects[1].name }));
  expect(screen.getByRole('heading', { level: 1, name: projects[1].name })).toBeInTheDocument();
});
