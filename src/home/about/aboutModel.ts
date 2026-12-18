/**
 * About's timeline, as pure numbers. The build-up is scrubbed by p, the progress through the pinned section (0 at
 * its top, 1 when its hold ends), so it plays backwards when you scroll back up. Adjusted from v44 so that no step
 * starts fading before the one before it has finished:
 *
 *   typing 0–0.11 · tokens 0.13–0.25 · embedding 0.24–0.40 · self-attention 0.38–0.55 · feed-forward 0.54–0.71 ·
 *   answers 0.70–1 (five cards, 0.06 each)
 *
 * Each step has an anchor: the p where it has fully played and the next has not begun. The anchors are keyboard stops
 * and the targets of the step list.
 */
import { aboutCards, aboutQuestion } from '../../content/about';
import { seg } from '../../engine/math';

export type AboutStep = { id: string; label: string; at: number };

export const ABOUT_STEPS: readonly AboutStep[] = [
  { id: 'prompt', label: 'Prompt', at: 0.12 },
  { id: 'tokens', label: 'Tokens', at: 0.235 },
  { id: 'embedding', label: 'Embedding', at: 0.37 },
  { id: 'attention', label: 'Self-attention', at: 0.51 },
  { id: 'feedforward', label: 'Feed-forward', at: 0.675 },
  { id: 'answers', label: 'Answers', at: 1 },
];

/** A scroll position is whole pixels, so a stop can land a hair short of its anchor: this much still counts. */
const AT_ANCHOR = 0.002;

/** The step p is in: step i runs from just after anchor i−1 up to anchor i. */
export function stepIndexAt(p: number): number {
  const i = ABOUT_STEPS.findIndex((s) => p <= s.at + AT_ANCHOR);
  return i === -1 ? ABOUT_STEPS.length - 1 : i;
}

/** Calm: the end state of the step you are in, so scrolling (or a stop) changes the picture in whole steps. */
export const calmProgress = (p: number): number => ABOUT_STEPS[stepIndexAt(p)].at;

/** Typing: the visible part of `aboutQuestion.typed`. */
export const TYPE_FROM = 0.02;
export const TYPE_TO = 0.08;
export const typedChars = (p: number): number => Math.round(seg(p, TYPE_FROM, TYPE_TO) * aboutQuestion.typed.length);
/** The autocomplete ghost fades in, and Tab "accepts" it here. */
export const GHOST_AT = 0.08;
export const ACCEPTED_AT = 0.11;

/** The answers: card k plays over [CARDS_FROM + k·CARD_SPAN, … + CARD_SPAN]. */
export const CARDS_FROM = 0.7;
export const CARD_SPAN = (1 - CARDS_FROM) / aboutCards.length;
export const cardWindow = (k: number): [number, number] => [CARDS_FROM + k * CARD_SPAN, CARDS_FROM + (k + 1) * CARD_SPAN];
