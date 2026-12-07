import { orderThresholds, orders } from '../data/online-retail';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 02 of Online Retail. Main verb: slide. Four rows, four order sizes. In each row a marker
 * starts at the share of orders above that size and slides to their share of sales, on one scale
 * from 0 to 100%. The marker goes far: few orders, much of the sales. The markers stay; small
 * dots keep running along each trail, from the orders to the sales.
 */

const ROWS = orderThresholds.map(({ over, ordersPct, salesPct }) => ({
  label: `OVER £${over.toLocaleString('en-US')}`,
  from: ordersPct,
  to: salesPct,
  fromLabel: `${ordersPct}%`,
  toLabel: `${salesPct}%`,
}));
const FIRST = ROWS[0];
const KEYS = ['ORDERS', 'TYPICAL ORDER', 'AVERAGE'];
const VALUES = [`${FIRST.fromLabel}  →  SALES  ${FIRST.toLabel}`, `£${orders.median}`, `£${orders.mean}`];
const POLES = ['SHARE OF ORDERS', 'SHARE OF SALES'];
const NUMBERS = [0, 25, 50, 75, 100];
const NUMBER_LABELS = NUMBERS.map((share) => `${share}%`);

// Once, s: all markers there within 2 s.
const LEAD = 0.1;
const PER_ROW = 0.3; // from one row to the next
const SLIDE = 0.7;
const HELD_AT = LEAD + PER_ROW * (ROWS.length - 1) + SLIDE;
// After that, on each trail: dots from the tick to the marker. For the eye only.
const FLOW = 3; // dots
const FLOW_SPEED = 0.45; // of the trail, per s
const DOT = 4; // px, radius of a marker

export default defineFigure({
  ariaLabel:
    'Four order sizes, each with the share of orders above it and their share of sales, on one scale from 0 to 100%. Over £500: 24.65% of orders, 66.95% of sales. Over £1,000: 9.16% of orders, 46.65% of sales. Over £5,000: 0.92% of orders, 16.72% of sales. Over £10,000: 0.26% of orders, 8.33% of sales. The typical order is £303.78, the average £521.05.',
  // The readout and the scale fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { cap, space1, space2, space3, space5 } = tokens;
    // Top to bottom: readout, the two poles, the rows, the axis with its numbers.
    const polesY = readoutHeight(tokens, KEYS.length) + space5 + cap;
    const rowsTop = polesY + space3;
    const axisY = Math.round(height - cap - space2 - space1);
    const rowHeight = (axisY - rowsTop) / ROWS.length;
    const scale = (width - 1 - DOT) / 100; // px per percent; 0% a marker's radius from the edge
    return {
      ...tokens,
      width,
      polesY,
      rowsTop,
      axisY,
      numberY: height - 1,
      trackY: ROWS.map((_, row) => Math.round(rowsTop + (row + 0.55) * rowHeight)),
      fromX: ROWS.map(({ from }) => DOT + from * scale),
      toX: ROWS.map(({ to }) => DOT + to * scale),
      numberX: NUMBERS.map((share) => Math.round(DOT + share * scale)),
      keyWidth: readoutKeyWidth(tokens, KEYS),
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { width, axisY, trackY, fromX, toX, numberX } = state;
    const { tracking, cap, space1, space2, space3 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: all markers at the share of sales, with their trails
    const time = still ? HELD_AT : idle;
    const kept = 1;

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineWidth = 1;

    // The scale: a guide and a number at every quarter; the two poles above.
    for (let i = 0; i < NUMBERS.length; i++) {
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.grid;
      ctx.fillRect(numberX[i], state.rowsTop, 1, axisY - state.rowsTop);
      ctx.fillStyle = colors.dim;
      ctx.textAlign = i === 0 ? 'left' : i === NUMBERS.length - 1 ? 'right' : 'center';
      const pull = i === 0 ? 0 : i === NUMBERS.length - 1 ? tracking + 1 : tracking / 2;
      ctx.fillText(NUMBER_LABELS[i], numberX[i] + pull, state.numberY);
    }
    ctx.textAlign = 'left';
    ctx.fillText(POLES[0], 0, state.polesY);
    ctx.textAlign = 'right';
    ctx.fillText(POLES[1], width + tracking, state.polesY);
    ctx.textAlign = 'left';

    for (let row = 0; row < ROWS.length; row++) {
      const { label, fromLabel, toLabel } = ROWS[row];
      const y = trackY[row];
      const slid = (still ? 1 : easeInOutCubic(clamp01((time - LEAD - row * PER_ROW) / SLIDE))) * kept;
      const x = lerp(fromX[row], toX[row], slid);
      const color = row === 0 ? colors.accent : colors.ink;

      // The track, the name of the row above it.
      ctx.globalAlpha = shown * 0.5;
      ctx.fillStyle = colors.dim;
      ctx.fillRect(0, y, width, 1);
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.ink;
      ctx.fillText(label, 0, y - space3 - space1);

      // Share of orders: a hollow tick that stays, with its number below.
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.arc(fromX[row], y + 0.5, DOT - 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = colors.dim;
      ctx.fillText(fromLabel, Math.max(fromX[row] - DOT, 0), y + space3 + cap);

      // The marker and its trail; at the end, the share of sales.
      ctx.fillStyle = color;
      ctx.fillRect(fromX[row] + DOT, y - 0.5, Math.max(x - fromX[row] - DOT, 0), 2);
      ctx.beginPath();
      ctx.arc(x, y + 0.5, DOT, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = shown * clamp01(slid * 5 - 4);
      ctx.fillText(toLabel, toX[row] + DOT + space2, y + 0.5 + cap / 2);

      // The flow along the trail.
      if (still || slid < 1) continue;
      for (let k = 0; k < FLOW; k++) {
        const way = (idle * FLOW_SPEED + k / FLOW + row * 0.21) % 1;
        ctx.globalAlpha = shown * clamp01(way * 6) * clamp01((1 - way) * 6);
        ctx.beginPath();
        ctx.arc(lerp(fromX[row] + DOT, toX[row] - DOT, way), y + 0.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
  },
});
