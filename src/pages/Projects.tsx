/**
 * `/projects` is the wall of tiles in front of the aquarium; `/projects/<slug>` opens that project over it; an unknown slug
 * goes back to the wall. One route, so the wall stays mounted and the picture can fly between its tile and the view.
 * Opening and closing follow the route, so the browser's back button, the top bar and the close bubble all behave alike.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { projectBySlug, projects, type Project } from '../content/projects';
import { isCalm } from '../engine/calm';
import { fly, type Rect } from '../projects/fly';
import ProjectView, { type Phase } from '../projects/ProjectView';
import Wall, { type WallHandle } from '../projects/Wall';

const FADE_MS = 300; // the closing view fades while the picture flies
const BANNER = 0.62; // the banner's share of the window's height (`.pv-hero`)

type View = { p: Project; phase: Phase; closedAt: number };

export default function Projects() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const project = slug ? projectBySlug(slug) : undefined;
  const [view, setView] = useState<View | null>(() => (project ? { p: project, phase: 'open', closedAt: 0 } : null));
  const wall = useRef<WallHandle>(null);
  const last = useRef(project);
  const from = useRef<HTMLElement | null>(null); // the tile that was clicked
  const byKey = useRef(false);
  const closedAt = useRef(0);
  const stopFlight = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    const was = last.current;
    last.current = project;
    if (project === was) return;
    stopFlight.current?.();
    stopFlight.current = null;
    if (project) {
      const tile = from.current;
      from.current = null;
      if (!tile || isCalm()) return setView({ p: project, phase: 'open', closedAt: 0 });
      setView({ p: project, phase: 'growing', closedAt: 0 });
      stopFlight.current = fly({
        p: project,
        tile,
        page: { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight },
        dir: 'open',
        done: () => setView({ p: project, phase: 'open', closedAt: 0 }),
      });
      return;
    }
    if (!was) return;
    const tile = wall.current?.tileFor(projects.indexOf(was)) ?? null;
    const down = closedAt.current;
    closedAt.current = 0;
    if (!tile || isCalm()) return setView(null);
    setView({ p: was, phase: 'closing', closedAt: down });
    const W = window.innerWidth;
    const bannerH = window.innerHeight * BANNER;
    // from the banner where it is, or from the top of the window if it was scrolled away
    const page: Rect = { left: 0, top: bannerH - down > 60 ? -down : 0, width: W, height: bannerH };
    stopFlight.current = fly({ p: was, tile, page, dir: 'close' });
  }, [project]);

  const closing = view?.phase === 'closing';
  useEffect(() => {
    if (!closing) return;
    const id = setTimeout(() => setView(null), FADE_MS);
    return () => clearTimeout(id);
  }, [closing]);

  // opened from the keyboard: closing puts focus back on that project's link
  const covered = view !== null && !closing;
  const coveredBy = useRef<Project | null>(null);
  useEffect(() => {
    if (covered) coveredBy.current = view.p;
    else if (coveredBy.current) {
      if (byKey.current) wall.current?.focus(projects.indexOf(coveredBy.current));
      coveredBy.current = null;
      byKey.current = false;
    }
  }, [covered, view]);

  useEffect(() => () => stopFlight.current?.(), []);

  if (slug && !project) return <Navigate to="/projects" replace />;
  return (
    <main>
      <Wall
        ref={wall}
        covered={covered}
        onOpen={(idx, tile, key) => {
          from.current = tile;
          byKey.current = key;
          navigate(`/projects/${projects[idx].slug}`);
        }}
      />
      {view && <ProjectView p={view.p} phase={view.phase} closedAt={view.closedAt} onClose={() => (closedAt.current = window.scrollY)} />}
    </main>
  );
}
