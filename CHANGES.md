# Changes — done and still to do

Last updated 2026-12-17. Live at https://saymyrilo.github.io/webfolio/: every push to `main` deploys.
Detailed notes live in `handoff/HANDOFF.md` (behaviour and decisions), `docs/notes/performance-rules.md` (speed
numbers) and `docs/superpowers/plans/` (one plan per stage).

## Done

### Plan 1: foundation and deploy
- Vite + React + TypeScript + Tailwind project, tests (Vitest), lint (oxlint), GitHub Pages workflow (not run: no pushing).
- Shared engine: one animation loop, layout store, calm (reduced-motion) mode, sounds, canvas helpers.

### Plan 2: shell and navigation
- Jelly nav pill, menu with two closing panes and the page map, cursor frames with lock-on and click forwarding,
  custom scrollbar, bubble page transition with sound, keyboard section stops.

### Plan 3: quick fixes
- Cursor follows what's really under the pointer (the Projects nav click).
- Scrollbar in the style of `nav-bar.jpg` (blue capsule, grey track, arrow buttons).
- Menu: no seam line, plain labels ("Menu", "Home", …), titles in 02.10 by Fenotype (was the Audiowide stand-in).
- Page map: one continuous bar, green progress up to the blue knob, clickable section markers with a NEXT tag,
  Bicrode labels (was the Racing Sans One stand-in); the scrollbar morphs into it, also from a project page.

### Plan 4: the hero
- Floating soap bubbles that dodge the cursor, bump, stick and pop with sound.
- Sun with turning rays that swells into a light leak as you scroll, clearing into the next section.
- Aurora ribbons down the right of every page.
- **Title:** CIRILO centred, as round polished chrome after your chrome-spheres reference.
  - Drawn on the GPU, or on the CPU when WebGL is switched off (your Firefox).
  - The cursor stirs it like liquid: it smears, splits into drops and settles back exactly.

### Plan 5: the Systems HUD (new Home section after the hero)
- A Frutiger Aero take on the `new-refs/fui-dash` HUD over a recreation of `background2.jpg`:
  - glass panels and tables;
  - glossy rings, globe, charts, waveform, network and scatter;
  - the reference's 6 s boot-up, then idle motion.
- All numbers are SAMPLE data from `src/content/hud.ts`, the one place the future v3 data plugs in.
- Loads as its own small chunk; menu, page map and keyboard stops include it.

### Speed (latency, loading, lag)
- No freeze at start-up: the hero moves from the first frame, and heavy one-time work runs in small slices.
- First click answers in ~1 ms (the sound system starts one frame later).
- Firefox fixes:
  - bubbles no longer re-render every frame;
  - the HUD panels skip the live blur in Firefox;
  - the WebGL-off title stays sharp while moving;
  - the HUD's graphics move on as soon as they're drawn;
  - bubbles ease apart instead of jumping.
- `scripts/perf-check.mjs` measures it all; numbers are in `docs/notes/performance-rules.md`.

### Plan 6: Contact (built from the v44 mockup)
- **"Let's talk."** with letters rising in, the placeholder line about roles, and four glass link bars: Email, GitHub,
  LinkedIn, and Résumé, which shows the "not uploaded yet" bubble (also read out to screen readers).
- **"A little Aero soundtrack"**: a ring of 64 glowing spokes around a glossy orb that react to the music, bubbles rising
  on strong beats, and a Play/Pause button for the soft synth loop made in the browser (placeholder until you pick a track).
- The music stops when you leave Contact and pauses when you switch tabs; calm mode keeps the ring flat.
- Phones: one column, and the soundtrack heading clears the top bar.

### Plan 7: About (built from the v44 mockup)
- A pinned scene you scroll through, like justus-john.com's KI section in Aero glass: the question "What can Cirilo
  build with my data?" types itself with an autocomplete ghost → token chips with their ids → an embedding grid → one
  column per token → self-attention arcs → a feed-forward network (layer 01–12/12) → five answer cards that write
  themselves, each picked from three candidates with odds. Scrolling up plays it backwards.
- **Step anchors:** Prompt, Tokens, Embedding, Self-attention, Feed-forward, Answers. ↓/↑ stop at each one, and the step
  list on the left (a row of numbers along the bottom on phones) shows where you are; click one to glide there.
- Calm mode shows each step's finished picture. Screen readers get the question and the five answers as text.
- The card lines are placeholder copy: change them in `src/content/about.ts`.

### Plan 8: Pipeline (built from the v44 mockup, branch `build/pipeline`)
- A pinned scene: Ingest, Transform, Store and Serve on the left, and on the right bubbles of data that pour into a tank,
  sort into lanes, settle onto table shelves and stack into a dashboard, with a camera that slides and springs between them.
- **The player bar** from `play-buttons.jpg`, in brushed silver: Play/Pause, Stop, Previous, Rewind and Fast forward (hold
  ◀◀ or ▶▶ to scrub), the four stage names with their dots, and the green rail with a knob you can drag.
- It plays through the stages by itself once you stop on it (not in calm mode); any scroll, key or click takes over. ↓/↑ stop
  at each stage, and stopping between two settles on the closer one.
- The button mapping is my reading of the picture (Stop goes back to Ingest; Previous steps back a stage); say if you want it
  different.

### Plan 9: Say hi (built from the v44 mockup, branch `build/say-hi`)
- As the last section scrolls in, about 1,800 glossy bubbles (500 on a phone) fly in on curved paths and gather into
  "Say hi.", then float gently. The cursor parts them with a soft round gap that springs back.
- Once the words have formed, a little Aero fish swims across with the scroll (it turns round if you scroll back), parting
  the words too and leaving a fading trail and a wake of tiny bubbles.
- Under the words: the hello line rises in letter by letter (**placeholder:** "your hello line goes here"), and the
  "Contact me →" soap bubble pops with a sound and droplets before the page flood takes you to Contact.
- Left out as you asked: the "syncing / rows / lag" readout and the "move the cursor through it" hint.
- Calm mode: the words are there at once and still, no fish; the cursor still parts them, without the bounce.

### Plan 10: Projects (built from the v44 mockup and the grid agreed 2026-10-30, branch `build/projects`)
- **The wall:** 12 glossy tiles in 3 rows that wrap sideways forever, in front of an aquarium. Scroll, drag or ←/→ to move;
  it drifts toward the side the mouse is on, the tiles shrink while it moves fast, bob, and lean toward the cursor. Rest on
  a tile for 1 s and a spotlight gathers around it. The hint bubble pops when clicked.
- **The aquarium** is drawn in code for now (light rays, ripples of light, sand, plants, fish, bubbles). Its slot for a real
  video is ready: put the file in `public/media/` and name it in `projectsTankVideo` (`src/content/projects.ts`).
- **Soft screen dots** sit over each tile's picture only, and stay while it grows and on the project's banner.
- **Opening a project:** the tile grows into the page, and closing (the bubble under the menu button, Escape, Back, or
  "Back to projects") shrinks it into its tile again, wherever the tile is by then.
- **The project page** follows `main-layout-fruitger-aero-marked.jpg`: a banner, small side panels (About, On this page, More
  projects, Links, At a glance, Notes) and the story in the middle. **All its text is placeholder**, in
  `src/content/projects.ts`.
- Keyboard and screen readers get a plain list of the 12 projects; tabbing through it centres and rings each tile.
- Fixed on the way: typing an address by hand, or going between two typed addresses, could change the URL but not the page;
  and the cursor's frame stayed on a tile after a project had opened over it.

### Polish, round 1 (branch `build/polish`)
- A project's close bubble now splits off the menu button like one soap bubble from another: it bulges, stretches a neck,
  tears free and settles. It merges back in while the menu is open.
- The site has a tab icon: a glossy sky-and-grass orb with a C (also for phone home screens).
- The top bar fits the narrowest phones (320 px); it used to run off the left edge.
- Looked into the tiny hitch on a visit's first click (about 0.06 s): the browser starting its sound engine, which can't be avoided.

### Cleanup
- Removed two project images nothing used (`futuristic_spaceship_command_center`, `nokia_morph_green_concept`).

## Still to do

### Fix later (known issues)
- **Firefox glitches the owner still sees** (2026-10-30, not yet reproduced):
  - the bubbles still glitch;
  - the HUD still pauses like a picture for ~2 s after loading, then carries on.

  Clean real-Firefox runs measured steady 60 fps on the hero (before the last fix), no slow frames through the HUD boot,
  and bubbles jumping 22–32 px in one frame, now eased (`f5d82ad`). The last measurement after that fix ran in a
  background window and was throttled, so the fix was unconfirmed. Re-measured after it in a foreground Firefox with your
  settings (WebGL off, fingerprinting protection on): steady 60 fps, no bubble jumps, no HUD stall, also after a reload,
  so neither glitch reproduces here. Next step: a short screen recording (⌘⇧5) of the glitch, then reproduce with the
  WebDriver BiDi notes in HANDOFF.md.
- **Safari:** check that the first bubble pop has sound (the audio context starts just after the first click).
- **WebGL-off title cost:** one reviewer measured 8.8 ms a frame on a slower machine (budget 8 ms); confirm in Firefox.
- **Smaller items:** HUD placeholder height on phones (3800 px) must be re-measured when real data lands; globe continents are a
  little blocky; a few widget tests are thin (see the review notes in HANDOFF.md).

### Next plans (from the owner's 2026-10-23 list)
1. ~~**About:** ML/AI graphic with step anchors~~ Built (Plan 7 above).
2. ~~**Pipeline:** the WMP-style play bar with five buttons~~ Built (Plan 8 above).
3. ~~**Say hi:** port from the mockup, without the "synced…" readout and the "move cursor" hint~~ Built (Plan 9 above).
4. ~~**Projects:** the sideways wall over an aquarium, and the project view~~ Built (Plan 10 above). Still open:
   - the real aquarium video (the tank is drawn in code until then);
   - what the project view holds, and its real text.
5. **HUD interaction:** make the HUD interactive (it is look-only now), and connect the v3 data source (later, per you,
   2026-12-17).
6. ~~**Fonts:** swap the stand-ins for the real faces~~ Done and live: 02.10 by Fenotype (menu and HUD titles) and
   Bicrode by Uncarving (page-map labels), self-hosted in `src/assets/fonts/`. Bicrode's download is marked
   "Personal Use Only" and 02.10 is flagged restricted-embedding: buy web licences before treating them as cleared.
7. ~~**Deploy**~~ Live since 2026-12-17 (GitHub Actions, on every push to `main`).

### Leftover files you can delete yourself
These are outside git, so deleting them can't be undone (the assistant was not allowed to). None are needed:

```bash
# old mockup sessions (superseded by the final one)
rm -rf .superpowers/brainstorm/11309-1792301354 .superpowers/brainstorm/18068-1792312370 \
       .superpowers/brainstorm/22292-1792323020 .superpowers/brainstorm/29157-1792334444
# old mockup rounds v9–v43 (v44 is the final one the remaining sections are ported from)
for v in $(seq 9 43); do rm -f .superpowers/brainstorm/14703-1792306873/content/aero-page-v$v.html; done
# build output (recreated by npm run build)
rm -rf dist
```

Keep `refs/`, `new-refs/` (the remaining plans use them; `new-refs/fui-dash`, 199 MB, is only needed for future HUD
tweaks) and the v44 mockup (`scripts/preview.sh` serves it).
