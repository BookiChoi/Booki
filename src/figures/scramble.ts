import { halves, shuffle } from '../data/netflix';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 05 of Netflix. Main verb: scramble. The seven half-years, in a row, are shuffled into new
 * orders, fast and then slower. Below them a grid of 5,040 cells, one per possible order, fills as
 * the orders are tried. 24 cells pass at 1.5 points; none passes at 2. Then the grid empties,
 * column by column, and it starts again.
 */

const COUNT = halves.length;
const COLUMNS = 84;
const ROWS = shuffle.orders / COLUMNS; // 60
const ORDERS = shuffle.orders;
const TOTAL = ORDERS.toLocaleString('en-US');
const KEYS = ['ORDERS TRIED', 'PASS AT 2 PTS', 'PASS AT 1.5 PTS', 'AS STRONG AS THE REAL ORDER'];
const AS_STRONG = `ABOUT ${Math.round(shuffle.p * 100)} OF EVERY 100`; // 0.138 -> 14
const NONE_PASS = 'NONE PASS';
const PASS_COUNTS = Array.from({ length: shuffle.passAt1_5 + 1 }, (_, n) => String(n));
const GLYPHS = ['H', '1', '2', '0', '3', '4', '5', '6'];

/** The same numbers on every load. */
function sequence(seed: number) {
  let value = seed;
  return () => (value = (value * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

// Which cells pass at 1.5 points is for the eye only: the data has their number, 24, not which
// orders they are.
const PASS_CELLS = (() => {
  const next = sequence(7);
  const cells = new Set<number>();
  while (cells.size < shuffle.passAt1_5) cells.add(Math.floor(next() * ORDERS));
  return [...cells].sort((a, b) => a - b);
})();

// One round, s.
const FILL = 8;
const HOLD = 3;
const EMPTY = 1.3; // the grid empties from the left, the labels go back to the true order
const COLUMN_FADE = 0.4;
const REST = 0.6;
const ROUND = FILL + HOLD + EMPTY + REST;
const MOVE = 0.24; // a label, to its new place
// Shuffles: fast, then slower. Each is a new order of the seven labels; the first is the true one.
const SHUFFLE_AT: number[] = [];
for (let at = 0.35, gap = 0.3; at < FILL - 0.4; at += gap, gap *= 1.22) SHUFFLE_AT.push(at);
const ORDER_OF = (() => {
  const next = sequence(3);
  const orders = [halves.map((_, i) => i)];
  for (let k = 0; k < SHUFFLE_AT.length; k++) {
    const order = [...orders[k]];
    for (let i = COUNT - 1; i > 0; i--) {
      const other = Math.floor(next() * (i + 1));
      [order[i], order[other]] = [order[other], order[i]];
    }
    orders.push(order);
  }
  return orders;
})();

export default defineFigure({
  ariaLabel:
    'The seven half-years, shuffled into new orders. Below them a grid of 5,040 cells, one for each possible order. Orders tried: 5,040. Orders in which a genre passes at 2 points: 0. At 1.5 points: 24. A swing as strong as in the real order shows up in about 14 of every 100 orders. None pass.',
  // The readout and the empty grid fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { cap, space2, space4, space5, token } = tokens;
    // The half-years: larger and heavier than the labels. --size-body is a clamp(), so the
    // browser works it out.
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;font-size:var(--size-body)';
    document.body.append(probe);
    const nameSize = parseFloat(getComputedStyle(probe).fontSize);
    probe.remove();
    const nameFont = `${token('--weight-extrabold')} ${nameSize}px ${token('--font-label')}`;
    const measure = document.createElement('canvas').getContext('2d')!;
    measure.font = nameFont;
    const nameY = readoutHeight(tokens, KEYS.length) + space5 + nameSize;
    const gridTop = Math.round(nameY + space4);
    const gridHeight = Math.max(Math.floor(height - gridTop), 1); // also before the first layout

    // Cells: whole pixels, with a gap when they are large enough.
    const edgesX = Array.from({ length: COLUMNS + 1 }, (_, i) => Math.round((i * width) / COLUMNS));
    const edgesY = Array.from({ length: ROWS + 1 }, (_, i) => Math.round((i * gridHeight) / ROWS));
    const gapX = width / COLUMNS >= 4 ? 1 : 0;
    const gapY = gridHeight / ROWS >= 4 ? 1 : 0;

    return {
      ...tokens,
      width,
      nameFont,
      nameY,
      slotX: halves.map((_, i) => ((i + 0.5) * width) / COUNT),
      // Per label: its width, and where each of its letters starts.
      nameWidth: halves.map((half) => measure.measureText(half).width),
      letterX: halves.map((half) =>
        [...half].map((_, i) => measure.measureText(half.slice(0, i)).width),
      ),
      gridTop,
      gridHeight,
      edgesX,
      edgesY,
      gapX,
      gapY,
      // The grid, drawn once per colour: all cells empty, and all cells filled.
      sheets: { key: '', scale: 1, empty: null as HTMLCanvasElement | null, full: null as HTMLCanvasElement | null },
      keyWidth: readoutKeyWidth(tokens, KEYS),
      values: ['', String(shuffle.passAt2), '', AS_STRONG],
      tried: { count: -1, text: '' },
      swatch: cap,
      swatchGap: space2,
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { width, gridTop, gridHeight, edgesX, edgesY, sheets, slotX } = state;
    const { textSize, tracking, cap, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: the full grid, the half-years in their true order
    const time = still ? FILL : idle % ROUND;

    // The two sheets of the grid. Not in the loop: only when the colours change.
    const key = `${colors.ink}|${colors.accent}|${width}|${gridHeight}`;
    if (sheets.key !== key) {
      const scale = devicePixelRatio > 1 ? 2 : 1;
      const sheet = (alpha: number, passAlpha: number) => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(Math.ceil(width * scale), 1);
        canvas.height = gridHeight * scale;
        const sheetCtx = canvas.getContext('2d')!;
        sheetCtx.scale(scale, scale);
        let pass = 0;
        for (let cell = 0; cell < ORDERS; cell++) {
          const column = cell % COLUMNS;
          const row = (cell - column) / COLUMNS;
          const passes = PASS_CELLS[pass] === cell;
          if (passes) pass++;
          sheetCtx.fillStyle = passes && passAlpha ? colors.accent : colors.ink;
          sheetCtx.globalAlpha = passes && passAlpha ? passAlpha : alpha;
          sheetCtx.fillRect(
            edgesX[column],
            edgesY[row],
            edgesX[column + 1] - edgesX[column] - state.gapX,
            edgesY[row + 1] - edgesY[row] - state.gapY,
          );
        }
        return canvas;
      };
      sheets.key = key;
      sheets.scale = scale;
      sheets.empty = sheet(0.1, 0);
      sheets.full = sheet(0.32, 0.85);
    }
    const { scale } = sheets;
    const full = sheets.full!;

    // Orders tried so far: fast, then slower, like the shuffles.
    const filled = 1 - (1 - clamp01(time / FILL)) ** 2;
    const tried = Math.min(Math.floor(filled * ORDERS), ORDERS);
    const emptying = time - FILL - HOLD; // s

    ctx.globalAlpha = shown;
    ctx.drawImage(sheets.empty!, 0, gridTop, width, gridHeight);
    if (emptying <= 0) {
      // Whole rows, then the row that is being filled.
      const rows = Math.floor(tried / COLUMNS);
      const rest = tried - rows * COLUMNS;
      if (rows) {
        ctx.drawImage(full, 0, 0, width * scale, edgesY[rows] * scale, 0, gridTop, width, edgesY[rows]);
      }
      if (rest) {
        const rowHeight = edgesY[rows + 1] - edgesY[rows];
        ctx.drawImage(
          full,
          0,
          edgesY[rows] * scale,
          edgesX[rest] * scale,
          rowHeight * scale,
          0,
          gridTop + edgesY[rows],
          edgesX[rest],
          rowHeight,
        );
      }
    } else {
      // The grid empties column by column, from the left.
      for (let column = 0; column < COLUMNS; column++) {
        const start = (column / COLUMNS) * (EMPTY - COLUMN_FADE);
        const alpha = 1 - clamp01((emptying - start) / COLUMN_FADE);
        if (alpha <= 0) continue;
        const columnWidth = edgesX[column + 1] - edgesX[column];
        ctx.globalAlpha = shown * alpha;
        ctx.drawImage(
          full,
          edgesX[column] * scale,
          0,
          columnWidth * scale,
          gridHeight * scale,
          edgesX[column],
          gridTop,
          columnWidth,
          gridHeight,
        );
      }
    }

    // The half-years. Each moves to its place in the current order; its letters scramble on the way.
    let shuffles = 0;
    while (shuffles < SHUFFLE_AT.length && time >= SHUFFLE_AT[shuffles]) shuffles++;
    const back = emptying > 0 && !still; // to the true order, for the next round
    const from = still ? ORDER_OF[0] : ORDER_OF[back ? shuffles : Math.max(shuffles - 1, 0)];
    const to = still || back ? ORDER_OF[0] : ORDER_OF[shuffles];
    const since = back ? emptying : shuffles ? time - SHUFFLE_AT[shuffles - 1] : MOVE;
    const moving = still ? 1 : clamp01(since / MOVE);
    const eased = easeInOutCubic(moving);
    const flicker = Math.floor(time * 30);
    ctx.font = state.nameFont;
    ctx.letterSpacing = '0px';
    ctx.textAlign = 'left';
    ctx.fillStyle = colors.ink;
    ctx.globalAlpha = shown;
    for (let i = 0; i < COUNT; i++) {
      const x = lerp(slotX[from[i]], slotX[to[i]], eased) - state.nameWidth[i] / 2;
      if (moving >= 1) {
        ctx.fillText(halves[i], x, state.nameY);
        continue;
      }
      const letters = state.letterX[i];
      for (let letter = 0; letter < letters.length; letter++) {
        if (halves[i][letter] === ' ') continue;
        const pick = (i * 7 + letter * 13 + flicker * 5 + shuffles * 3) % GLYPHS.length;
        ctx.fillText(GLYPHS[pick], x + letters[letter], state.nameY);
      }
    }

    // Readout. The orders tried run to 5,040 and stop; the passes at 1.5 are counted as their
    // cells fill.
    if (tried !== state.tried.count) {
      state.tried.count = tried;
      state.tried.text = `${tried.toLocaleString('en-US')}/${TOTAL}`;
    }
    let passes = 0;
    while (passes < PASS_CELLS.length && PASS_CELLS[passes] < tried) passes++;
    const emptied = emptying > 0 && !still;
    state.values[0] = emptied ? `0/${TOTAL}` : state.tried.text;
    state.values[2] = emptied ? PASS_COUNTS[0] : PASS_COUNTS[passes];
    drawReadout(ctx, state, colors, shown, KEYS, state.values, state.keyWidth);
    // The colour of the cells that pass at 1.5, beside their count.
    ctx.fillStyle = colors.accent;
    ctx.globalAlpha = shown * 0.85;
    ctx.fillRect(
      state.keyWidth - state.swatchGap - state.swatch,
      textSize + 2 * (textSize + space2) - cap,
      state.swatch,
      state.swatch,
    );

    // The state word, once all orders are tried.
    const held = still ? 1 : clamp01((time - FILL) / 0.4) * (1 - clamp01(emptying / 0.4));
    if (held > 0) {
      ctx.globalAlpha = shown * held;
      ctx.fillStyle = colors.ink;
      ctx.textAlign = 'right';
      ctx.fillText(NONE_PASS, width + tracking, textSize);
      ctx.textAlign = 'left';
    }
  },
});
