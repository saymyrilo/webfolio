# Webfolio handoff

Read this first in a new chat, then `CHANGES.md` (root) for the short list of what is done and still to do.
Last updated **2026-12-18**: Plans 1–10 (through Projects), the real title fonts and the new contact details are merged into
`main` and live. Every section of the site is built, and polish round 1 (the close bubble's split, a tab icon, the top
bar at 320 px) is live too. Waiting on the owner for the next round: an aquarium video, notes on each project, and what bugs them.

**Current goal (owner, 2026-12-17): build everything first, to see how the whole site looks together.** Every section gets
built from the v44 mockup now; placeholder copy (About's cards, project text, the soundtrack) and finer details are refined
afterwards, once the owner has seen it all in one piece. The last section (Projects, with a placeholder project view) is
live, so now comes the "after" list: polish and real copy, HUD interaction + its data source, the Firefox recording.

## The project
- Personal portfolio for **Cirilo** (data engineering & cybersecurity). GitHub repo `webfolio`, to be hosted on GitHub Pages at `/webfolio/`.
- **Stack (decided):** Vite + React + TypeScript + Tailwind, Recharts/D3 for charts, React Router. GSAP + Lenis suggested, not confirmed.
- **Theme (permanent):** Frutiger Aero / Neo-Aero, with modern motion from the inspiration sites in `refs/website_refs.md`
  (screenshots: `refs/pics/web-inspo/`; theme photos: `refs/pics/frutiger-aero/`, `refs/pics/neo-aero/`). Bhuvan S Prasad's site is the main
  motion reference (menu, cursor frames, page map); unbelievablycrap.com for the project grid.
- **Fonts:** Fredoka (name/headings) + Nunito (body); 02.10 by Fenotype (menu and HUD titles) and Bicrode (page-map labels),
  see "Next batch" below.
- Performance rules for the real build: `docs/notes/performance-rules.md`.
- **Status (2026-12-17):** mockup finished (round 44). The real build lives at **https://saymyrilo.github.io/webfolio/**
  (repo `github.com/saymyrilo/webfolio`); every push to `main` deploys through `.github/workflows/deploy.yml`. Pushing is
  allowed now; commits are authored by the owner only, with no co-author trailers. Merged into `main`, one plan each in
  `docs/superpowers/plans/`:
  - foundation;
  - shell & navigation;
  - quick fixes;
  - Hero (bubbles, sun + light leak, chrome liquid title, aurora ribbons);
  - the Systems HUD on Home plus a performance pass;
  - Contact (links + the Aero soundtrack);
  - About (the ML graphic with six step anchors);
  - Pipeline (the WMP-style five-button player);
  - Say hi (bubble words, the fish, the popping Contact me bubble);
  - Projects (the wall of tiles over the aquarium, and the placeholder project view).

  Also on `main` (2026-12-17): the README, the real 02.10 and Bicrode fonts, and the contact details
  `saymyrilo@gmail.com` · `github.com/saymyrilo` · `linkedin.com/in/saymyrilo/`. Running it: `npm run dev` → http://localhost:5173/webfolio/ (dev only: add `?nogl` before
  the `#` to force the WebGL-off title path, as in the owner's Firefox).
  **Fix later:** in the owner's Firefox (WebGL off) the bubbles still glitch and the HUD pauses ~2 s after loading; see
  "Known issues (fix later)" below. Next: the owner's look at the whole site, then polish (open points in `CHANGES.md`).

## Owner's details (already in the mockup)
- Name **Cirilo** (hero shows `CIRILO`). Subtitle: `DATA ENGINEERING & CYBERSECURITY · BUILDING INTELLIGENCE FOR THE PHYSICAL WORLD`.
- Email `saymyrilo@gmail.com` · GitHub `https://github.com/saymyrilo` · LinkedIn `https://www.linkedin.com/in/saymyrilo/`.
- Résumé not uploaded yet: résumé links show a bubble "My résumé isn't uploaded yet. Check back soon!" (only on the Contact page now).
- Project tiles and project-view text are still placeholders; "Live demo" is a placeholder link.

## Viewing the mockup
- From the repo root: `bash scripts/preview.sh` → http://localhost:8000 (`PORT=8080 bash scripts/preview.sh` for another port).
  It always serves the **newest** `aero-page-v*.html` on each page load (no restart needed for new rounds), with caching off.
  If an old server is still running from before round 34, stop it (Ctrl+C) and start it again once.
- Files: `.superpowers/brainstorm/14703-1792306873/content/` (rounds 9–34 + all `.webp` images and `.mp3` sounds) is the main folder;
  `18068-1792312370/content/` holds a copy of the newest rounds; `11309-1792301354/content/` has rounds 1–8.
  `aero-page-v3.html` is the user's declared old fallback. Every change is a new round file; earlier rounds are kept.
- Add `?fps` to the URL (e.g. `localhost:8000/?fps#/`) for an on-page fps / worst-frame meter (top-left).
- Add `?perf` to the URL to record frame times in `window.__perf`. Press **M** for calm (reduced-motion) mode.

## Site as it stands (v44)
**Global**
- Top bar (Home · Projects · Contact) top-right as a clear soap-bubble capsule with a springy pill; round glass **menu button** to its right.
- **Cursor:** white corner brackets + lagging bubble dot + label tag. Clickable items get framed (brackets wrap the item, dot moves freely
  inside); the frame reaches out ~18 px and holds within 26 px. Bubbles are excluded (hero bubbles, nav links, menu/close bubbles).
  Plan 3: over the nav, menu button, menu or scrollbar ("own ground") the frame only follows what is under the pointer — it never
  holds or reaches to a tile behind them (the "Projects nav click" fix); inside one own-ground area (e.g. the open menu) it still holds.
- **Scrollbar** (Plan 3, after `new-refs/pics/nav-bar.jpg`): 14 px light-grey rounded track, blue glossy capsule thumb (dark rim,
  light middle, faint horizontal ripples; no stripe), two small arrow buttons at the foot (each glides 0.6 × window height); no green fill. The `role="scrollbar"` is on
  an inner track div so the arrows stay announceable. Glows blue while held.
- **Menu** (Plan 3): two white panes close from top and bottom; once shut, a full backing layer hides the seam line (and stays until
  the panes part on close). Head reads "Menu"; plain rows Home, About, Pipeline, Say hi, Projects, Contact in 02.10 by Fenotype
  (the "Phenotype" face) with a green dot on the current one; preview beside the hovered item. **Page map**: one continuous grey track (same look as
  the scrollbar) split by hairlines into six regions, blue capsule YOU knob; **progress is the knob**, with the track
  filled green from the top down to it. On the left, a **marker per section**: a grey line the length of its region plus its name in
  Bicrode — ink above you, blue for the current, grey below; the section after yours has a green line
  and a "NEXT ›" tag; clicking a marker goes there like its row. Opening: the scrollbar
  (track + knob) flies into the map — also from a project page; the Projects grid (no scrollbar) draws the map in top-down and the knob slides down
  from the top with the green behind it (on the flight the green grows as the knob lands). Picking an
  item glides knob + green together (0.85 s), then closes. Narrow screens: column narrows at ≤900 px, preview hidden at ≤640 px.
- **Page change:** bubble flood (340 realistic soap bubbles over a water wash) with `bubble-sound-transition.mp3` (first 2.3 s, 30 ms fade).
- **Sounds:** Web Audio, every effect at its own 15% (master untouched). Pops pick one of `bubble-pop1/2/3.mp3` at random.
- **Keyboard:** ↓ → Space forward, ↑ ← Shift+Space back, one stop at a time (ease-out, starts instantly).

**Home**
- **Hero:** photo, 36 soap bubbles floating up (round 36 behaviour restored in round 42: leaving the top → back in at the bottom,
  popped ones respawn after 1.4 s). Modelled on a real bubble photo: clear, crisp bright rim, soft sun hot spot + curved sky
  window, a baked rainbow film image that turns (`--filmImg`). Sizes scale with the window (`bubScale`). They dodge the cursor,
  bounce off each other, tear-open pop with sound. A very small bubble (≤ 0.42× the other's radius) meeting a big one has a 20%
  chance to stick to its surface and ride along for 7–18 s (max 2 riders per bubble; let go if the host pops);
  similar-sized ones (> 0.6×) have a 6% chance to join as a double bubble. Stationary sun with slowly turning rays.
  Scrolling swells the sun into a light leak (red/cyan ring circling the sun, glow spots orbiting and spreading, screen washing bright),
  peaking ~60% down the hero and clearing into About. Name `CIRILO` with soft cloud glow; hover parts it in a circle (r 30 × window scale).
  **Real build (Plan 4) replaces the smoke title:** `CIRILO` is centred in the hero as polished silver chrome, drawn on the GPU
  (`LiquidTitle` + `metalGL.ts`, WebGL2), after the owner's chrome-spheres reference (2026-10-26). The letters are baked once,
  letter by letter with 0.1 × letter-size spacing, into a float field (RG16F; 8-bit showed as ripples): r = outline (Gaussian
  σ 0.011 × width, so the letters are puffy and round, not boxy), g = tube profile (σ 0.02 × width, so there are no flat tops).
  The bake (~20 ms, `blurField`) runs once at load (twice only if the font wasn't ready) and after a resize settles. Each stroke is a round tube (normal strength 0.02 × width) whose normals mirror a small world: a
  lavender-grey sky with white cloud streaks, a bright haze on a thin dark horizon line, sandy ground with dark rocks; layered
  white highlights (pow 140 / 24 / 6), a contrast curve, sides a little darker as they turn away, thin dark edge line. No grid, not see-through (the earlier SVG version read as glass with a grid
  and lagged on hover). The pointer subtracts
  a round field with a slightly rippling edge, and the cursor stirs the liquid: a flow grid (~96 cells across) under
  the letters is pushed along the way the pointer moves (drag 0.5) and a little out from under it (0.06 R), within 2.6 R;
  cells pull on their neighbours (0.18) and spring back to rest under-damped (spring 0.045, damping 0.9), never further
  than 2.4 R (owner: "more playable and malleable… flowy"). The letters are read through that displacement, so dragging smears and stretches them like water, thin
  parts neck and pinch off by themselves, and on release it sloshes back with a wobble and settles exactly
  (`stepFlow` in `liquidModel.ts`; the gap shuts at 0.22 a frame). Owner, 2026-10-26: circles combining looked wrong,
  wanted how water moves. CIRILO itself is centred in the hero (the
  subtitle hangs below it); the view tilts a little toward the pointer; the
  title bobs (`floaty`). It only draws while the gap or tilt moves (~1 ms per draw); idle it never draws. Where WebGL is
  switched off (the owner's Firefox has `webgl.disabled`), `metalCPU.ts` draws the same look on a 2D canvas at 1×: after
  each bake the title at rest is shaded once with 2 × 2 samples per pixel (smooth edges and lines, in ~4 ms slices); while the
  liquid moves, that rest image is warped through the flow at full resolution and the gap cut in with a darkened lip (~5 ms a
  frame), over the box that changed; at rest everything it touched is copied back exactly. No tilt. Dev builds take `?nogl`
  in the address (before the `#`) to force this path. With no canvas at all
  the name is plain text with a chrome gradient. Subtitle centred under it. The title fades as it nears the top
  (`clamp((top − sy − 70) / (vh × 0.22), 0, 1)`). Calm: no gap, tilt or bob. Tuning: `env()` in `metalGL.ts`.
- **About** (pinned, 640vh; canvas `#aboutCv`, `drawAbout`): scroll-scrubbed build-up after justus-john.com's KI section, in Aero
  style: glass prompt types "What can Cirilo build with my data?" (autocomplete ghost + Tab accept) → token chips with ids →
  embedding grid → one column per token → self-attention arcs → feed-forward net (layer 01–12/12) → autoregressive: for each of
  5 cards a bead runs out, 3 candidates with odds show, the card writes itself (Data pipelines, Cloud warehouses, Security
  monitoring, Dashboards, Automation — placeholder copy in `ACARDS`). Plays backwards when scrolling up.
  **Real build (Plan 7, `docs/superpowers/plans/2026-12-17-about.md`, live):** `src/home/about/` —
  `About.tsx` pins a one-window stage (`.about-pin`, sticky) in the 640vh `#about`; `drawAbout.ts` paints a frame for the pin
  progress; `aboutModel.ts` holds the timeline and the six **step anchors** (Prompt 0.12, Tokens 0.235, Embedding 0.37,
  Self-attention 0.51, Feed-forward 0.675, Answers 1). The anchors are ↓/↑ keyboard stops (`aboutStepStops` in
  `src/shell/scroll.ts`) and a clickable step list down the left (a row of numbers along the bottom below 820 px). Copy in
  `src/content/about.ts`; the card lines are still placeholder copy for the owner to replace.
- (old About text removed) **Pipeline** (pinned; Ingest/Transform/Store/Serve; WMP-style player with bold icons; green rail reaching past
  Ingest and Serve; camera springs ~5% on stage change; real build: "Plan 8 (Pipeline)" below), **Say hi** (bubble letters; circular gap round the cursor (r 50 × window scale) with a soft,
  flowing spring; the crossing fish pushes the same way at its own size; readout), **Contact me** bubble that pops (with sound) before the page transition.
- **Aurora ribbons** (replaced the green wireframe spiral in round 42): 4 translucent Vista-style light ribbons (green, teal, sky
  blue) down the right 30vw of every page (`#spiral` canvas, `RIBBONS` + `drawSpirals`). Each snakes, twists through itself, has a
  glossy white edge and a soft glow (drawn with 'lighter'), plus a faint teal outline so it shows on pale sections. Slow drift plus a
  scroll boost; they scroll by at 0.3× page speed, but hold completely still once you reach Say hi. The spiral-bubble geyser (rounds 37–41) was removed entirely.

**Projects**
- 3 × 3 glossy tiles (Aero gloss cap, rim, title card), straight endless grid, scroll or drag only; tiles float gently.
- Resting 1 s on a tile: a white vignette gathers into a spotlight (hole hidden under the tile); hovered tile leans toward the cursor.
- Hint bubble "Scroll or drag in any direction. Click a project to open it!" pops when clicked (back next visit).
- Tile click grows into a full-screen project view (`#/projects/<slug>`): starts rounded and glossy with its title card, then full-bleed.
  Closing shrinks it back with the corners, gloss, rim, shadow and title card fading back in, landing on the tile.
- Close bubble buds off the menu button (gooey metaball split), merges back if the menu is opened, pops with sound when clicked.
  What the project view should contain is still open (user will describe).

**Contact**
- Links (email, GitHub, LinkedIn, résumé notice) + Aero audio visualizer (placeholder synth loop).
- **Real build (Plan 6, `docs/superpowers/plans/2026-10-30-contact.md`):** `src/pages/Contact.tsx` (`#contactTop`, letter
  rise 40 ms apart, link bars, `ResumeTip` portal pill, 2.6 s, `role="status"`) and `src/contact/Listen.tsx` (`#listen`,
  registered with `layout` for the ↓ stop). The synth (`synth.ts`, v44 chords, 0.25 s steps, 0.3 s look-ahead on a 60 ms
  timer, gain 0.18) plays through sfx.ts's one AudioContext (`withAudioContext`) into an analyser (fftSize 256, smoothing
  0.82); the canvas draws in one frame task only while `#listen` is in view. Music stops on leaving Contact (unmount) and
  pauses while the tab is hidden. Numbers in `vizModel.ts`. Narrow screens (≤ 900 px): one column; soundtrack head at 14vh.

## Next / open
- Remaining plans, in order:
  - ~~**Say hi:** port without the readout or hint.~~ Built: "Plan 9 (Say hi)" below.
  - ~~**Projects:** the sideways grid agreed on 2026-10-30 plus the project view.~~ Built: "Plan 10 (Projects)" below. Still
    open: the real aquarium video and what the project view holds.

  Then: HUD interaction plus the v3 data source (owner, 2026-12-17: later; "v3" was never defined, the HUD shows sample
  data from `src/content/hud.ts`). Firefox recording also later.
- The mockup (`scripts/preview.sh`, v44) is still the reference for polish; keep it.
- Leftovers outside git that can be deleted by hand (commands in `CHANGES.md`):
  - old mockup sessions;
  - rounds v9–v43;
  - `dist/`.

  The assistant was not allowed to delete them.

## Known issues (fix later)
- **Owner's Firefox (WebGL off), reported 2026-10-30:** the bubbles still glitch, and the HUD looks paused for ~2 s after it
  loads.
  - What was measured: a real Firefox window ran the hero at a steady 60 fps (before the last fix) with no slow frames
    through the HUD boot.
  - What was fixed: bubbles jumped 22–32 px in one frame, now eased (2 px a frame push, riders ease on); HUD widgets
    stood still from their draw-in until the 6 s boot ended, and now idle as soon as they are drawn (`f5d82ad`).
  - Not confirmed after `f5d82ad`: the last measurement was throttled in a background window.
  - **Re-measured 2026-10-30 after `f5d82ad`, not reproduced.** Foreground Firefox 159 on the owner's Mac (M3, built-in
    60 Hz display), dev server, temp profile with the owner's two non-default prefs (`webgl.disabled` and
    `privacy.fingerprintingProtection`, read from their profile): hero 60 fps (p95 16.7 ms), bubbles median 1 px / max 3 px
    a frame, no jumps over 6 px after the first 0.25 s; HUD boot 60 fps, screen changing every ~0.2 s from arrival to idle
    (one ~0.2 s near-still moment at 2.5 s); reload with the HUD in view: boot starts ~0.5 s after load. Screenshots look
    normal with fingerprinting protection on. To make Firefox frontmost: `osascript` "set frontmost of (first process whose
    unix id is <pid>)"; `--new-instance` with `-width/-height`, ↓ key to land on the HUD.
  - Next: the owner's screen recording (what "glitch" looks like, which page/scroll path, Firefox zoom level, extensions).
    Measure in a foreground Firefox via WebDriver BiDi: launch it with
    `--remote-debugging-port 9333`, a temp profile with `user_pref("webgl.disabled", true)` and
    `user_pref("remote.active-protocols", 2)`, connect to `ws://127.0.0.1:9333/session`, then use `script.evaluate`.
    Record bubble positions and frame gaps per frame.
- **Safari:** check that the first pop has sound (the AudioContext is created just after the first click).
- **WebGL-off title cost:** ~5 ms a frame here, 8.8 ms on a slower machine (budget 8): confirm on the owner's machine.

## How the user works
- Gives feedback in long voice-typed messages plus many screenshots; wants exact visual matches to references; iterates page by page.
- Each change goes in a new round file; earlier rounds kept as fallbacks.
- When asked to "tweak" something, say exactly what changed with the old values so it can be rolled back.
- Likes being told what was and wasn't verified. The browser pane only renders ~1 frame per screenshot, so animations are checked by
  freezing them (Web Animations `currentTime`) or reading values, not by watching.

## Carry into Plan 2 (from the Plan 1 final review)
- Add `html.calm` CSS rules (+ a `prefers-reduced-motion` fallback before JS) in the first plan that adds motion.
- The body ResizeObserver re-measures but doesn't notify `onResize`; the scrollbar/canvases need a layout-change signal.
- Resize settle is 200 ms in code vs 150 ms in performance-rules.md: pick one.
- Route-change scroll reset lives in `Shell`; the bubble page transition must own it (reset once the flood covers the screen).
- Hash routing: section glides / keyboard stops / menu must scroll by `layout.box(id).top`, never `#id` anchors.
- Projects: keep the grid mounted with the project view as an overlay (nested route + Outlet) before the open/close animation.
- Frame loop: pass `dt` to `write`; consider an `active()` gate; read `isCalm()` in frame tasks, `useCalm()` only for render.
- Tests: shared `afterEach` resetting all engine modules; jsdom stubs for ResizeObserver/matchMedia when Motion/Recharts arrive.
- Sounds: pre-warm the AudioContext on first pointerdown (mockup did) so early pops don't queue.

## Carry into later plans (from Plan 2 reviews)
- `html.sbar-morph` hides the scrollbar with opacity (not `hidden`) so the menu flight can read its rect.
- When the project view lands (Plan 7), the scrollbar's scroll source (docH, sy, scrollTo) must become pluggable so it tracks the
  project view's own scroll, like the mockup's `pfScrolling`.

## Next batch (owner's list, 2026-10-23) — decisions so far
- References: `new-refs/` (git-ignored, 229 MB): `fui-dash/` (dark sci-fi HUD boot-up frames), `ml-graphic/` (justus-john.com
  ML walkthrough frames), `pics/` (backgrounds, metallic-render, play-buttons, screen-overlay, aqua lamps, aerolog layout
  marked in red, nav-bar = scrollbar style, fonts sheets). Look at `new-refs/` before `refs/`.
- New HUD section: Frutiger Aero take on the fui-dash HUD over a recreation of `pics/background2.jpg`; look first, then
  interactive. Data is SAMPLE data for now (it will link to a future "v3" data source later).
- Contact "Let's talk": a little Aero soundtrack — no specific track yet; use a simple looping synth placeholder.
- Fonts (2026-12-17): the owner supplied the real faces, self-hosted from `src/assets/fonts/`: 02.10 by Fenotype →
  `font-wide` (menu titles, HUD title, badge and big panel tabs) and Bicrode by Uncarving → `font-heavy` (map labels).
  02.10 has no `:` `/` `_` `-`, so Audiowide stays in the `font-wide` stack to fill those in. 02.10 is about twice as
  wide as Audiowide, so menu titles size by width on narrow screens, phones hide the menu's small row labels, the HUD
  badge is 30px on one line and the phone HUD title shrinks with the screen. Licences: Bicrode's download says
  "Personal Use Only"; 02.10's file is flagged restricted-embedding. Tailwind 4 only emits a theme variable once a
  `font-wide`/`font-heavy` utility is used.
- Plan 3 (quick fixes) done on local branch `build/quick-fixes`. Say hi port must leave out the readout and the "move the
  cursor" hint (mockup only). Next: Hero (centred liquid-metal title).
- Suggested split: quick fixes (menu line/labels/one-piece map bar, Say hi readout, Projects nav click, project view →
  map morph, scrollbar per nav-bar.jpg) → Hero (centred liquid-metal title) → HUD section → About (ML graphic with step
  anchors) + Pipeline (5-button WMP bar) → Projects (aqua-lamp background with fish, left/right only, screen overlay,
  aerolog layout) → Contact (soundtrack).

## Carry into Plan 3 (Hero), from the Plan 2 final review
- Hero frame tasks return early when `pageHidden()` (covered || menuCovering); read `isCalm()` in tasks, `useCalm()` only for render;
  run only while the hero is on screen.
- The shared loop never idles (the Scrollbar task is always on): consider an `active()` gate / skip unchanged scrollbar draws
  before adding more always-on work.
- The hero section keeps `id="hero"` registered with `layout` (keyboard stops, nudge, menu jump and page map read it).
- Reuse the `wipeBubble` sprite recipe in `src/shell/wipe.ts` for canvas bubbles (DPR ≤ 1.5).
- JS is ~109 kB gzip after Plan 2 (mostly Motion): lazy-load heavy hero assets.
- Open small edges: menu opened mid-flood picks against the shown page; `aria-current` follows the shown page while the pill
  follows the target for ~0.4 s; "Projects" from `/projects/:slug` only glides the map (revisit in Plan 7);
  touch-swipe under the open menu isn't locked (mockup same).

## Plan 4 (Hero) — decisions and carry-forwards
- Built as `src/home/hero/`: `Hero.tsx` puts `#heroBg` (photo `grass_shore_blue_waves`, center 40% / cover), `HeroLight`
  (fixed canvas, z 6), `HeroBubbles` (`#bubbleZone`, bubbles z 5) and `LiquidTitle` (z 6, last, so above the light) inside
  `<section id="hero">`. Ribbons (`src/shell/Ribbons.tsx`, z 1) mount in `Shell` on every page.
- `#hero` is exactly `height: 100vh` (HeroLight's backing height is `layout.box('hero').h`). It has `overflow: hidden` but no
  `contain`: containment would make `#hero` the containing block of the fixed light canvas and clip the leak out of About.
- `#hero.off` while out of view pauses the bubble film spin. Accepted trade-off: SVG goo + specular filters on the one title SVG.
- Open: `#heroBg` has the mockup's `inset: -6vh 0 0 0` / `will-change` but no parallax yet (mockup moved it
  `translateY(min(sy, vh) × 0.35) scale(1.08)`); the owner's "sky graphic in hero" note; title rects (gap, fade) are cached at
  mount, on resize and on layout changes, so a late font swap that only moves the subtitle can leave them a few px off; minor
  review items are in `.superpowers/sdd/2026-10-23-hero/progress.md`.

## Plan 5 (HUD) — decisions and carry-forwards
- `src/home/hud/`: the Systems section (`#hud`, menu row "Systems"), right after the hero. A Frutiger Aero take on
  `new-refs/fui-dash/` over a recreation of `background2.jpg` (`HudScene`). ≥ 1024 px: one window tall, a fixed 1440 × 900
  frame scaled to fit (`--hud-scale`); below: one column of panels in reading order.
- **v3 data hook:** every number, label and series comes from `src/content/hud.ts` (SAMPLE data, typed `HudData`). The v3
  source replaces that one export; panels never hard-code data. The two ticking LOOKUP numbers (rows `TICK_ROWS` in
  `boot.ts`) are simulated idle motion around the data value, to be replaced by live updates.
- **Lazy chunk:** Home keeps the `<section id="hud">` and its sr-only h2, and lazy-loads `Hud` (its own ~14 kB gzip chunk).
  The chunk is fetched on `requestIdleCallback` after first paint (1.5 s timeout fallback in Safari) and mounted (in a
  transition) once an IntersectionObserver sees the section within one screen (`rootMargin: 100% 0px`); until then a
  `.hud-placeholder` (one window; 3800 px below 1024 px, the single column's measured height). A chunk that fails to
  load (stale hash after a redeploy) leaves the placeholder via `HudBoundary`; the rest of Home stays. Measured: no long task from the mount, even at 4× CPU throttle.
- **Boot** (`boot.ts` pure timeline, `useBoot.ts` clock): 6 s, starts at ≥ 40% in view (of the section or the window, whichever
  is shorter), freezes off-screen or when the page is covered, resumes on return. Leaving Home unmounts the HUD, so coming back to
  Home replays the boot from the start (scrolling away and back within Home only pauses it).
  Order (ms): grid 0, bottom rule 0, title types 200, badge 400, left titles 500, ring 600, panel frames 900→2400 (120 apart,
  capped at 2400), table rows 1400→3400 (numbers count up, code lines type), globe 1800, bars 2200, wave 2400, network 3600,
  scatter 3800. One frame task writes `--p` / text / widget `setT` only on change; React renders at t = 0 and at the end.
  DOM hooks: `data-boot` (panels and timed parts), `data-row`, `data-type`, `data-count`, `data-tick`. CSS draws the parts in
  only while `.hud.is-booting`. Panel glass is its own layer (`.panel-glass`) so a frame can draw in while its title types.
- **Idle** (same task, in view and not calm; each widget starts its idle motion the moment its own draw-in ends, e.g. the
  rings at 2.4 s, so nothing stands still like a picture until the 6 s boot is over): rings 0.02 rad/s outer (alternating, faster inwards), globe 0.15 rad/s, wave,
  scatter twinkle, scope/sector sweeps, orbits, two ticking numbers. ~0.8 ms script per frame (≤ 2.2 ms at 4× throttle).
  `#hud.off` out of view pauses the scene's CSS animations. Calm: end state at once, no idle motion; calm switched on
  mid-boot jumps everything to the end; after the boot it puts the ticked numbers back. `aria-busy` on the HUD while booting.
- **Firefox** (the owner's browser, WebGL off): it re-blurs every `backdrop-filter` panel whenever anything behind it moves
  (the boot ran at ~17 fps). In Firefox only (`@supports (-moz-appearance: none)`, scoped to `.hud`): panels are frosted white
  without the live blur, the scene's ribbons and rings stay still, and each widget is its own layer (`will-change`). Chrome and
  Safari keep the real glass and the drifting scene. Measure Firefox with WebDriver BiDi (`--remote-debugging-port`, a temp
  profile with `webgl.disabled`); numbers in `docs/notes/performance-rules.md`.

## Plan 7 (About) — decisions and carry-forwards
- **Step anchors** (owner's "ML/AI graphic with step anchors"): each of the six steps is a keyboard stop and an entry in the
  step list (`nav[aria-label="About steps"]`, `aria-current="step"` on the one you are in). A mouse click on an entry blurs it
  so ↓/↑ keep walking the steps. The list's state is written only when the step changes.
- **Timeline, adjusted from v44** so no step fades before the one before it has finished: typing 0–0.11, tokens 0.13–0.25,
  embedding 0.24–0.40, self-attention 0.38–0.55, feed-forward 0.54–0.71, answers 0.70–1 (0.06 a card). The prompt box is
  there from the start (v44 faded it in over the first 3%), so you arrive at a box with a blinking caret.
- **Calm:** the canvas shows the end state of the step you are in (`calmProgress`), so it changes in whole steps; no caret blink.
- **Drawing:** one frame task, only while `#about` is in view and the page isn't covered, and only when the progress moved
  (before the question is accepted, also on each caret blink). ~0.2–0.4 ms script per draw at 1024 × 768, DPR 1.5.
  No canvas context → the step list and the sr-only text still work.
- **Layers:** `.about-pin` is z 2, above the aurora ribbons (z 1); the section's gradient stays below them.
- **Narrow (< 820 px):** diagram centred, candidates hidden, cards centred, the eyebrow at 86 px under the top bar and the
  prompt box at ≥ 118 px; long card lines wrap onto a second row rather than being squeezed.
- **Screen readers:** sr-only h2 "About", the question and the five answers as a list; the canvas is `aria-hidden`.
- **Checking it in the browser pane:** when the pane is hidden, frames arrive late, so the step list can look one step behind
  in a screenshot (its 0.3 s colour fade shows mid-change). Read `aria-current` after a frame instead.

## Plan 8 (Pipeline) — decisions and carry-forwards
- **Where:** `src/home/pipeline/` (`Pipeline.tsx`, `pipelineModel.ts`, `drawPipeline.ts`), copy in `src/content/pipeline.ts`,
  plan `docs/superpowers/plans/2026-12-17-pipeline.md`. Section `#pipeline`, 420vh: a sticky sky layer (z 0, below the
  ribbons) and a sticky stage (z 2): text on the left third, the picture on the right two thirds, the player bar under both.
- **Every control moves the page.** The four stages are scroll positions (`pipelineStageStops`, the same as the ↓/↑ stops), so
  the bar, the keys, the scrollbar and the menu always agree. Stopped between two stages, the shell's nudge glides to the
  closer one (`nudgeTarget`), as in v44.
- **The five buttons** (owner asked for the five in `new-refs/pics/play-buttons.jpg`; the mapping is mine, easy to change):
  Play/Pause (big; rests 3 s on each stage, glides on, stops at Serve; from Serve it starts again at Ingest) · Stop (back to
  Ingest) · Previous stage (|◀) · Rewind (◀◀) and Fast forward (▶▶): a click steps a stage, held ≥ 0.28 s they scrub (a
  stage per 0.9 s), and letting go settles on the nearest stage.
- **Plays by itself once per visit** (v44): pinned and not scrolled for 0.28 s → Play. Never in calm. A wheel, touch, key or
  click outside the bar stops it; a navigation key also drops playing's glide, so ↓ steps from where you are. Leaving the
  section re-arms it.
- **The rail** is a `role="slider"` (0–3, value text = stage name; ←/→/↑/↓ step, Home/End). Drag the knob (it glows), or
  click the rail to glide to the nearest stage. The green fill is out of the layout flow on purpose: its px width once
  widened the phone bar past the screen.
- **Camera:** springs after the scroll (`springStep`, ~5% overshoot on a 1.2 s glide, settles ~1.4 s later); calm follows
  exactly. Draws only when the camera moved; ~0.2 ms per draw at 683 × 650, DPR 1.5.
- **Screen readers:** sr-only h2 "Pipeline" and the four stages (name, line, tools); the visible text and canvas are
  `aria-hidden`; the bar is a labelled group.
- **Narrow (< 820 px):** text on top (88 px under the top bar), the picture, then the bar with its buttons above the rail;
  fixed-size parts of the picture scale with `pictureScale` (≥ 0.5). Checked at 375, 320 and 768 wide.

## Plan 9 (Say hi) — decisions and carry-forwards
- **Where:** `src/home/sayhi/` (`SayHi.tsx`, `sayHiModel.ts`, `drawSayHi.ts`), copy in `src/content/sayHi.ts` (the hello
  line is a placeholder), the pop in `src/shell/popBubble.ts` (reusable for any bubbly button), plan
  `docs/superpowers/plans/2026-12-17-say-hi.md`. Section `#talk`, 250vh: a sticky sky (z 0, below the ribbons, which already
  hold still here) and a sticky stage (z 2). No readout, no "move the cursor" hint (owner).
- **Timeline** T = (scroll + window − top) / height: bubbles gather over T 0–0.42 (each waits up to 0.35 of it); the fish's
  goal crosses over T 0.44–0.98 and it glides after it (0.032 a frame), so scrolling back turns it round.
- **Words** are sampled from Fredoka 500 on an offscreen canvas (min(W / 3.6, H / 2) px, at 44% height), every 8 px on wide
  screens and down to 4 px on phones (`sampleStep`) so the small phone words stay full; bubbles shrink with the grid.
  Seeded (`hashRnd`, now in `engine/math.ts`), so a rebuild on resize or once the font loads looks the same.
- **Parting** is v44's `partOffset` on capsules: the cursor (r 50 × vscale) and the fish's whole body (r 32 × its size, the
  same push); each formed bubble springs toward its push (0.05 / 0.89). Calm: straight there, no bounce.
- **Sky:** v44 used a window-fixed background, so its colour meets Pipeline's without a seam. A fixed background repaints on
  every scroll, so the sticky sky's gradient layer is moved by its own offset in the window instead (a transform).
- **Contact me** is a real link to `#/contact` (new tab works); a plain click pops it (`popBubble`: pop sound, mist ring, 22
  droplets on the frame loop; calm: sound only) and navigates 150 ms later (calm: at once) through the usual page flood.
- **Cost:** 1,100–1,800 bubbles; ~1–1.7 ms per frame at desktop sizes, < 1 ms on tablet and phone. Draws every frame while
  in view (calm: only when the pointer, the size or calm changes).
- **Screen readers:** sr-only h2 "Say hi" (`talk-title`) and the hello line; the canvas and the visible line are hidden.
  Checked at 1211 × 908, 1024 × 768, 768 × 1024 and 375 × 812.

## Plan 10 (Projects) — decisions and carry-forwards
- **Where:** `src/projects/` (`Wall.tsx`, `wallModel.ts`, `tank.ts`, `tile.ts`, `fly.ts`, `ProjectView.tsx`), the state
  machine in `src/pages/Projects.tsx`, all copy in `src/content/projects.ts`, plan
  `docs/superpowers/plans/2026-12-17-projects.md`.
- **One route, `projects/:slug?`,** so the wall stays mounted under an open project. The page is a small state machine
  (`growing` → `open` → `closing`) that follows the URL: a click, Back, Forward and a typed address all take the same path.
  An unknown slug redirects to the wall. No page flood between the wall and a project (they count as one page).
- **Tank:** drawn in code (`tank.ts`), because the mockup's `tank.jpg` is the owner's reference picture, which stays off the
  public site. Every piece (sand, light, rays, plants, fish) is painted once on its own small canvas and then only moved with
  transforms. Keep it that way: the first version repainted one full-window canvas per frame and ran at 18 fps in the owner's
  Firefox (they reported it as "laggy and slow"); now 60. Numbers in `docs/notes/performance-rules.md`. Set
  `projectsTankVideo` to a file name in `public/media/` and a looping video takes its place, with only the rays and glass over it.
- **Tiles** are made and moved by one frame task, never by React. About 3 columns show on a laptop, 1.4 on a phone; 40 px are
  kept free under the last row for the hint bubble (`HINT_ROOM`).
- **Flights** (`fly.ts`): opening and closing both resize a separate `.tile.fly` frame each frame (550 / 680 ms), never scale
  it, so the photo isn't squashed and the dots keep their size. Closing aims at the tile's live place.
- **The project view scrolls the window** in normal flow over the fixed wall, so the site's own scrollbar works unchanged. The
  wall is `inert` while covered and goes to sleep 700 ms later. Side panels: two columns from 1340 px, one from 820 px
  (with a clear strip on the right for the close bubble), stacked below that.
- **Top bar over photos:** the bar, the menu button and the close bubble get milkier glass while a project is open
  (`:root:has(.pv:not(.closing))`), because their ink text vanished on dark banners.
- **Close bubble** (`CloseBubble.tsx`, `bud.ts`): v44's `gooRun`, two blobs under an SVG goo filter (`#pvGoo`) that plays for
  720 ms and is then swapped for the real button. One position (0 inside the menu button, 1 out) moves either way, so the menu can
  open or close at any moment. The blob fills out sooner than in v44 so the neck shows.
- **Cursor:** an item that goes inert lets go of the frame at once (`alive` in `cursorTarget.ts`).
- **Page changes:** `PageTransition` compares path as well as key. Every hand-typed address has the router key `"default"`, so
  going from one to another used to change the URL but not the page.
- Checked at 1440 × 900, 1024 × 768, 768 × 1024 and 375 × 812, in calm mode, and timed in a real Firefox window (WebGL off and
  on). Not checked: frame rates in real Chrome and Safari, and a real touch screen.

## Gotchas found along the way
- The Browser pane runs at 2–3 fps while hidden. Anything that eases per frame (tiles growing back after a drag, the
  spotlight) looks stuck in a screenshot, so wait longer. And don't judge speed there at all: its canvases are painted by the
  GPU, the owner's Firefox paints them on the CPU. Time new work in a real Firefox window (recipe under "Known issues").
- Testing in the browser: a console `import('/webfolio/src/…')` can load a *second copy* of a module when the app's copy
  carries a `?t=` from hot reload (check `performance.getEntriesByType('resource')`). A second `scroll.ts` then fights the
  real one. Drive the page through the DOM, or reload first. And the Home nudge (240 ms after scrolling stops between
  sections) moves a test's `scrollTo`; turn calm on (M) to hold a position.
- SVG ids `gooA`/`gooB` belong to the player-button filters in the mockup; its close-bubble split uses `blobA`/`blobB` + `blobGoo` (the site: `#pvGoo`).
- `.cta` and `.wall-hint` are centred with `translateX(-50%)`; their pop animation (`ctaPop`) keeps that transform.
- `sm.cols` (smoke grid) is a number; letter spans for the name fade-in are `sm.spans`.
- Hidden pages measure 0 high; canvases sized while hidden are re-sized on first visit (`relayout`).
- `vscale()` = min(vw/1440, vh/900) clamped 0.4–1.3: the cursor gaps and bubble sizes follow it.
- Resizing: `liveResize` runs each frame while the window changes (all canvases re-sized, pipeline/tiles/Say hi rebuilt with seeded
  randoms so nothing jumps); `onResize` does the full rebuild 200 ms after it stops (smoke title shows as plain DOM text meanwhile).
- Hero bubble rendering (round 40, for lag): each `.rb` is a fixed full-size element on its own layer (`will-change`; no
  `contain: paint` since 2026-10-30 — in Firefox it made every bubble re-rasterise each frame as its film turned); growth is a transform scale (`s.r / s.full`), never a width change. Bumps push
  overlapping bubbles apart by at most 2 px a frame, and a bubble that sticks eases onto its host's surface (0.15 a
  frame): the owner saw 22–32 px one-frame jumps as glitches (2026-10-30). No mask except while popping (`.popping`), no
  blend modes; the rainbow film + swirls are baked once into `--filmImg` (a blob image) that the `::before` turns.
- Cursor lock-on (`pickTarget`): item under the pointer, else keep the locked item while within 26px of it, else any clickable
  within ~18px (16 sample points). A real click while locked on but just outside the item is forwarded to it (capture listener).
- Project close (`closeFull`): a separate `.tile.fly` frame (same gloss/rim/title card as tiles) starts over the big image and is
  resized (left/top/width/height, never scaled) for 680 ms toward the tile's live rect; the page fades, the real tile is hidden
  until the frame lands, then the frame fades out over it.
- Map fills are always "everything above a line" (`fillLine`), which is what lets the knob and the green move as one.

## Round log (newest first, one line each)
- Plan 10 (build): Projects — the sideways wall over a drawn aquarium, tiles that grow into a placeholder project page and shrink back.
- Plan 6 (build): Contact — Let's talk + link bars + résumé tip; soundtrack screen with visualizer and synth on the shared AudioContext. Projects grid decisions recorded.
- 2026-10-30: Firefox follow-ups (bubbles no `contain`, HUD no live blur in Firefox, sharp CPU title, widgets idle once drawn, eased bubble bumps); unused images removed; `CHANGES.md` added; everything merged into local `main`. Firefox glitches marked fix-later.
- Plan 5 (build): Systems HUD on Home — panels, glossy widgets, 6 s boot-up + idle motion, lazy chunk.
- Plan 3 (build): cursor own-ground rule, nav-bar.jpg scrollbar, menu labels/fonts/no seam, one-piece page map — 190 tests.
- Plan 2 (build): shell & navigation on `build/shell` — 163 tests; Motion 14.0.0; every task reviewed + final review.
- 44: ribbons follow scroll again (0.3×) but freeze in Say hi; project close = resized fly frame (no squash/re-crop); About replaced
  with the token → attention → network → answer-cards build-up (640vh, was 220vh with placeholder paragraphs).
- 43: hero bubbles rise 0.6–1.3 (was 0.35–0.9), sizes 34 + rand^1.25·180 px (was 26 + rand²·210, mostly small); ribbons no longer
  move with scroll except in Say hi; section glides 950 + d·0.75 ms (was 650 + d·0.6), keys min(1450, 780 + d·0.26) (was min(1000,
  520 + d·0.18)); fish follow 0.032 (was 0.06) over T 0.44–0.98 (was 0.5–0.98); smooth project close; cursor lock-on reach + click forwarding.
- 42: spiral geyser removed entirely; original floating hero bubbles back (36; round 36 had 42), keeping the round 40/41 speed-ups;
  green spiral → aurora light ribbons, now on every page including Projects.
- 41: more lag cuts (user is on Firefox): sun/bokeh canvas no `mix-blend-mode:screen`, 0.6x resolution (was DPR), every other frame
  when not scrolling; nav bar + menu button lose `backdrop-filter` (frost via inset shadow instead); hidden smoke-source title
  `visibility:hidden`; geyser canvas is the spiral strip only (26vw, was full screen); HERO_MAX 32→24, moving 18→14; `?fps` meter.
- 40: lag fix: hero bubbles fixed-size + scale growth, mask only while popping, screen blend + 2 masked film layers → 1 baked film
  image (normal blend, opacity .85, 14 s turn); HERO_MAX 48→32, moving 28→18; self-pops throw 6 droplets.
- 39: geyser 24→4/s; speeds about two levels slower (1050/760/480/260/110/70 → 560/420/260/150/80/55 px/s); hero bubbles ride the
  spiral as colliding DOM bubbles, then follow up-and-around paths (left over the top / right curl), bigger (r 25–120, was ≤110 grown
  from spiral size); canvas spray removed; floaters live 8–16 s (was 18–38); HERO_MAX 38→48 with 28 moving.
- 38: hero bubbles now only come from the spiral (no own spawning/respawn; 16 seeded at load); geyser 9→24/s, bubbles r 6–20→10–40,
  speed by section (was a flat 360–480 px/s); breakaways become DOM hero bubbles with a launch arc + grow + slow float; spray arcs too.
- 37: name hover ✦ → circle, r 30×vscale (was ~68px, shoulder .65→.5, spread 1.5→1.2, reach 5→4); Say hi r 50×vscale (was 50);
  less white bubbles (hot spot .95/.55/.16→.9/.42/.08, window .34→.17, low crescent .3→.2, film clear centre 34%→42%, swirls .5→.36,
  transition window .85/.3→.55/.16); spiral geyser; live resize (no stretched canvases, DPR follows zoom, bubbles scale with window).
- 36: bubbles: star glints removed (hero + transition sprite) → soft blooming hot spots; iridescence stronger (`::before` film opacity .8
  was .65, reaches further in, 11 s turn was 9 s; new `::after` oil-slick swirls, opacity .5, 26 s reverse turn). Physics: small bubbles
  stick to big ones (STICK_SMALL 0.42, chance 0.2, MAX_RIDERS 2), similar sizes pair up (PAIR_CHANCE 0.06), bounce impulse 1.25 (was 0.8).
- 35: hero + transition bubbles restyled after a real bubble photo (crisp rim, sky reflections, star glints, film opacity .65 was .9);
  Say hi cursor gap r 50 (was 100); fish uses the same push strength (s 1.6, was 1) at its own size.
- 34: closing/opening project view carries the tile's title card too (lands within ~3px of the tile); Say hi gap r 100, spring
  0.05/0.89 (was r 66, 0.1/0.8); brighter glowing bubble rims; dimmer name glow (halo .7/.45/.25, was .95/.8/.55); preview script always serves newest.
- 33: map green retracts with the knob as one bar; project view rounded+glossy grow/shrink; hint pops; project-view custom scrollbar;
  résumé removed from menu footer; Say hi r 66; lag pass (skip hidden drawing, bokeh canvas off when empty, hero animations pause off screen).
- 32: instant-start keyboard glides; bokeh circles orbit and turn with scroll; new subtitle; `scripts/preview.sh`.
- 31: real name/links/email, résumé notice; 0.85 s explicit menu-slider glide.
- 30: knob-only cursor frame on the pipeline bar; first menu glide; rotating sun rays; Projects hint wording + bubble.
- 29: scrollbar fill fix; close bubble = clear glass + hover glow; stronger tile lean; Projects map top-down reveal; sun light-leak on scroll.
- 28: light close bubble, visible goo merge, staggered menu exit, Contact me pop, map rebuilt after page jumps.
- 27: green map, fills follow the path across pages, YOU clamp, 15% sounds, 2.3 s transition sound.
- 26: real pop sounds; scroll-only Projects; reverse merge; silver knob + green-fill scrollbar; per-segment map morph.
- 25: round-23 scrollbar restored + morph into map; gooey split/merge; floating tiles; spotlight under tile; Contact me bubble; name warp fix.
- 24: page map + YOU, close bubble buds off menu button, vignette spotlight, bolder player icons, cursor frames on player controls.
- 23: keyboard navigation; bouncy pipeline camera.
- 22: realistic bubble transition; lag fix after transitions; canvas-based name fade-in.
- 21: menu with two-pane transition, cursor frames, 3 × 3 glossy project grid, scrollbar green only while held.
- 1–20: hero, bubbles, cursor, spiral, About, Pipeline, Say hi, pages/router, bubble transition, calm mode (see older round files).
