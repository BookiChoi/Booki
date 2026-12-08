# CLAUDE.md

Personal portfolio site for Booki Choi, built with Astro. The site shows data analysis projects and how I think about data (I am a former frontend developer moving into BA/DA).

Repo: `BookiChoi/Booki` (capital B). Site: https://booki.works.

Every project detail page follows docs/design/project-playbook.md (facts -> copy -> figures -> checks), every time, without being asked.

## Commands

| Command | What it does |
|---|---|
| `pnpm install` | Install dependencies (Node `>=22.23.4`) |
| `pnpm dev` | Dev server (`astro dev`) |
| `pnpm build` | Production build to `dist/` (`astro build`) |
| `pnpm preview` | Serve the built site locally (`astro preview`) |

Agents start the dev server in the background: `pnpm astro dev --background` (see `AGENTS.md`).

## Repo structure

Exists now:

- `src/pages/index.astro`: landing page: hero, then the project list
- `src/layouts/Layout.astro`: shared page shell (head, global styles, header, cursor). The head has the page title (`<title> | Booki Choi`, or the site title on the landing page), the canonical URL and the link preview meta: the site default title and description, or on detail pages `share` from the frontmatter with `public/og/<slug>.png`. The search description of a detail page is the first sentence of its first result
- `src/components/Header.astro`: top chrome, `▲` and `( ABOUT )`; on project detail pages also `( PROJECTS )`, left of `( ABOUT )`; on About `( EMAIL )` `( LINKEDIN )` `( GITHUB )` `( RESUME )` `( PROJECTS )` replace `( ABOUT )` (the contact links are in this file). Links that do not fit next to the logo wrap right aligned below it, and the About text starts below them. `( PROJECTS )` opens the landing page on the project list (`#projects`), not the hero. Same style and cursor rules as `( ABOUT )`
- `src/components/LandingHero.astro`: "Booki"
- `src/pages/about.astro`: About page. The copy is in `src/content/about.md` (final; paragraphs separated by an empty line). Edit the text only there.
- `src/components/AboutSide.astro`: right column of About, `( TIMELINE )` and `( SKILLS )`. The text is at the top of the file
- `public/og.png`: link preview image, 1200×627: a screenshot of the landing hero. Take it again when the hero changes
- `public/og/<slug>.png`: link preview image of each detail page, 1200×627: a screenshot of its hero without the cursor. Take it again when the hero changes
- `public/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`: the `▲` of the header in `--color-ink` on `--color-white`. The files cannot read tokens: when a colour changes, make all three again
- `public/robots.txt`: points to the sitemap, which `@astrojs/sitemap` writes at build time
- `src/pages/404.astro`: page for addresses that do not exist, in the style of the landing, with a link to the project list. `noindex`
- `src/components/PersonSchema.astro`: JSON-LD Person, in the head of the landing page and About
- `public/CNAME`: the custom domain, `booki.works`
- `public/resume.pdf`: the resume that `( RESUME )` opens. To update it, replace the file and keep the name
- `src/pages/projects/[slug].astro`: project detail page, one per collection entry: hero, then the sections from the MDX body. Also the project colour → black switch
- `src/components/ProjectHero.astro`: detail hero: index, title, tools line
- `src/components/ProjectSection.astro`, `src/components/Read.astro`, `src/components/Pull.astro`, `src/components/Credit.astro`: `<Section>`, `<Read>`, `<Pull>` and `<Credit>` in the project MDX files (no import needed). No `<script>` in them: the build can inline it once per section, so it would run several times. Their script is in `[slug].astro`
- `src/components/CodeSnippet.astro`, `src/components/CodeModal.astro`: what `( CODE )` shows for a section, and the dialog it opens in (one per detail page, in the `overlay` slot of the layout)
- `src/components/ProjectList.astro`: project card carousel, and the white → black switch
- `src/content.config.ts`, `src/content/projects/<slug>.mdx`: the projects collection (placeholder text and categories so far)
- `src/assets/cards/`: one card PNG per project, referenced from `card` in the frontmatter
- `src/components/Cursor.astro`: custom cursor. Text and links opt in to the three-colour effect with `data-cursor-target`.
- `src/components/Figure.astro`: canvas figure with caption: `<Figure name="demo" caption="Fig. 01 …" />`
- `src/lib/canvas/`: shared canvas runtime: `figure.ts` (what a figure defines), `runtime.ts` (loop, visibility, size, the pointer for figures with `pointer: true`), `easing.ts`, `grid.ts` (grid lines that fade at the edges), `label.ts` (label tokens and the HUD readout, used by the Netflix, Airbnb and Online Retail figures)
- `src/figures/`: one file per figure, found by file name, no registration. `demo.ts` is an example, not site content.
- `src/data/`: verified numbers for the figures, one file per project (`yellow-cap.ts`, `netflix.ts`, `airbnb.ts`, `online-retail.ts`). Figures import their data from here and add no other number.
- `src/data/code/<slug>.ts`: the snippets behind `( CODE )`, keyed by the `figure` of the section, copied verbatim from BA-Portfolio. `src/lib/snippet.ts` has their type, the commit they come from and the GitHub links; `src/lib/code-theme.ts` the code colours
- `src/pages/dev/[page].astro`: `/dev/figures` shows every figure in every project colour. Dev server only; not in the build.
- `src/lib/ink-mask.ts`: hit test between the cursor dot and the actual letter shapes
- `src/styles/tokens.css`: the tokens the site uses, and the source of truth. Copied from `docs/design/tokens.css`, which stays as the original draft.
- `src/styles/global.css`: base styles and the shared `.label` class
- `public/fonts/`: ES Allianz files
- `docs/design/`: `design.md` (spec), `tokens.css` (token draft), `figure-guide.md` (rules for every figure), `project-playbook.md` (how every project detail page is made), `animation-reference.md`, and the stills in `design-stills/` and `animation-reference-stills/`
- `.github/workflows/deploy.yml`: GitHub Pages deploy
- `astro.config.mjs`, `tsconfig.json`, `package.json`, `AGENTS.md`

## Working agreement

- **Language.** Explanations to me are in Korean. Site copy, code, code comments and commit messages are in English.
- **Explain decisions, not basics.** I know JS/TS/React. Tell me what you chose and why, plus the alternative you rejected when it matters.
- **Whole files.** When you add or change a file, give the whole file with its repo path. No scattered snippets.
- **Ask briefly when unsure.** If something is ambiguous or conflicts with the design, ask one short question with your recommendation instead of guessing.
- **Git.** I work alone. Commit straight to `main`; no branches or PRs. Small commits, imperative subject line.

## Design is the source of truth

- The design is a Figma file made by my older sister. **Do not change the design** (layout, colour, type, spacing, motion intent) without asking me first and giving a reason.
- Figma has no variables. Token values were extracted from the screens; see `docs/design/tokens.css` (copied to `src/styles/tokens.css` for the site) and `docs/design/design.md`.
- Only a 1920×1080 desktop design exists. There is no mobile design (see Responsive).
- Figma placement is rough in places (e.g. the 50px left / 33px right margins, the detail figure size). Margins are **symmetric**: content `--page-inset` (48px) and header chrome `--chrome-inset` (24px) on both sides. Use the token scale, not raw Figma offsets.

## Stack

- Astro 7, TypeScript `strict` (`astro/tsconfigs/strict`), pnpm.
- Styling: Astro scoped `<style>` in components + global design tokens as CSS custom properties. No Tailwind, no CSS-in-JS.
- Content: Astro Content Collections + MDX (`@astrojs/mdx`), one entry per project.
- Animations: Canvas 2D, written by hand. **No animation or chart libraries** (no GSAP, D3, Three.js, Chart.js, etc.).
- Fonts: **ES Allianz only** (one exception: `--font-code`, a system monospace stack without font files, used only for the code in the `( CODE )` dialog), self-hosted in `public/fonts/` (the site loads only the woff2 files; the `@font-face` rules are in `Layout.astro`, with `import.meta.env.BASE_URL` in the URLs), licensed for web use. Files we have: Regular (400), Italic, ExtraBold (800), ExtraBold Italic. Figma also uses Book and Medium, which we don't have: for now both map to Regular 400 via `--weight-book` / `--weight-medium`, with `font-synthesis: none`. If the files arrive, only those two tokens change. The Control Upright / Andale Mono labels in Figma are dropped.
- Hosting: GitHub Pages, deployed by GitHub Actions on push to `main` (see Deploy).

## Deploy

- `.github/workflows/deploy.yml` runs on push to `main`: install with pnpm, `pnpm build`, upload `dist/`, deploy to GitHub Pages. In the GitHub repo settings, the Pages source is "GitHub Actions".
- The site is served from the root of `https://booki.works` (apex domain): `astro.config.mjs` has `site: 'https://booki.works'` and `base: '/'`. Internal links and `public/` asset URLs in components start with `import.meta.env.BASE_URL`, which is `/` (`${import.meta.env.BASE_URL}about`). Never write a `/Booki` path.
- Custom domain: `booki.works` has to be set in the repo settings (Pages → Custom domain), and the DNS of the apex has to point to GitHub Pages. Without both, the site does not work: the old `bookichoi.github.io/Booki/` address has no root to load its files from. `public/CNAME` has the same name, but GitHub ignores that file when deploying with Actions: the repo setting counts.

## Tokens: no raw values

- Colours, fonts, font sizes, tracking, spacing, layout widths and radii come **only** from CSS variables in `src/styles/tokens.css`. No hex codes, px font sizes or magic spacing numbers in components.
- If a value you need has no token, propose adding one (name + value + where it comes from in Figma) instead of hard-coding it.
- Canvas figures read colours from CSS variables via `getComputedStyle`, never hard-coded.

## Pages

| Route | Content | Theme |
|---|---|---|
| `/` | Landing hero ("Booki", white), then the project list on scroll: tilted project cards in a horizontal carousel on black | light → dark list |
| `/about` | About text from `src/content/about.md`, 100px, left aligned, in a column of about 70%. Right of it (`--about-side-col`, 25%), from the height of the first line: timeline and skills in label size, headings in Extrabold, skills as comma-separated lines. The column is sticky: it stays in place while the text scrolls, never under the header, and scrolls normally when it does not fit the window. Below 1024px it is under the text. Contact links in the header row, left of `( PROJECTS )`; LinkedIn, GitHub and the resume open in a new tab. Normal scroll, no animation | light |
| `/projects/[slug]` | Hero: full-screen solid colour + big title, index `01` left, colours differ per project. Then sections on black: text left, Canvas figure right | per-project hero, then **dark** |
| `/skills` | On hold. Do not build until I say so. | — |

- 4 projects (netflix, airbnb, yellow-cap, online-retail). Skeleton only for now: frontmatter + placeholder text, no real content yet. The number and kind of sections differ per project, so sections come from the MDX body, not a fixed template.
- Project list carousel (`docs/design/design.md` §6): cards sit in a horizontal infinite loop; a hovered project card pops forward (moves up by `--card-hover-lift`, same size, higher z-index, as in Figma 663); clicking a card opens its detail page. Each card has a slightly different tilt and they overlap. Keep the **flat, tilted-paper look**; no 3D (no perspective or rotateY). Card images per project are AI-generated (flat paper/poster look, no 3D render look). Size and tilts are tokens measured from Figma 663; all cards are evenly spaced (`--card-interval`). No category label on the list or on the detail hero (`category` stays in the frontmatter, not rendered). With reduced motion: no autoplay, horizontal scroll only, each project once.
- Carousel loop: only the projects in the collection, sorted by `order`. To add a project to the list, add `src/content/projects/<slug>.mdx` and its card PNG in `src/assets/cards/`; no code changes. Its detail page also needs its colours in `src/styles/tokens.css` (`[data-project="<slug>"]`). When the projects are too few to fill the window, the script repeats the whole set, so a project can be on screen twice. The copies are `aria-hidden` and not in the tab order.
- Carousel motion: one hand-written rAF loop in `ProjectList.astro`, a 2D port of the old site's book row. Constants are at the top of the script.
  - Enter: when the list covers half the viewport, the cards rise from below, left to right. It replays after the list has fully left the screen.
  - Each card follows its target with a spring (70 / 12, slight overshoot). Cards near the pointer lift together with a gaussian falloff (`--card-wave`). Only a hovered or focused project gets the full lift and comes to the front.
  - Drag, then inertia (friction 4), then snap to the nearest slot. Slots keep the card positions of Figma 663. A drag never clicks a card. The wave and hover come back when the mouse moves after the throw.
  - A horizontal wheel moves the track and then snaps; a vertical wheel scrolls the page.
  - After 3s without input the track drifts left (`--carousel-speed`). A hovered or focused project holds it.
- Landing → list: when the list section passes half the viewport, the background fades white → black (`--surface-fade`, 500ms). Instant with reduced motion.
- Landing ↔ list snapping: each is one full screen and the page snaps to one of them (CSS `scroll-snap-type: y mandatory` in `index.astro`). Off with reduced motion: normal scroll.
- The 3D stacked-plates scene from the animation reference (`docs/design/animation-reference.md`) is **out of scope**.

## Theming

- Landing and About are light. The project list and project detail sections are dark (black bg, white text). `data-surface` on `<html>` switches `--bg` / `--fg`, the header and the cursor effect: `dark` for black, `project` for the detail hero (`Layout` sets it when it gets a `project` slug).
- Per-project colours are switched with one attribute: `data-project="<slug>"` on the page root. It sets `--project-bg` / `--project-fg` (detail hero), `--project-accent` (header, cursor and figure accent on black; defaults to `--project-bg`) and `--project-label` (`( READ )`, lilac so far). Add a project theme in `src/styles/tokens.css`, not in components.
- Header blend (`mix-blend-mode: difference` + `filter: invert(1)` in `Header.astro`): light pages only. On dark and project colour pages (project list, project detail) turn both off and use the token colour directly.

## Custom cursor

Spec: `docs/design/design.md` §5. Use token names, not hex values.

- **The dot never hides text. Everywhere, always** (owner). Wherever the dot overlaps text (body, labels, links, HUD, captions, header, buttons, text in images), the text stays readable. Two mechanisms in `Cursor.astro`:
  - Targets (`data-cursor-target`): a recoloured copy of the text on top of the dot, clipped to the dot. These are the colour rules below; keep them.
  - Project list: the white dot is a difference blend; it inverts whatever is under it. No lens.
  - All other text on detail pages (hero and black sections): a lens under the dot (`--cursor-lens`, a `backdrop-filter`) turns the page there into black and white, and the dot is blended onto it (`--cursor-blend`). The background under the dot takes the colour of the dot; text shows black on dark pages and white on the detail hero. It also covers canvas text and the cards.
  - Light pages (landing, About) have no lens: every text there must be a target. New text on any page: check it under the dot.

- Dot: 25px. Colour by screen: landing `--cursor-color` (#FF0000); project list `--cursor-list-color` (#FFFFFF) with `mix-blend-mode: difference`, so it is white on black and inverts the cards; About #000000 (`about.astro` overrides `--cursor-color`); detail hero `--project-fg`; detail sections (black) `--project-accent`.
- Large display text ("Booki"): on hover the dot turns #000000, the whole text turns #FF3E21, and only the part under the dot shows #00C1DE. Implement the overlap with a cyan copy of the text on top, clipped by `clip-path: circle()` at the cursor position (`mix-blend-mode` can't produce exact colours). On the detail hero title (`data-cursor-target="title"`): the dot turns `--cursor-title-color` (#FFFFFF), the part of the title under it shows `--project-bg`, and the rest stays `--project-fg`. Elsewhere on the hero the dot is `--project-fg`.
- Hover starts when the dot circle overlaps the actual ink of a letter (or the `▲`), not its box. Then the whole text changes.
- `▲` and `( ABOUT )` on light pages, and `( PROJECTS )` and the contact links on About: same three-colour effect as the large text, dot still 25px. The dot sits above the header so it is not blended.
- `▲` and `( ABOUT )` on black pages: the dot keeps its colour, the part of the text under it turns #000000, and the rest takes the hover colour (#FF3E21 on the project list, where the dot is white, `--project-accent` on detail pages). Set by the `data-surface="dark"` tokens.
- `▲` and `( ABOUT )` on the detail hero: dot and text are both `--project-fg`; only the part of the text under the dot turns `--project-bg`.
- About text, and the timeline and skills next to it: same ink hit test. The dot stays #000000 and the part of the text under it turns `--cursor-text-overlap-color` (#FFFFFF); the rest keeps its colour. A target can override `--cursor-hover-text` and `--cursor-overlap-color` in its own styles.
- `( READ )` / `( CODE )` / `( CLOSE )`: same as the header links on black pages. The part under the dot turns #000000, the rest `--project-accent`.
- Project list cards: no cursor effect; the card reacts instead. The white difference dot inverts the card and its text under it, so both stay readable.
- `cursor: none` + one `position: fixed` element moved with `transform` in rAF. Disable on touch devices (`pointer: coarse`).

## Responsive

- No mobile design. Desktop layout is the reference; keep it fluid with the `vw`/`clamp()` type tokens.
- Below the stack breakpoint (proposed 1024px, `src/styles/tokens.css`), the detail page stacks **text above figure**, figure full width. Reduce particle counts in figures by about half there.
- Detail hero: title, index and side insets scale with the window at the 1920 ratio, with no minimum size.
- About: text size, side insets and top distance scale with the window at the 1920 ratio, with no minimum size.
- Other pages: keep the same layout, just scaled. Ask me before inventing a mobile-specific layout.

## Project detail page

- Tools line: `tools` in the frontmatter, bottom left of the hero in label size. Only tools the analysis itself uses, not those of the validation alone.
- Hero: title from `heroTitle` in the frontmatter (with `\n` for a line break), or `title` if it is not set; index from `order`. No category label (owner). No entrance animation.
- The page snaps like the landing: the hero and each section are one full screen (CSS `scroll-snap-type: y mandatory` with `scroll-snap-stop: always` in `[slug].astro`). One wheel or trackpad gesture moves exactly one screen: a wheel guard in the same file moves one screen on the first wheel input above a small threshold, ignores wheel input for 700ms, and after that ignores the decaying deltas of trackpad inertia until a delta rises again or a new gesture starts after a pause. The guard takes every wheel event with a vertical part, also mostly sideways ones: one event left to the browser interrupts the move and the snap pulls the page back. A `( READ )` that opens or closes during a move moves its target along. If a move does not scroll the page within 1s, the guard turns itself off and the CSS snap takes over. A section taller than the window (`( READ )` open in a low window) scrolls inside first, by wheel, trackpad and keys: the scroll stops at its bottom (or top, going up), also in the middle of a fling, and only a new gesture goes to the next screen. Going up into such a section shows its end first. No snap and no guard below 1024px or with reduced motion. Text and figure scroll together; no pinning, no scroll-scrubbing.
- **Content rule: a section must fit one screen, also with `( READ )` open.** Result: 1–3 sentences. `<Read>`: 2–3 short paragraphs, then one `<Pull>` and one `<Credit>`. The dev server warns in the browser console when a section is taller than the window. Check 1440×760 and 1920×960 (a real browser window), 1440×900 and 1920×1080. In a low window (under 800px high or flatter than 16:9) the figure gets smaller and the `--section-*` spacing tighter (media query in `tokens.css`); the text size stays.
- Hero → sections: when the first section passes half the viewport, the background fades to black (`--surface-fade`), and the header and cursor take `--project-accent`. Instant with reduced motion.
- Each section: number `001` with the `( CODE )` and `( READ )` labels on the same baseline, at the right edge of the text column; then title and result; figure on the right with a caption below. The number is automatic. In MDX:
  ```mdx
  <Section title="Short list," titleRest="big pilot." figure="demo" caption="Fig. 01 Title. One sentence.">
    Result in one to three sentences, with the **key number** in bold.
    <Read>
      Two or three short paragraphs: method, numbers, caveats.
      <Pull>One punchline.</Pull>
      <Credit>Data: [source](https://…), period, licence, aggregated</Credit>
    </Read>
  </Section>
  ```
- **Text hierarchy** (owner; replaces the single text style in Figma). Calm, with room around the text. Tokens only: `--size-*`, `--text-*` (colour), `--tracking-*`, `--leading-*`. Sizes are at 1920 / 1440.
  1. Eyebrow (the number `001`): 14px, `--text-dim`.
  2. Two-tone title: 50 / 37.5px, Extrabold, `title` in `--text-strong`, then the optional `titleRest` in `--text-title-rest`, always on a new line.
  3. Lede (the result): 28 / 21px, `--text-lede`, 32px under the title.
  4. Body (`<Read>`): 19 / 16px, `--text-body`, brighter than the lede. Lines of at most `--read-measure`.
  5. Bold emphasis (`**bold**`): Extrabold 800, `--text-strong`. 1–3 per section, on the numbers or words that carry the message.
  6. `<Pull>`: one punchline after the paragraphs of a `<Read>`. 32 / 26px, Extrabold, `--text-strong`.
  7. `<Credit>`: the source, 24px below `<Pull>` (16px in a low window). 12px, `--text-dim`. Links to the source and its licence in the same colour, underlined.
  8. Caption: 12px, `Fig. 0X Title.` in `--text-strong`, the rest in `--text-dim` (split automatically after the title). Lines of at most `--caption-measure`.
- `( READ )` is a button, not a link: it opens the `<Read>` text below the result and becomes `( CLOSE )` (`--read-duration`, instant with reduced motion). The figure does not move while text and figure are side by side. No `<Read>`, no label.
- `( CODE )` opens a dialog with the code that computed the result of that section: one plain sentence, one snippet, and a link to those lines on GitHub.
  - Snippets are verbatim, at most about 25 lines. Only whole lines may be left out, marked `# ...` in Python and `-- ...` in SQL. The first line shown is our comment with file and lines. The indentation that all lines share is taken off for display only, and that comment says so; the data files keep it. Never invent or edit code. The sentence says only what the lines shown do.
  - Coloured at build time with Astro's `<Code>` (Shiki, no client JS) and a theme of our tokens: comments and docstrings `--text-dim`, strings and numbers `--project-accent`, keywords `--text-strong` in Extrabold, the rest `--text-body`. Each part has its language, `python` or `sql`. Lines never wrap; long ones scroll sideways.
  - Links go to the pinned commit, not to `main`, so the line numbers stay right. When the commit changes, copy every snippet again.
  - A section without one computing snippet (a question, advice, limits) has no entry and no `( CODE )`.
  - Esc, `( CLOSE )` or a click outside closes it. The focus stays inside and goes back to the button. The page behind is `inert` and does not scroll. Fades with `--read-duration`, instant with reduced motion.
- Figure size/position in Figma is approximate. Implemented as: the whole area right of the 486px text column, to the page inset, and from the top of the section number down to the caption. No fixed ratio: the figure grows with the window height. Only when stacked (below 1024px) it is 16:9 (`--figure-ratio`).
- A figure draws from edge to edge of its canvas, with its left edge in line with the caption, and must work in any ratio, from wide and low to taller than wide.
- Caption format: `Fig. 0X Title. One or two sentences.` The caption is DOM text, not canvas text.

## Canvas animation system

Follow docs/design/figure-guide.md for every figure.

Goal: **a new figure is one file.** The shared runtime handles everything that is not drawing.

Shared runtime (`src/lib/canvas/`) handles:
- One `requestAnimationFrame` loop shared by all figures on the page; time-based (`dt`), never frame-count based.
- DPR scaling (at most 2) and resize (`ResizeObserver`), redraw on resize without restarting.
- In-view trigger (`IntersectionObserver`, start at ≥40% visible). Stop when fully offscreen and replay from the start on re-entry. Pause when the tab is hidden and resume from the same moment.
- `prefers-reduced-motion`: draw the final settled state once, no loop.
- Phase timeline: `enter → build → event → settle → idle`. Build and event run once per entry; idle is a cheap, low-amplitude loop.
- Easing helpers: easeOutCubic (enter/draw), easeInOutCubic (state moves), linear (drift). Stagger 30–60 ms. No overshoot or bounce.
- Reading colour tokens from CSS variables.

A figure file (`src/figures/<name>.ts`) only defines:
- `durations`: ms for each phase,
- `setup({ width, height, compact, random })`: returns the positions; runs again on resize,
- `draw(ctx, state, { progress, elapsed, idle, still, colors })`: one frame, from its arguments only (no memory of earlier frames). `still` is true for the one settled picture with reduced motion,
- `ariaLabel`: what the figure shows.

It is the default export, wrapped in `defineFigure`. The runtime loads the label font before a figure starts, so `draw` can use text right away.

Visual vocabulary (from `docs/design/animation-reference.md`): small dots (2–4px), 1px lines, dashed lines for pending, small uppercase labels. Monochrome ink + **one accent per figure**, used for meaning only (default: the project accent). Glow only on accent elements, sparingly.

No figure panel: the canvas is transparent on the page's black (`--dark-bg`). Never fill a background or draw a frame. Grid lines fade out toward the figure edges; draw them with `drawGridLine` from `src/lib/canvas/grid.ts`.

Accessibility and performance:
- Every canvas has `role="img"` and an `aria-label`. Captions are DOM text. HUD readouts and labels may be drawn on the canvas; their final values go in `ariaLabel`.
- Keep draw time under ~1 ms per frame on a mid-range laptop. No allocations in the hot loop.

**Workflow for a new figure or page:** (1) one sentence on what it shows, (2) pick one verb (no repeats within a project; phases only when order matters), (3) the code. Wait for my OK after step 2 if the idea is new.

## Copy tone

Short and factual. No hype, no buzzwords, no exclamation marks. Numbers over adjectives.

- **Write for readers with no domain background.** Plain words. No jargon and no abbreviations such as "pp" or "CI".
- **Always intriguing.** Every text makes the reader want to read on.
- **Section titles are punchlines**, not topic labels.
- **Project detail is result-first.** One section = one screen = one message.

## Assumed (confirm before relying on)

- Stack breakpoint 1024px is a proposal.
- Figure accent defaults to the project accent.
- The font for small labels inside figures (the reference uses monospace) is not decided; default to ES Allianz via `--font-label`.
