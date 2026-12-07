import { registration } from '../data/airbnb';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 05 of Airbnb. Main verb: scan. A grid of 5,540 cells, one per short-stay listing. A beam
 * keeps crossing it from left to right. 367 show no registration number: they stand in four
 * stacks, one per borough, and where they were in the grid a cell flashes in the accent as the
 * beam passes. Most of them are Manhattan's.
 */

const CELLS = registration.shortStay;
const COLUMNS = 92;
const ROWS = Math.ceil(CELLS / COLUMNS); // 61; the last row is not full
const FOUND = registration.noNumber;
const TOTAL = CELLS.toLocaleString('en-US');
// Listings per borough. Manhattan: 315, as verified. The others: their share of the 367, rounded
// to whole listings (6.8% of 367 = 24.96 -> 25, 5.2% -> 19, 2.2% -> 8). Together: 367.
const STACKS = Object.entries(registration.byBorough).map(([borough, share]) => ({
  count: borough === 'Manhattan' ? registration.manhattanCount : Math.round((share / 100) * FOUND),
  label: borough.toUpperCase(),
}));
const STACK_LABELS = STACKS.map(({ label, count }) => `${label}  ${count}`);
const STACK_COLUMNS = 21; // cells in a row of a stack
const KEYS = ['CHECKED', 'NO NUMBER', 'MANHATTAN'];
const BEAM = 'CHECK';
const BRACKET = 'NO NUMBER SHOWN';

/** The same numbers on every load. */
function sequence(seed: number) {
  let value = seed;
  return () => (value = (value * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
// Where in the grid the cells that show no number are is for the eye only: the data has the
// counts per borough, not the place of a listing in this grid. The stacks hold the verified
// counts. In the order they join their stacks.
const FOUND_CELLS = (() => {
  const next = sequence(11);
  const cells = new Set<number>();
  while (cells.size < FOUND) cells.add(Math.floor(next() * CELLS));
  return [...cells];
})();
const IS_FOUND = new Uint8Array(CELLS);
for (const cell of FOUND_CELLS) IS_FOUND[cell] = 1;

// Once, s: the grid lights and the 367 fly to their stacks, within 2 s.
const SHOW = 0.5;
const FLY_AT = 0.3;
const FLY = 0.8; // a cell, to its stack
const FLY_STEP = 0.6 / FOUND; // all of them leave within 0.6 s
const DONE = FLY_AT + 0.6 + FLY;
// After that: the beam, pass after pass.
const SWEEP = 6; // s
const FLASH = 0.7; // s, a cell without a number after the beam has passed it

export default defineFigure({
  ariaLabel:
    'A grid of 5,540 cells, one for each short-stay listing, checked by a beam from left to right. 367 show no registration number. They gather in four stacks: Manhattan 315, Brooklyn 25, Queens 19, the Bronx 8. Manhattan holds 85.8% of them.',
  // The readout and the grid fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { textSize, cap, space1, space2, space3, space5, widthOf } = tokens;
    const beamY = readoutHeight(tokens, KEYS.length) + space5 + cap; // the name of the beam
    const gridTop = Math.round(beamY + space2);
    const gridWidth = Math.floor((width * 2) / 3 - space5);
    const gridHeight = Math.max(Math.floor(height - gridTop), 1); // also before the first layout
    const edgesX = Array.from({ length: COLUMNS + 1 }, (_, i) => Math.round((i * gridWidth) / COLUMNS));
    const edgesY = Array.from({ length: ROWS + 1 }, (_, i) => Math.round((i * gridHeight) / ROWS));
    const gapX = gridWidth / COLUMNS >= 4 ? 1 : 0;
    const gapY = gridHeight / ROWS >= 4 ? 1 : 0;
    const cellWidth = Math.max(Math.floor(gridWidth / COLUMNS) - gapX, 1);
    const cellHeight = Math.max(Math.floor(gridHeight / ROWS) - gapY, 1);

    // Right third: a bracket with its name, and in it the stacks, each under its own name.
    const bracketX = Math.round((width * 2) / 3) + 0.5;
    const stackX = bracketX + space3;
    const pitchX = Math.min(cellWidth + gapX, Math.floor((width - stackX) / STACK_COLUMNS));
    const pitchY = cellHeight + gapY;
    const stackTop: number[] = [];
    let at = gridTop + textSize + space3; // below the name of the bracket
    for (const { count } of STACKS) {
      at += cap + space2;
      stackTop.push(at);
      at += Math.ceil(count / STACK_COLUMNS) * pitchY + space3 + space1;
    }

    // Each found cell: where it is in the grid, and where in its stack.
    const fromX = new Float32Array(FOUND);
    const fromY = new Float32Array(FOUND);
    const toX = new Float32Array(FOUND);
    const toY = new Float32Array(FOUND);
    let stack = 0;
    let inStack = 0;
    for (let i = 0; i < FOUND; i++) {
      if (inStack === STACKS[stack].count) {
        stack++;
        inStack = 0;
      }
      const cell = FOUND_CELLS[i];
      fromX[i] = edgesX[cell % COLUMNS];
      fromY[i] = gridTop + edgesY[Math.floor(cell / COLUMNS)];
      toX[i] = stackX + (inStack % STACK_COLUMNS) * pitchX;
      toY[i] = stackTop[stack] + Math.floor(inStack / STACK_COLUMNS) * pitchY;
      inStack++;
    }

    return {
      ...tokens,
      beamY,
      gridTop,
      gridWidth,
      gridHeight,
      edgesX,
      edgesY,
      gapX,
      gapY,
      cellWidth,
      cellHeight,
      flyWidth: Math.min(cellWidth, pitchX - (gapX || 1)),
      bracketX,
      bracketBottom: at - space3,
      stackX,
      stackTop,
      fromX,
      fromY,
      toX,
      toY,
      // The grid, drawn once per colour: all cells unchecked, and all cells checked.
      sheets: { key: '', scale: 1, empty: null as HTMLCanvasElement | null, lit: null as HTMLCanvasElement | null },
      keyWidth: readoutKeyWidth(tokens, KEYS),
      values: ['', String(FOUND), `${registration.byBorough.Manhattan}%`],
      checked: { count: -1, text: '' },
      beamWidth: widthOf(BEAM),
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { gridTop, gridWidth, gridHeight, edgesX, edgesY, sheets, fromX, fromY, toX, toY } = state;
    const { tracking, cap, space1, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: the whole grid checked, the 367 in their stacks
    const time = idle;
    const back = 0;
    const sweeping = !still && time >= DONE;
    const pass = sweeping ? (time - DONE) % SWEEP : 0; // s into this pass of the beam
    const beamX = Math.round((pass / SWEEP) * gridWidth);

    // The two sheets of the grid. Not in the loop: only when the colours change. A cell that
    // shows no number is left out of the checked sheet: it is drawn on its own.
    const key = `${colors.ink}|${gridWidth}|${gridHeight}`;
    if (sheets.key !== key) {
      const scale = devicePixelRatio > 1 ? 2 : 1;
      const sheet = (alpha: number, withFound: boolean) => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(gridWidth * scale, 1);
        canvas.height = gridHeight * scale;
        const sheetCtx = canvas.getContext('2d')!;
        sheetCtx.scale(scale, scale);
        sheetCtx.fillStyle = colors.ink;
        sheetCtx.globalAlpha = alpha;
        for (let cell = 0; cell < CELLS; cell++) {
          if (!withFound && IS_FOUND[cell]) continue;
          const column = cell % COLUMNS;
          const row = (cell - column) / COLUMNS;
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
      sheets.empty = sheet(0.1, true);
      sheets.lit = sheet(0.32, false);
    }

    ctx.globalAlpha = shown;
    ctx.drawImage(sheets.empty!, 0, gridTop, gridWidth, gridHeight);
    // Checked cells: all of them.
    ctx.globalAlpha = shown * (still ? 1 : clamp01(time / SHOW));
    ctx.drawImage(sheets.lit!, 0, gridTop, gridWidth, gridHeight);

    // The cells that show no number, in the accent: in the grid once the beam has passed them,
    // then on their way to their stack.
    ctx.fillStyle = colors.accent;
    ctx.globalAlpha = shown;
    for (let i = 0; i < FOUND; i++) {
      const flown = still
        ? 1
        : easeInOutCubic(clamp01((time - FLY_AT - i * FLY_STEP) / FLY)) * (1 - back);
      ctx.fillRect(
        lerp(fromX[i], toX[i], flown),
        lerp(fromY[i], toY[i], flown),
        lerp(state.cellWidth, state.flyWidth, flown),
        state.cellHeight,
      );
    }

    // Where they were in the grid: a flash as the beam passes.
    if (sweeping) {
      for (let i = 0; i < FOUND; i++) {
        const since = ((beamX - fromX[i]) / gridWidth) * SWEEP; // s since the beam passed
        if (since < 0 || since >= FLASH) continue;
        ctx.globalAlpha = shown * (1 - since / FLASH);
        ctx.fillRect(fromX[i], fromY[i], state.cellWidth, state.cellHeight);
      }
    }

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineWidth = 1;

    // The beam, with its name. Soft at both ends of its way.
    if (sweeping) {
      const fade = clamp01(pass / 0.3) * clamp01((SWEEP - pass) / 0.3);
      ctx.globalAlpha = shown * fade;
      ctx.fillStyle = colors.accent;
      ctx.fillRect(beamX, gridTop - space1, 1.5, gridHeight + space1);
      ctx.fillText(BEAM, Math.min(beamX, gridWidth - state.beamWidth), state.beamY);
    }

    // The bracket and the names of the stacks, once the cells arrive.
    const arrived = still ? 1 : clamp01((time - FLY_AT) / 0.5) * (1 - back);
    if (arrived > 0) {
      ctx.globalAlpha = shown * arrived;
      ctx.strokeStyle = colors.dim;
      ctx.beginPath();
      ctx.moveTo(state.bracketX + space1, gridTop + 0.5);
      ctx.lineTo(state.bracketX, gridTop + 0.5);
      ctx.lineTo(state.bracketX, Math.round(state.bracketBottom) + 0.5);
      ctx.lineTo(state.bracketX + space1, Math.round(state.bracketBottom) + 0.5);
      ctx.stroke();
      ctx.fillStyle = colors.ink;
      ctx.fillText(BRACKET, state.stackX, gridTop + cap + space1);
      ctx.fillStyle = colors.dim;
      for (let s = 0; s < STACKS.length; s++) {
        ctx.fillText(STACK_LABELS[s], state.stackX, state.stackTop[s] - space2);
      }
    }

    // Readout: the cells checked run up to 5,540 and stay there.
    const checked = still ? CELLS : Math.round(clamp01(time / DONE) * CELLS);
    if (checked !== state.checked.count) {
      state.checked.count = checked;
      state.checked.text = `${checked.toLocaleString('en-US')}/${TOTAL}`;
    }
    state.values[0] = state.checked.text;
    drawReadout(ctx, state, colors, shown, KEYS, state.values, state.keyWidth);
  },
});
