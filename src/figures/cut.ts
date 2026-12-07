import { cancelRule, monthly } from '../data/online-retail';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 03 of Online Retail. Main verb: cut. Sales per month as bars. January and December 2011
 * start as they were before the rule; a line cuts the sales cancelled on the same day off the top
 * of both, the slices lift off and the bars are what they are now. The biggest order was in the
 * December slice. For the other months only the values after the rule are known.
 */

const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const BEFORE: Record<string, number> = cancelRule.before;
const BARS = monthly.map(({ month, sales }) => ({
  label: MONTH_NAMES[Number(month.slice(5)) - 1],
  after: sales,
  before: BEFORE[month] ?? 0, // known for two months only
}));
const CUT = BARS.map((_, i) => i).filter((i) => BARS[i].before > 0);
const LAST = BARS.length - 1; // December 2011: the month of the biggest order
const pounds = (value: number, digits = 0) =>
  `£${value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
const LEADER = `${pounds(cancelRule.biggestOrder, 2)} · ORDERED ${cancelRule.orderedAt.slice(11)} · CANCELLED ${cancelRule.cancelledAt.slice(11)}`;
const NOTE = 'OTHER MONTHS: AFTER ONLY';
const KEYS = ['REMOVED', '', 'STATE'];
const STATES = ['BEFORE', 'AFTER'];

// One scale, pounds per month.
const HIGH = 1600000;
const NUMBERS = [0, 400000, 800000, 1200000, 1600000];
const NUMBER_LABELS = NUMBERS.map((value) => (value ? `£${value / 1e6}M` : '£0'));

// One round, s.
const LEAD = 1.4; // before
const SLICE = 0.6; // the line, across the two bars
const LIFT = 0.9; // the slices lift off and fade
const HOLD = 2;
const RETURN = 0.8;
const AFTER_AT = LEAD + SLICE;
const RETURN_AT = AFTER_AT + LIFT + HOLD;
const ROUND = RETURN_AT + RETURN + 0.4;

export default defineFigure({
  ariaLabel:
    'Sales per month, December 2010 to December 2011, on a scale from £0 to £1.6M. Removing sales cancelled on the same day, 600 rows worth £294,683, lowers January 2011 from £691,365 to £613,607 and December 2011 from £638,793 to £469,785. The December slice held the biggest order: £168,469.60, ordered at 09:15 and cancelled at 09:27. For the other months only the values after the rule are known.',
  // The readout and the axis fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { cap, space1, space2, space3, space5, widthOf } = tokens;
    const left = Math.ceil(widthOf(NUMBER_LABELS[NUMBER_LABELS.length - 1]) + space3);
    // Top to bottom: readout, the line of the leader, the plot, the months.
    const leaderY = readoutHeight(tokens, KEYS.length) + space5 + cap;
    const top = Math.round(leaderY + space3) + 0.5; // HIGH
    const base = Math.round(height - cap - space3) + 0.5; // £0
    const pitch = (width - left) / BARS.length;
    const barWidth = Math.max(Math.round(pitch * 0.6), 2);
    const y = (value: number) => lerp(base, top, value / HIGH);
    const monthWidth = Math.max(...MONTH_NAMES.map(widthOf));
    return {
      ...tokens,
      width,
      left,
      leaderY,
      top,
      base,
      barWidth,
      barX: BARS.map((_, i) => Math.round(left + (i + 0.5) * pitch - barWidth / 2)),
      afterY: BARS.map(({ after }) => Math.round(y(after))),
      beforeY: BARS.map(({ before }) => Math.round(y(before))),
      guideY: NUMBERS.map((value) => Math.round(y(value)) + 0.5),
      // One letter per month where three do not fit.
      labels: BARS.map(({ label }) => (pitch < monthWidth + space2 ? label[0] : label)),
      monthY: height - 1,
      noteWidth: widthOf(NOTE),
      keyWidth: readoutKeyWidth(tokens, KEYS),
      values: [`${cancelRule.rowsRemoved} ROWS`, pounds(cancelRule.salesRemoved), ''],
      dash: [space1, space1],
      solid: [] as number[],
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { width, left, base, barWidth, barX, afterY, beforeY, guideY } = state;
    const { tracking, cap, space1, space2, space5 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: after, with dashed ghosts of the two slices
    const time = still ? RETURN_AT : idle % ROUND;
    const returned = still ? 0 : easeInOutCubic(clamp01((time - RETURN_AT) / RETURN));
    const sliced = still ? 1 : clamp01((time - LEAD) / SLICE) * (1 - returned); // the line, across
    const lifted = (still ? 1 : easeInOutCubic(clamp01((time - AFTER_AT) / LIFT))) * (1 - returned);

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineWidth = 1;

    // Guides and numbers of the sales axis.
    for (let i = 0; i < guideY.length; i++) {
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.grid;
      ctx.fillRect(left, guideY[i] - 0.5, width - left, 1);
      ctx.fillStyle = colors.dim;
      ctx.fillText(NUMBER_LABELS[i], 0, guideY[i] + cap / 2);
    }

    // The months. Only the two with a known value before the rule are bright.
    ctx.textAlign = 'center';
    for (let i = 0; i < BARS.length; i++) {
      const known = BARS[i].before > 0;
      ctx.globalAlpha = shown * (known ? 0.9 : 0.3);
      ctx.fillStyle = colors.ink;
      ctx.fillRect(barX[i], afterY[i], barWidth, base - afterY[i]);
      ctx.globalAlpha = shown;
      ctx.fillStyle = known ? colors.ink : colors.dim;
      ctx.fillText(state.labels[i], barX[i] + barWidth / 2 + tracking / 2, state.monthY);
    }
    ctx.textAlign = 'left';

    for (const i of CUT) {
      const sliceHeight = afterY[i] - beforeY[i];
      // The slice: sales cancelled on the same day. It lifts off and fades; a dashed ghost stays.
      if (lifted < 1) {
        ctx.globalAlpha = shown * 0.9 * (1 - lifted);
        ctx.fillStyle = colors.ink;
        ctx.fillRect(barX[i], beforeY[i] - lifted * space5, barWidth, sliceHeight);
      }
      if (lifted > 0) {
        ctx.globalAlpha = shown * lifted;
        ctx.strokeStyle = colors.dim;
        ctx.setLineDash(state.dash);
        ctx.strokeRect(barX[i] + 0.5, beforeY[i] + 0.5, barWidth - 1, sliceHeight - 1);
        ctx.setLineDash(state.solid);
      }
      // The cut: a line across the bar, where it ends now.
      if (sliced > 0) {
        ctx.globalAlpha = shown * clamp01(sliced * 4);
        ctx.fillStyle = colors.accent;
        ctx.fillRect(barX[i] - space2, afterY[i] - 1, (barWidth + space2 * 2) * clamp01(sliced), 2);
      }
    }

    // The biggest order, in the December slice.
    const leaderX = barX[LAST] + Math.round(barWidth / 2);
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.dim;
    ctx.fillRect(leaderX, state.leaderY + space2, 1, beforeY[LAST] - space1 - state.leaderY - space2);
    ctx.fillStyle = colors.ink;
    ctx.textAlign = 'right';
    ctx.fillText(LEADER, width + tracking, state.leaderY);
    ctx.fillStyle = colors.dim;
    ctx.fillText(NOTE, width + tracking, state.textSize);
    ctx.textAlign = 'left';

    state.values[2] = STATES[sliced >= 1 || still ? 1 : 0];
    drawReadout(ctx, state, colors, shown, KEYS, state.values, state.keyWidth);
  },
});
