# Animation reference — project detail pages

Source: two screen recordings (7.57.13.mov, 42 s; 7.59.38.mov, 11 s), both 2982×1480 @ 120 fps.
**Method:** I extracted stills with ffmpeg (1–2 fps contact sheets plus a few full-size frames) and looked only at those stills. I did not watch the video. Anything about speed, easing or interaction is inferred from frame differences and is marked **(guess)**.
Key stills: `docs/design/animation-reference-stills/`.

> Note: both references use a **dark** theme. **Decided:** project detail pages are dark too, so we follow the reference look there, glow included. Other pages (main, about, skills) stay light.

---

## 1. Layout pattern

- Fixed 2-column "figure" layout: **left ~1/3 = text** (eyebrow label → big 2-tone headline → lead → body → closing line), **right ~2/3 = figure canvas**.
- Under the figure there's a monospace caption: `Fig. 06  Title.  One-sentence explanation.`
- A faint layout grid (dashed vertical column lines, thin hairlines) runs behind everything. The figure sits on that grid.
- The figure often has a **small HUD readout** at its top-left in monospace, e.g. `SKILLS 21,621 / NEVER USED 52%`, `PITCH 1.00× / STATE EVEN / GOVERNORS 0/3`, `MOVE 01 / 05`. The numbers change as the animation plays.
- Some figures have a **step legend** at the bottom (`1 AGENTS BUILD  2 AGENTS MOVE IN  3 PRODUCT ADAPTS`). The current step is bright and the others are dim.
- Sections stack vertically in normal scroll. Each figure plays its own sequence when it comes into view.

## 2. Element vocabulary (all small, all flat)

| Element | Size (at 1440 px wide, guess) | Used for |
|---|---|---|
| Dots | 2–4 px radius | data points, agents, particles; swarms of 15–40 |
| Small outlined glyphs (tag/connector shapes) | ~20×10 px, 1 px stroke | units in a grid ("waffle" count chart) |
| Diamonds | ~8 px, 1.5 px stroke | a highlighted / special item, shown as a row of tokens under labels |
| Circles (double-stroke rings) | 60–110 px radius | groups/containers holding dots |
| Pills with icon + monospace caps text | ~28 px tall, 1 px stroke, full radius | concept labels |
| Thin lines, 1 px | — | connectors between nodes, axes, ticks |
| Dashed lines | — | open/pending connections, boundaries, "factory" frame |
| Curves (Bézier) | 1.5–2 px | flow paths, lens/"ambiguous zone" shapes, arcs |
| Spiral / helix in perspective | — | growth / loop metaphor |
| Small squares (~6 px, filled) | — | markers riding along a line |
| One accent bar (~3 px + glow) | full height | a hard boundary (red vertical line) |

Text inside figures is always **monospace, uppercase, letter-spaced, small (~11–12 px)**.

## 3. Motion language

**Overall feel:** precise and technical, with small playful moments. Nothing bounces or wobbles much. Most motion is "drawing", "counting" or "flowing".

Observed motion types:
1. **Line draw-on.** Connectors and curves grow from one end (network graph, spiral, path). (Strokes are partial in successive stills.)
2. **Scramble / type-on text.** Pill labels fill in letter by letter with gaps (`FA TER REALI IES` → `FASTER REALITIES`), as in a decode effect.
3. **Staggered appear.** Grid units / pills / nodes pop in one after another, not all at once.
4. **Counting HUD.** Numbers tick up (`52%` → `78%`), and the `0 / 3` counters step.
5. **Highlight one item.** One unit in the grid scales up ~2× with a bright stroke while the others stay dim.
6. **Swarm behaviour.** Dots scatter → gather onto a line → move as a loose cluster along a path → settle. Each dot has small jitter, so the cluster feels alive.
7. **Ambient idle.** After a sequence ends, a few dots drift or orbit slowly inside their circles, and a token (diamond) hops between circles. The figure never fully freezes.
8. **Morph between states.** The "lens" shape on the line chart widens/narrows, and markers slide along the line (`MODEL ZONE 66%`).

**Phase structure (typical figure, guess on timing):**
```
0. enter     (0–300 ms)    grid/axes + HUD labels fade in, values at 0
1. build     (~0.6–1.5 s)  elements stagger in / lines draw on, HUD counts up
2. event     (~0.5–1 s)    the "point": one item highlights, swarm moves, boundary appears
3. settle    (~300 ms)     everything eases to rest, step legend advances
4. idle      (loop)        low-amplitude drift / jitter / token hop, forever
```
Some figures repeat steps 1–3 for several "moves" (`MOVE 01 / 05`), with each move adding an edge to the graph.

**Easing (guess):** ease-out (cubic/quart) for entering and drawing, ease-in-out for moves between states, linear only for ambient drift. Stagger ~30–60 ms per item. No overshoot is visible.

## 4. How it's triggered

- **Section snap (decided 2026-12-06, replaces plain normal scroll).** Text and figure scroll together, and the page snaps to one section per screen. No pinning. A figure starts its sequence from phase 0 when it enters the viewport (IntersectionObserver). It is not scroll-scrubbed.
- Video A also has a 3D stacked-plates overview mode with keyboard controls. **Excluded (decided):** we are not building it.
- Leaving a section probably resets it (guess). Coming back replays the sequence.

## 5. Colour usage

Reference (dark): near-black bg `~#0b0b0b`, grid lines ~8% white, ink ~90% white, dim text ~40% white. **One accent per figure**, used sparingly:
- orange diamonds (special item), cyan dots (data), violet curves/dots (model/agents), green number (evidence), red bar (boundary).
- Accent is used for **meaning**, never decoration. Most of each figure stays monochrome.
- Glow appears on the accent elements only (red bar, violet curve, highlighted markers).

**For our project detail pages (dark, decided):**
- Follow the reference, but without a figure panel: the canvas is transparent on the black page, and the grid fades out toward the figure edges (decided 2026-12-06). Faint grid, light ink, dim inactive elements.
- Keep "**monochrome + one accent per figure**". Glow on accent elements is allowed (e.g. `shadowBlur` or a blurred duplicate stroke). Use it sparingly because it's costly per frame.
- Exact values (bg, ink, accent colours) come from the Figma detail-page screens when available. The reference values above are the fallback.
- The light pages don't use these figures. If a figure ever appears there, drop the glow.

## 6. Translating to data graphs / diagrams (Canvas 2D)

| Reference motif | Our use on a project page |
|---|---|
| Waffle grid of glyphs + counting HUD | dataset size / % share (e.g. rows cleaned, % nulls) |
| Line with lens + sliding markers | distribution / confidence band, before vs after |
| Network graph drawn edge by edge (`MOVE 01/05`) | pipeline / architecture / ERD built step by step |
| Dots in circles + token hopping | segments / clusters, cohort membership |
| Swarm gathering onto a line, moving along a path | data flowing through ETL stages, funnel |
| Spiral that tightens | iteration / model training loop, convergence |
| Hard accent boundary line | threshold, target, cut-off |

Recipe for a "drawn" chart: axes draw on, then the HUD counts up while bars/points stagger in, then one insight point highlights with the accent and a caption, then idle jitter on points.

## 7. Proposed rules for CLAUDE.md

```md
## Canvas animations (project detail figures)
- Canvas 2D only, no animation/chart libraries. One <canvas> per figure, sized to its container with devicePixelRatio scaling and redrawn on resize (ResizeObserver).
- Each figure is a small module: `init(canvas, data)`, `start()`, `stop()`, `destroy()`. A single requestAnimationFrame loop per figure, time-based (use dt), never frame-count based.
- Phases: enter → build → event → settle → idle. Build/event run once per entry. Idle is low-amplitude and cheap.
- Start when ≥40% visible (IntersectionObserver). Pause the rAF loop when offscreen or the tab is hidden. Replay on re-entry.
- Easing: easeOutCubic for enter/draw, easeInOutCubic for state moves, linear for drift. Stagger 30–60 ms. No overshoot/bounce.
- Project detail pages use a dark theme (the rest of the site is light). Visual vocabulary: small dots (2–4px), 1px lines, dashed lines for pending, monospace uppercase labels (~11px). Monochrome ink + ONE accent colour per figure, used for meaning only. Glow is allowed on accent elements only.
- Colours come from CSS custom properties (read via getComputedStyle), never hard-coded in the figure.
- A HUD readout (monospace key/value) and a `Fig. NN` caption are DOM text, not canvas text, so they stay accessible.
- prefers-reduced-motion: render the final (settled) state statically, no idle loop.
- Every canvas gets role="img" and an aria-label describing what the figure shows.
- Mobile (<768px): figure stacks below the text, full width; reduce particle counts by ~50%.
- Keep each figure under ~1 ms of draw time per frame on a mid laptop. No per-frame allocations in the hot loop.
```

## 8. Open questions

- Dark palette and accent colour(s) for the detail page need to come from the Figma file.

## 9. Reference C: "The loop" node diagram (added 2026-12-07)

Source: third screen recording (22 s, 2026-12-06). Read from ffmpeg stills only, not watched as video. Stills: `docs/design/animation-reference-stills/c*.png` (`c_seq_*` are 4 fps strips).

**What it shows.** Five labelled nodes (SYSTEMS, CYBERNETICS, METACOGNITION, ANTIDISCIPLINARY, EMERGENCE) start as a tangled polyline and are moved, one per step, onto an ellipse until they form a loop that is left open at one point.

**Sequence (approx., one cycle ≈ 11–12 s)**
1. Reset: whole figure fades out (~0.4 s), blank ~0.5 s, tangled state fades in all at once (no draw-on), hold ~0.7 s.
2. `MOVE 01/05` … `05/05`, ~1.8–2.5 s each. In each move: the active label turns full white (others stay grey); a small node-specific gadget plays at the node (two chain-link glyphs sliding, a small dot orbiting, two stacked dashed ellipses, a fan of 6–8 thin curves that bundle and collapse into one edge, a tick/cross at the joint); the node glides (ease-in-out, no overshoot) to its ellipse position while its edge morphs from straight to curved.
3. `RING OPEN`: last edge closes the ellipse except one dashed segment labelled OPEN. A bracket draws on beside one arc with a label (THE HUMAN ARC). Hold ~3 s, then reset.

**Visual vocabulary**
- Near-black bg (~#0B0B0B), faint dashed vertical column guides, one thin horizontal rule under the header.
- 1px light-grey lines (~70% ink); dashed line = unresolved/open. Nodes are tiny white dots (3–4 px).
- Labels: small uppercase, wide letter-spacing, each with a tiny line icon. Inactive grey, active white. No colour accent at all; emphasis is brightness only.
- HUD top-left of the figure: dim key + bright value (`MOVE 03 / 05`, then `RING OPEN`).
- Few elements (5 nodes, ~6 edges). Calm, one thing moves at a time. Density comes from small secondary details, not particle counts.

**How it differs from our current demo (scatter dots → baseline)**
- Narrative in numbered steps vs one continuous gather.
- Labelled nodes + HUD vs anonymous dots.
- Only one element moves at a time; the rest hold still.
- Line shape changes (straight → curve, solid → dashed) carry the meaning.
- Ends on an annotated final state (bracket + label), not a single highlighted dot.

## 10. Figure style: the "annotated diagram" genre (all figures)

Reference C is not a template to copy. It defines the genre every figure should belong to, whatever it shows. Traits:

**Look**
- Sparse. Few elements, a lot of empty space. Richness comes from small details, not counts.
- Thin 1px lines, tiny dots (2–4 px), small uppercase labels with wide letter-spacing, optional tiny line icons.
- Monochrome. Emphasis is brightness (muted → full ink), not colour. Accent at most once, for the one thing that matters.
- An annotation layer like a technical drawing: faint guides, tick marks, brackets, short labels, a small HUD readout (dim key + bright value).
- Line style carries meaning: dashed = open/pending/uncertain, solid = settled.

**Motion**
- Calm and deliberate. Usually one thing moves while the rest holds still.
- Ease-in-out, no bounce, no overshoot. Movement, then a clear hold.
- Lines are actors: they draw on, bend (straight ↔ curve), switch solid ↔ dashed.
- Brief secondary flourishes (~0.3–0.5 s) at the moving element: a dot orbits once, a few thin curves fan out and collapse, a tick crosses. They appear, then go away.
- Text and numbers change state (a label brightens, a readout updates) instead of flying around.
- Idle is near-still: one slow small thing, or nothing.

**Avoid**
- Swarms, particles everywhere, constant jitter, glow on everything, several colours, playful bounce.

## 11. Reference D: motion vocabulary catalogue (added 2026-12-07)

Source: `화면 기록 2026-12-06 오후 9.44.16.mov` (180 s, 2982×1480 @ 120 fps), a scroll through one long essay site with ~25 figures. Read from ffmpeg stills (1 fps overview + 2–4 fps strips per figure), not watched as video, so timing is approximate. Stills: `animation-reference-stills/d##_seq_*.png` (12-frame strips, figure area cropped). d04/d05 are the same "loop" figure as Reference C (section 9).

**What the whole set teaches.** Every figure is in the same genre (section 10), but almost no two figures use the same *kind* of motion. The variety comes from the verb, not the styling. Falling dots appear only once, and only as faint background texture (d24).

| # | Figure (what it says) | What moves | Motion type | Pacing | Annotation / HUD | Data message it suits |
|---|---|---|---|---|---|---|
| d00 | Intro mark | outline of a shape draws on, then a second offset copy | draw-on | ~2 s, ease-out | none | opening / identity |
| d01 | "Output got abundant, changed little" | 5 stacked horizontal lanes (labelled), a pointer pushes on a tilted top bar like a lever; then dots spray above while `GENERATED` counts up fast and `RETAINED 0` stays | lever + counter race | lever ~1 s, counter continuous | lane labels left, red accent on one lane | big input, zero output; "lots happened, nothing stuck" |
| d02 | "Got it done, not always right" | grid of ~400 small glyphs fills in (waffle), then most dim to ghosts (`NEVER USED 78%`), one glyph enlarges and snaps into a connector; spare connectors drift past | fill → dim → pick one | fill ~3 s, dim ~1 s, snap ease-in-out | HUD 3 rows, one bottom caption | a share of a whole, then the one that matters |
| d03 | Three promises | three pill labels appear in a diagonal cascade, each with a small sub-label | staggered appear + type-on | ~0.3 s apart, then still | sub-labels with L-shaped leaders | a short list of named items |
| d04 | Five ideas (Ref C) | labelled nodes moved one per step | stepwise node move | ~2 s per move | `MOVE 01/05` | a sequence of named steps |
| d05 | Compounding | ellipse in perspective; a colour sweep runs around the ring, `TURN` counts | orbit / sweep around a loop | ~3 s per turn | HUD `LINKS 5 OF 5 / TURN / KEPT` | repeated cycles that add up |
| d06 | Engines need governors | a dot runs up a helix; the helix pitch stretches (`PITCH 1.00× → 1.86×`), three small "governor" markers clip on, pitch returns to ~1× (`STATE HELD`) | stretch then restrain | continuous run, pitch eases over ~6 s | labelled markers with leaders, HUD state word changes EVEN → STRETCHING → GOVERNING → HELD | runaway growth brought under control |
| d07 | Toolset | four outlined part shapes on a shelf; copies assemble into towers one build at a time (`BUILDS 00 → 07`) | assemble / stack | one build every ~0.7 s | parts legend under the baseline, one question as caption | few parts → many combinations |
| d08 | Layers at different speeds | 5 horizontal lanes scroll at different speeds (fast top, still bottom); a staircase line climbs above them, each landing labelled I, II, III, with drop lines to the lanes | parallel lanes + climbing staircase | lanes continuous, stair adds a step ~1/s | lane names + speed words, roman numerals | rates that differ; progress in steps |
| d09 | Build the way we want the group to work | 9 rows mirrored about a vertical spine (left "how we work", right "what we build"), each row drawn on in turn; a red tick flags the row where the two sides don't match | mirrored rows draw-on + flag | ~0.6 s per row | numbered rows on the spine, legend block, red flag label | two-sided comparison, row by row; finding the mismatch |
| d10 | Redesign the system, not the step | items flow left→right along a line through 6 gates; they pile up at the red constraint gate; the gate widens and the red mark jumps to the next gate | flow through gates + queue | continuous flow, constraint moves every few s | gate labels above, `CONSTRAINT / QUEUE 09` under the red gate, HUD `ACCEPTED` | bottleneck, funnel, where things wait |
| d11 | Done right beats done | a row of blocks slides along; a vertical violet beam scans each one; the block under the beam lights; some go to a bracket `INSUFFICIENT EVIDENCE` | conveyor + scan gate | one block ~0.8 s | HUD `RESOLVED / PLAUSIBLE / RECALIBRATED`, beam labelled at both ends | checking / validation, pass vs hold |
| d12 | Spend the dividend | Gantt-style roadmap bars; a red `CUT` line; the freed margin fills with green ticks; from an `EXPLORATION` point a fan of thin curves spreads and one becomes `THE FIND`, turning into a new bar; then a counterfactual where the roadmap fills 100% | cut + fill + fan-out | fill ~2 s, fan ~1.5 s, toggle | HUD with 3 rows, quarter ticks, labelled zones | freed capacity, what you get with vs without |
| d13 | Make expertise executable | one template curve in a dashed box; a grid of 24 copies; when the template updates (v1 → v2) rays shoot from it to every copy and they recolour | broadcast / propagate | rays ~0.5 s, then quiet | HUD `APPLIED` counts, small legend | one change reaching many |
| d14 | Context as infrastructure | sparse network; three red conflicting nodes merge into one teal hub (`REACH · DEFINED`); query lines keep arriving at it; a faint vertical scan line drifts | merge to hub | merge ~1 s, rays continuous | HUD `DEFINITIONS 3 → 1`, node labels | consolidation, many sources → one |
| d15 | Learning part of the output | a marker climbs a staircase to `DONE`; red error dots above; each fix lays a new layer at the bottom of a stack (strata) and the staircase gets one step shorter (`STEPS TO DONE 09 → 07`) | accrete layers + shorten | one cycle ~2 s | HUD 3 rows, layer labels `CLASS FIXED · 7 INSTANCES` | each round leaves something that makes the next easier |
| d16 | Design where judgment lives | a straight line splits into a lens of several curved strands, then rejoins; markers ride through; a person pin stands after; the lens widens slowly (`MODEL ZONE 67% → 75%`) | split / rejoin, slow widen | markers continuous, widen over ~8 s | zone labels under the line, small slider in HUD | uncertainty band; a range that grows with evidence |
| d17 | Share the how, protect the what | 6 circles with slowly drifting dots inside; an orange diamond hops between circles along thin edges; at some edges it is stopped (`HELD`, red arc flash) | token hop + boundary | hop ~1 s, drift slow | legend top-left, circle labels | groups, membership, what crosses a boundary |
| d18 | Make the work the interface | 5 small window cards (doc, deck, sheet...); dots travel on arcs from each card to a chat endpoint and stack there | arcs to one sink | dots continuous | HUD `ROUND TRIPS` counts | many sources feeding one place |
| d19 | Built the governors first | wireframe isometric staircase; floor tiles under it fill with dot texture one labelled block at a time | build-up of blocks | ~0.8 s per block | labels under each block, 3-row legend top | foundations laid before the visible part |
| d20 | When the factory becomes the product | a swarm of dots traces out a rectangle edge by edge (drawing the box), crossing a red vertical boundary; then disperses inside; step legend 1 / 2 / 3 | swarm draws a path | ~1 s per edge | red boundary labelled, step legend | something being built; a boundary that holds |
| d21 | It changes the work itself | 5 horizontal sliders, each with left and right poles; the marker slides from left pole to right pole with a small range of ticks around it | slider shift | ~1 s per row | role label above, pole labels at both ends | before → after positions per category |
| d22 | Held, not resolved | 7 wires, each with a dot held between two poles; a wire bends when plucked (by the cursor) and settles back | tension / spring | settle ~1 s | pole labels both ends, caption "Pluck a wire" | a value between two opposites; deviation from a centre |
| d23 | Nine questions | 3×3 dials with hatched fills, each a different colour and a tiny chart inside; the active one glows and its question shows below | grid with one active | step every few s | numbered dials, question line as caption | a checklist / framework |
| d24 | We get to build it | a stepped line chart climbs over a dot-grid area fill, colour changes along the line; faint short streaks fall in the background; two huge counters tick | draw-on stepped line + ambient | slow continuous | inline labels at events on the line | growth over time with marked events |

**Patterns worth keeping**
- **One verb per figure.** Each figure has one main motion (fill, split, scan, hop, assemble...). Small flourishes support it but never compete.
- **The motion is the claim.** The verb is chosen from the sentence: "pile up at the gate" → queue; "one change reaches many" → broadcast; "kept in check" → stretch then restrain.
- **HUD state words**, not only numbers: `EVEN → STRETCHING → GOVERNING → HELD`. The word tells the reader what phase they are watching.
- **Counterfactual toggle** (d12): show the result, then briefly show "without it" and return.
- **Ambient texture stays ambient.** The only falling streaks (d24) are faint, short, and behind the chart, never the subject.
- **Accent colour per figure varies** in the reference (red, violet, orange, teal, green). For us the accent stays the project colour (figure-guide), so variety must come from motion and shape, not colour.

## 12. Yellow Cap: suggested motions per section (proposal, not approved)

Fig. 01 already uses falling dots that accrete into columns (gravity / accrete). The others below each use a different verb. Numbers are only those in `copy/yellow-cap.mdx`; anything else is marked TODO.

| Fig | One sentence | Motion (verb) | Reference | Verified numbers used | Missing / to check |
|---|---|---|---|---|---|
| 02 | A year of rides from two fleets, kept apart the whole way | **split**: one line draws on, a divider slides in and splits it into two lanes at 46 : 253 width; the lanes ease apart and a dashed bracket `NEVER MIXED` appears; 12 month ticks draw under them | d16 split, d01 lanes | 46M, 253M, 12 months | none |
| 03 | Cabs need few zones, apps need many | **draw-on with a rider**: two cumulative lines draw from rank 1; a marker rides each line and the HUD shows rank and share; the cab marker reaches the 80% guide at 36, the app marker at 128 | d08 staircase, d24 line | cabs: 5 → 1 in 5, 17 → 50%, 36 → 80%; apps: 5 → 1 in 14, 128 → 80% | shape between those ranks is unknown: draw dashed between verified points, or get the full curve (TODO) |
| 04 | Airport rides bunch up for apps, spread out for cabs | **tension**: four horizontal wires with a zero mark; each dot is pulled from zero to its value and the wire bends, then settles; accent on +8.55 | d22 wires, d21 sliders | +8.55, +4.54 (apps), −1.06, −3.42 (cabs) | which airport each value belongs to (TODO, check) |
| 05 | The weekend night share is almost double, all 12 months | **sweep**: a thin vertical cursor walks month by month; at each month a short line stretches from the weekday dot up to the weekend dot; December stays dimmer; HUD `MONTHS 01 → 12 / 12` | d11 scan beam | 12 / 12 months, "more than a quarter", "almost double" | the 24 monthly values (TODO) |
| 06 | A smaller slice of a bigger pie | **scale / morph**: an outer frame (all cab rides) grows by +21%, the inner toll-zone frame grows only +9%, so it becomes a smaller share; bracket `SHARE ↓  TRIPS +9%` | d19 blocks, d20 frame | +9% zone trips, ~21% elsewhere | the 2024 and 2026 share values (TODO); apps line optional |
| 07 | 775 checks, none outside tolerance | **gate**: dots move left to right through a checker gate one by one and stack into a 775-dot grid on the far side; the reject bracket `OUTSIDE TOLERANCE` stays empty at 0 | d10 gates, d11 scan | 775, 0 | none |

## 13. Proposed additions to figure-guide.md (not applied yet)

- **One verb per figure.** Name the main motion in the one-sentence step (e.g. "split", "sweep", "gate"). Flourishes may support it, never compete.
- **Vary the verb.** No two figures in one project use the same main verb. Falling / gravity at most once per project.
- **Pick the verb from the message.** Concentration → accrete. Two separate groups → split. Deviation from a baseline → tension. Same thing over time → sweep. Part of a growing whole → scale. Checking / pass rate → gate. One change reaching many → broadcast. Bottleneck → queue at a gate.
- **Ambient motion stays ambient.** Background texture (streaks, drift) is faint and never the subject.
- **Uncertain shape is dashed.** Where a line connects verified points with unknown values between them, draw that part dashed.
- **HUD may show a state word** (e.g. `FILLING → HELD`) as well as numbers. Words must match the copy.
