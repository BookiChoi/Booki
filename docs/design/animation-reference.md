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
