import { aboutCards, aboutQuestion } from '../../content/about';
import { ABOUT_STEPS, CARDS_FROM, calmProgress, cardWindow, stepIndexAt, typedChars } from './aboutModel';

it('has six steps, in order, ending at the end of the pin', () => {
  expect(ABOUT_STEPS.map((s) => s.id)).toEqual(['prompt', 'tokens', 'embedding', 'attention', 'feedforward', 'answers']);
  const at = ABOUT_STEPS.map((s) => s.at);
  expect([...at].sort((a, b) => a - b)).toEqual(at);
  expect(at.at(-1)).toBe(1);
  expect(at[0]).toBeGreaterThan(0);
});

it('stepIndexAt: each anchor belongs to its own step, just past it to the next', () => {
  ABOUT_STEPS.forEach((s, i) => {
    expect(stepIndexAt(s.at)).toBe(i);
    if (i < ABOUT_STEPS.length - 1) expect(stepIndexAt(s.at + 0.01)).toBe(i + 1);
  });
  expect(stepIndexAt(0)).toBe(0);
  expect(stepIndexAt(1)).toBe(ABOUT_STEPS.length - 1);
});

it('stepIndexAt: a scroll that lands a pixel short of an anchor still counts as that step', () => {
  expect(stepIndexAt(ABOUT_STEPS[2].at - 0.0005)).toBe(2);
});

it('calm shows the end state of the step you are in, never an in-between frame', () => {
  expect(calmProgress(0)).toBe(ABOUT_STEPS[0].at);
  expect(calmProgress(0.2)).toBe(ABOUT_STEPS[1].at);
  expect(calmProgress(0.99)).toBe(1);
});

it('types the question from empty at 0 to complete before the ghost shows', () => {
  expect(typedChars(0)).toBe(0);
  expect(typedChars(0.05)).toBeGreaterThan(0);
  expect(typedChars(0.05)).toBeLessThan(aboutQuestion.typed.length);
  expect(typedChars(0.08)).toBe(aboutQuestion.typed.length);
});

it('the answer cards each get an equal window, tiling the end of the pin', () => {
  expect(aboutCards).toHaveLength(5);
  const w = aboutCards.map((_, k) => cardWindow(k));
  expect(w[0][0]).toBe(CARDS_FROM);
  w.forEach(([a, b], k) => {
    expect(b).toBeGreaterThan(a);
    if (k > 0) expect(a).toBeCloseTo(w[k - 1][1]);
  });
  expect(w.at(-1)![1]).toBeCloseTo(1);
});
