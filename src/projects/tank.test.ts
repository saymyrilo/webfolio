import { __resetForTests } from '../engine/canvas';
import { makeTank } from './tank';

// A fake 2D context per canvas that notes which canvases are painted on.
let painted: HTMLCanvasElement[] = [];
beforeEach(() => {
  painted = [];
  __resetForTests();
  const made = new Map<HTMLCanvasElement, unknown>();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    const PAINTS = ['fill', 'stroke', 'fillRect', 'clearRect', 'drawImage', 'putImageData'];
    if (!made.has(this)) {
      const set: Record<string, unknown> = {};
      made.set(
        this,
        new Proxy(set, {
          get: (o, k: string) => {
            if (k in o) return o[k];
            if (PAINTS.includes(k)) return () => void painted.push(this);
            if (k === 'createImageData') return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) });
            if (k.startsWith('create')) return () => ({ addColorStop: () => {} });
            return () => {};
          },
        }),
      );
    }
    return made.get(this);
  } as never);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const W = 1440, H = 900;
const transforms = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('*')].map((n) => n.style.transform);

it('paints its pieces once; a frame only moves them and repaints the narrow bubble strip', () => {
  const sea = document.createElement('div');
  const tank = makeTank(sea, W, H, 1.5, false);
  expect(painted.length).toBeGreaterThan(20);
  tank.step(1000, 0, 1);
  const before = transforms(sea);
  painted = [];
  tank.step(1016, 40, 1);
  expect(transforms(sea)).not.toEqual(before);
  // a window-sized repaint per frame ran at 18 fps where canvases are painted by the CPU (Firefox with WebGL off)
  const area = [...new Set(painted)].reduce((a, cv) => a + cv.width * cv.height, 0);
  expect(area).toBeGreaterThan(0);
  expect(area).toBeLessThan(W * H * 1.5 * 1.5 * 0.08);
});

it('holds still when no time passes (calm), but still slides with the wall', () => {
  const sea = document.createElement('div');
  const tank = makeTank(sea, W, H, 1, false);
  tank.step(0, 0, 0);
  const still = transforms(sea);
  tank.step(0, 0, 0);
  expect(transforms(sea)).toEqual(still);
  tank.step(0, 300, 0);
  expect(transforms(sea)).not.toEqual(still);
});

it('over a real video it adds only the light rays', () => {
  const sea = document.createElement('div');
  makeTank(sea, W, H, 1, true).step(0, 0, 1);
  expect(sea.children).toHaveLength(5);
});

it('rebuilding for a new size replaces the old pieces, and no 2D canvas at all is fine', () => {
  const sea = document.createElement('div');
  makeTank(sea, W, H, 1, false);
  const n = sea.children.length;
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
  __resetForTests();
  const tank = makeTank(sea, W, H, 1, false);
  expect(sea.children).toHaveLength(n);
  expect(() => tank.step(16, 0, 1)).not.toThrow();
});
