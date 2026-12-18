/**
 * A glossy project tile as a plain element: the picture, the soft 2000s screen dots over it, the gloss and rim (CSS) and
 * the title card. Tiles are moved and refilled every frame as the wall wraps, so they are made here rather than by React;
 * the frame that flies between a tile and the project view is the same element.
 */
import { mediaUrl, type Project } from '../content/projects';

export type TileParts = { el: HTMLElement; name: HTMLElement; tags: HTMLElement };

export function makeTile(tag: 'a' | 'div'): TileParts {
  const el = document.createElement(tag);
  el.className = 'tile';
  el.draggable = false; // a link would otherwise start a native drag under the pointer
  const dots = document.createElement('div');
  dots.className = 'dots';
  const lbl = document.createElement('div');
  lbl.className = 'lbl';
  const name = document.createElement('span');
  const tags = document.createElement('em');
  lbl.append(name, tags);
  el.append(dots, lbl);
  return { el, name, tags };
}

/** Show project `p`; `big` layers the full picture over the small one (already loaded), so a growing tile sharpens. */
export function fillTile(t: TileParts, p: Project, big = false): void {
  t.name.textContent = p.name;
  t.tags.textContent = p.tags;
  const small = `url("${mediaUrl(p.image, 480)}")`;
  t.el.style.backgroundImage = big ? `url("${mediaUrl(p.image)}"), ${small}` : small;
}
