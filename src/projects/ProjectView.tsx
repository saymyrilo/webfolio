/**
 * A project (`/projects/<slug>`), full screen over the wall. Its layout follows the owner's "aerolog" reference: a banner,
 * a centre column of panels, and side columns of small glass widgets with glossy title bars. Every word is placeholder
 * (`projectViewCopy`) until the owner decides what it holds.
 *
 * It sits in the page's flow over the fixed wall, so the window scrolls it and the site's scrollbar and keys just work.
 * `phase`: 'growing' while the clicked tile's frame fills the window (the view waits behind it with a full-height banner),
 * 'open', then 'closing' while it fades and the picture flies back. The close bubble pops, and so does Escape.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { mediaUrl, projects, projectViewCopy as copy, type Project } from '../content/projects';
import { site } from '../content/site';
import { isCalm } from '../engine/calm';
import { glideTo } from '../shell/scroll';
import { popBubble } from '../shell/popBubble';
import { getShell } from '../shell/shellState';

export type Phase = 'growing' | 'open' | 'closing';

const POP_MS = 120; // the bubble pops this long before the view closes
const UNDER_BAR = 90; // a section jumped to stops this far down, clear of the top bar

function Widget({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="pv-widget">
      <h2 className="pv-bar">
        <i aria-hidden="true" />
        {title}
      </h2>
      <div className="pv-wbody">{children}</div>
    </section>
  );
}

function Facts({ rows }: { rows: ReadonlyArray<readonly [string, string]> }) {
  return (
    <dl>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

type Props = {
  p: Project;
  phase: Phase;
  /** How far down the view was when it closed: it fades from where it was, not from its top. */
  closedAt: number;
  /** The view is about to close from here (called before the route changes). */
  onClose: () => void;
};

export default function ProjectView({ p, phase, closedAt, onClose }: Props) {
  const navigate = useNavigate();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const i = projects.indexOf(p);
  const prev = projects[(i + projects.length - 1) % projects.length];
  const next = projects[(i + 1) % projects.length];
  const open = phase === 'open';

  // start reading at the title: the wall behind has just gone inert, and focus went with it
  useEffect(() => {
    if (open) titleRef.current?.focus({ preventScroll: true });
  }, [open, p]);

  // the menu button gives a little jolt as the close bubble appears under it
  useEffect(() => {
    const btn = document.getElementById('menuBtn');
    if (!open || !btn || isCalm()) return;
    btn.classList.add('jolt');
    const id = setTimeout(() => btn.classList.remove('jolt'), 520);
    return () => {
      clearTimeout(id);
      btn.classList.remove('jolt');
    };
  }, [open]);

  const close = () => {
    const btn = closeRef.current;
    if (!btn || btn.classList.contains('popping')) return;
    popBubble(btn);
    timer.current = setTimeout(
      () => {
        onClose();
        navigate('/projects');
      },
      isCalm() ? 0 : POP_MS,
    );
  };
  const closeLatest = useRef(close);
  useEffect(() => {
    closeLatest.current = close;
  });
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const s = getShell();
      if (e.key === 'Escape' && !e.defaultPrevented && !s.menuOpen && !s.covered) closeLatest.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const jump = (id: string) => {
    const el = bodyRef.current?.querySelector(`[data-part="${id}"]`);
    if (el) glideTo(el.getBoundingClientRect().top + window.scrollY - UNDER_BAR, 'key');
  };

  return (
    <>
      <article
        className={`pv ${phase}`}
        aria-labelledby="pv-title"
        aria-hidden={phase === 'closing' || undefined}
        inert={phase === 'closing'}
        style={phase === 'closing' ? { top: -closedAt } : undefined}
      >
        <header className="pv-hero" style={{ backgroundImage: `url("${mediaUrl(p.image)}"), url("${mediaUrl(p.image, 480)}")` }}>
          <div className="dots" aria-hidden="true" />
          <div className="pv-title">
            <h1 id="pv-title" ref={titleRef} tabIndex={-1}>
              {p.name}
            </h1>
            <ul className="pv-tags" aria-label="Made with">
              {p.tags.split(' · ').map((t) => (
                <li key={t} className="glass">
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </header>
        <div ref={bodyRef} className="pv-body">
          <div className="pv-col pv-left">
            <Widget title="About">
              <Facts rows={copy.facts} />
            </Widget>
            <Widget title="On this page">
              <ul className="pv-list">
                {copy.sections.map((s) => (
                  <li key={s.id}>
                    <button type="button" data-cursor="jump" onClick={() => jump(s.id)}>
                      {s.title}
                    </button>
                  </li>
                ))}
              </ul>
            </Widget>
            <Widget title="More projects">
              <ul className="pv-list">
                <li>
                  <Link to={`/projects/${prev.slug}`} data-cursor="open">
                    {prev.name}
                  </Link>
                </li>
                <li>
                  <Link to={`/projects/${next.slug}`} data-cursor="open">
                    {next.name}
                  </Link>
                </li>
                <li>
                  <Link to="/projects" data-cursor="back" onClick={onClose}>
                    ← Back to projects
                  </Link>
                </li>
              </ul>
            </Widget>
          </div>
          <div className="pv-main">
            <p className="pv-panel pv-intro">{copy.intro}</p>
            {copy.sections.map((s) => (
              <section key={s.id} data-part={s.id} className="pv-panel">
                <h2>{s.title}</h2>
                <p>{s.body}</p>
                {s.chart && <div className="pv-chart">A live chart or demo can go here</div>}
              </section>
            ))}
          </div>
          <div className="pv-col pv-right">
            <Widget title="Links">
              <ul className="pv-list">
                <li>
                  <a href={site.github} target="_blank" rel="noopener noreferrer" data-cursor="github">
                    View on GitHub
                  </a>
                </li>
                <li className="pv-soon">Live demo, coming soon</li>
              </ul>
            </Widget>
            <Widget title="At a glance">
              <Facts rows={copy.glance} />
            </Widget>
            <Widget title="Notes">
              <p>{copy.notes}</p>
            </Widget>
          </div>
        </div>
      </article>
      {open && (
        <button key={p.slug} ref={closeRef} type="button" className="pv-close" data-bubbly="" data-cursor="close" aria-label="Close project" onClick={close}>
          <i aria-hidden="true" />
          <i aria-hidden="true" />
        </button>
      )}
    </>
  );
}
