# Figure guide (project detail pages)

Rules learned while building Yellow Cap Fig. 01. Apply to every new figure, every project.

## Process
1. One sentence: what the figure shows (the section's one message).
2. Pick a form: continuous loop (system that never ends: falling dots, live counters) or phases (only when order matters). Choose per section.
3. New idea -> user OKs the sentence + form before code.
4. Code: one file in src/lib/canvas/figures/, auto-registered, check at /dev/figures in all 4 project colours.

## Look (genre: annotated technical drawing)
- Black page background, no panel box. Grid lines fade at edges (drawGridLine).
- Thin 1px lines, mono white/grey brightness levels, ONE accent = project colour (--color-<project>), used only on the subset that carries the message (e.g. the 36 zones).
- Annotation layer: small uppercase labels (ES Allianz, never mono), brackets, leader lines, HUD (label left dim, value right bright).
- Fill the area: the figure uses the full width and height of its area (top aligned with section number, bottom just above caption). Marks big enough to read as solid shapes, not hairlines.

## Truth
- Comparisons share one scale. Never normalise rows/series separately if the reader will compare them.
- Only verified numbers. Where shape between known points is assumed, say so in a code comment + TODO, and tell the user.
- Labels/HUD values must match the section copy exactly.

## Motion & performance
- Calm: one thing at a time, no flashing. Loops have no visible start/end.
- Fixed particle budget (no growth over time); target < 1ms per frame at 1440x900 and 1920x1080.
- Reduced motion: draw a still, complete state once.
- Runtime handles in-view play / off-screen pause / DPR; figures don't re-implement it.

## Report back
Frame time table, look at 1440x900 + 1920x1080, any assumptions. Commit, don't push unless asked.
