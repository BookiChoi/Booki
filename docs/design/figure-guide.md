# Figure guide (project detail pages)

Rules learned while building Yellow Cap Fig. 01. Apply to every new figure, every project.

## Process
1. One sentence: what the figure shows (the section's one message).
2. Pick a form: continuous loop (system that never ends: falling dots, live counters) or phases (only when order matters). Choose per section.
3. Name the main verb (split, sweep, gate, tension, scale, accrete, broadcast...) in the one-sentence step. See animation-reference.md section 11 for the catalogue.
4. New idea -> user OKs the sentence + form before code.
5. Code: one file in src/figures/, auto-registered, check at /dev/figures in all 4 project colours.

## Look (genre: annotated technical drawing)
- Black page background, no panel box. Grid lines fade at edges (drawGridLine).
- Thin 1px lines, mono white/grey brightness levels, ONE accent = project colour (--project-accent), used only on the subset that carries the message (e.g. the 36 zones).
- Annotation layer: small uppercase labels (ES Allianz, never mono), brackets, leader lines, HUD (label left dim, value right bright).
- Fill the area: the figure uses the full width and height of its area (top aligned with section number, bottom just above caption). Marks big enough to read as solid shapes, not hairlines.

## Truth
- Comparisons share one scale. Never normalise rows/series separately if the reader will compare them.
- Only verified numbers. Where shape between known points is assumed, say so in a code comment + TODO, and tell the user.
- Labels/HUD values must match the section copy exactly.
- Where a line joins verified points with unknown values between them, draw that part dashed.
- HUD may show a state word (e.g. FILLING -> HELD) as well as numbers; words must match the copy.

## Motion vocabulary
- One verb per figure. Small flourishes may support it, never compete.
- Vary the verb: no two figures in one project share the same main verb. Falling is not required anywhere; each project gets motions that fit its own colour, data and page.
- Pick the verb from the message: concentration -> accrete; two separate groups -> split; deviation from a baseline -> tension; same thing over time -> sweep; part of a growing whole -> scale; checking / pass rate -> gate; one change reaching many -> broadcast; bottleneck -> queue at a gate.
- Ambient motion stays ambient: background texture (streaks, drift) is faint and never the subject.
- Variety comes from motion and shape, not colour (accent stays the project colour).

## Always alive (user-approved 2026-12-07)
- The complete, readable picture appears within ~2s of entering view and then stays. Never erase it and rebuild it.
- No intro pass: the first frame is already the loop.
- When the pass is the message (Netflix 01 and 02), the pass is the loop: every round is identical, from the state before the pass to the finished picture, a hold of ~1.5s, then a short morph back (no blank). Whole round <= ~6s.
- Pointer interaction is allowed when it reinforces the message (e.g. pluckable strings).
- After that something is always happening on top of the finished picture: particles flowing, a scan line or rider looping, a highlight moving from item to item, breathing. No blank screen, no still moment longer than ~2s.
- If a sequence is needed: steps <= 1s each, whole cycle <= 6s, and the way back to the start is itself motion (a morph), never a fade to empty.
- Bars stay drawn. Make them live by a stream of small dots that keeps feeding them (a tank topped up; rate never shown as data) or by a scan that visits bars one at a time.
- Reduced motion: unchanged (the complete still).

## Motion & performance
- Calm: one thing at a time, no flashing.
- Fixed particle budget (no growth over time); target < 1ms per frame at 1440x900 and 1920x1080.
- Reduced motion: draw a still, complete state once.
- Runtime handles in-view play / off-screen pause / DPR; figures don't re-implement it.

## Report back
Frame time table, look at 1440x900 + 1920x1080, any assumptions. Commit, don't push unless asked.
