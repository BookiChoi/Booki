# Project detail playbook

How every new project detail page is made. Yellow Cap is the reference implementation. Follow this every time; don't wait to be asked.

## 1. Facts first (analysis repo, read-only)
- Ask the analysis repo (e.g. BA-Portfolio) for a read-only summary: question, data (source, size, exact period), findings with exact numbers, recommendation + assumptions, caveats, charts/tables with file paths.
- Never guess a fact, number, period or name. Unknown -> TODO + a read-only verification prompt that asks for VERIFIED / WRONG / NOT FOUND with file + line.
- Numbers derived by arithmetic from stored values are OK; say so in a comment.
- Save verified values in the repo at src/data/<project>.ts with source comments.

## 2. Copy (src/content/projects/<project>.mdx)
- Result first: 001 = the answer. One section = one screen = one message. 5-7 sections.
- Title = punchline, split into title + titleRest (two-tone).
- Look: 1-3 sentence result (lede), 1-3 **bold** key numbers per section max.
- Read: 2-3 short paragraphs + one <Pull> + one <Credit> (data source with link + exact period + the attribution its licence asks for).
- Copy and figures always say the same thing. When a text changes, check its figure too: labels, HUD, ariaLabel, src/data, and what the motion implies.
- Plain words for readers with no domain background; no jargon/abbreviations (pp, CI, HVFHV...).
- Every number in copy must match the figure and the data file exactly.
- Each section must fit one screen with READ open at 1440x760 and 1920x960 (a real browser window), 1440x900 and 1920x1080.
- Caption: `Fig. 0X Title. One or two sentences.`

## 2b. Code, tools, link preview
- Per section: find the code in the analysis repo that computes the headline number, and list section -> file:line -> reason for the user's OK. No single computing snippet: no ( CODE ).
- Copy it verbatim into src/data/code/<project>.ts, then compare it with the pinned commit by script.
- `tools` and `share` in the frontmatter; public/og/<project>.png (1200x627 screenshot of the hero, no cursor).

## 3. Figures (follow docs/design/figure-guide.md)
- Per section: one-sentence message -> pick one verb (no repeats within a project; falling not required; choose what fits the project's colour, data and page) -> user OKs new ideas -> one file in src/figures/<verb>.ts.
- Shared scale when compared (or label "EACH ROW ON ITS OWN SCALE" when comparing within rows only, with user OK).
- Only verified data; straight lines between known points, never smoothed or invented.
- Fill the figure area; labels never on lines; axis numbers present; hold state shows the most interesting moment.
- First painted frame = loop start state (no flash on enter).

## 4. Check every time
- Playwright screenshots of each section at 1440x760, 1920x960, 1440x900 and 1920x1080, reduced motion stills, /dev/figures in all 4 colours, saved to screenshots/ (not committed). Coordinator reviews them.
- Frame time table (avg / 95% / max), target < 1ms avg.
- No label collisions, no console errors.
- Commit per step; push when the user says (or when the prompt says push).
