/**
 * The close bubble splitting off the menu button like two soap bubbles pulling apart (v44 gooRun), as numbers: a blob grows
 * out of the button's underside, stretches a neck, tears free and settles below it. Played backwards, it merges back in.
 * Positions are in the 140 px wide goo drawing pinned to the window's top right corner (`CloseBubble`).
 */
import { clamp } from '../engine/math';

export const BUD_MS = 720;
export const BUD_X = 85; // the menu button's middle: 55 px from the right edge
export const BUD_FROM = 39; // and 39 px down
export const BUD_TO = 103; // where the close bubble rests
const R = 25;
const NECK = 52; // this far apart the neck has snapped
const FULL = 0.36; // full size by about the tear, so a real neck stretches between the two (in v44 it was still a small drop)

/** Past the end and back: the blob overshoots a little as it lets go. */
const easeOutBack = (x: number) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;

export type Bud = {
  /** the new bubble's height and size */
  y: number;
  r: number;
  /** the menu button's blob: it gives up a little of itself on the way */
  from: number;
  /** how visible the × is: only once it is nearly its own bubble */
  x: number;
  apart: boolean;
};

/** The split at `k` 0 (still inside the menu button) to 1 (its own bubble). */
export function budAt(k: number): Bud {
  const y = BUD_FROM + (BUD_TO - BUD_FROM) * easeOutBack(k);
  return {
    y,
    r: 8 + (R - 8) * (1 - (1 - Math.min(1, k / FULL)) ** 2),
    from: 23 - 2.5 * Math.sin(Math.PI * k),
    x: clamp((k - 0.55) / 0.35, 0, 1),
    apart: y - BUD_FROM > NECK,
  };
}
