import { growthDec10ToNov11Pct, monthly, partialMonth } from '../data/online-retail';
import { clamp01, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 04 of Online Retail. Main verb: climb. A marker goes through the months, December 2010 to
 * December 2011, one step per month, and leaves a stepped line over a field of dots. The line
 * stays, with the sales of each month in short; the marker keeps climbing it, and the month it is
 * on shows its exact sales. November is the highest step. December 2011 has nine days only.
 */

const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const pounds = (value: number) => `£${Math.round(value).toLocaleString('en-US')}`;
const STEPS = monthly.map(({ month, sales }) => ({
  label: MONTH_NAMES[Number(month.slice(5)) - 1],
  sales,
  value: pounds(sales),
  short: `£${(sales / 1e6).toFixed(2)}M`, // 1,057,643.202 -> £1.06M, rounded for the eye
  isPartial: month === partialMonth.month,
}));
const COUNT = STEPS.length;
const PEAK = STEPS.reduce((best, step, i) => (step.sales > STEPS[best].sales ? i : best), 0); // November
const PARTIAL = `${partialMonth.days} DAYS`;
const year = (month: string) => `${MONTH_NAMES[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
const KEYS = [year(monthly[0].month), year(monthly[PEAK].month), 'CHANGE'];
const VALUES = [STEPS[0].value, STEPS[PEAK].value, `+${growthDec10ToNov11Pct}%`];

// One scale, pounds per month.
const HIGH = 1600000;
const NUMBERS = [0, 400000, 800000, 1200000, 1600000];
const NUMBER_LABELS = NUMBERS.map((value) => (value ? `£${value / 1e6}M` : '£0'));

// Once, s: the whole line within 2 s.
const LEAD = 0.1;
const PER_STEP = 0.13;
const RISE = 0.35; // share of a step for the way up or down to it
const END_AT = LEAD + PER_STEP * COUNT;
// After that the marker climbs the steps, again and again.
const CLIMB = 0.4; // s per month
const DOT = 4; // px, radius of the marker
const LINE = 2;

export default defineFigure({
  ariaLabel:
    'Sales per month as a stepped line, December 2010 to December 2011, on a scale from £0 to £1.6M. From £821,870 in December 2010 the line falls to £523,465 in February, stays near £750,000 over the summer, and climbs to £1,057,643 in September, £1,141,034 in October and £1,500,763 in November, the highest step: up 82.6%. December 2011 has nine days only, at £469,785.',
  // The readout and the axes fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { cap, space1, space2, space3, space5, widthOf } = tokens;
    const left = Math.ceil(widthOf(NUMBER_LABELS[NUMBER_LABELS.length - 1]) + space3);
    const top = Math.round(readoutHeight(tokens, KEYS.length) + space5 + cap + space3) + 0.5; // HIGH
    const base = Math.round(height - cap - space3) + 0.5; // £0
    const pitch = (width - left) / COUNT;
    const y = (value: number) => lerp(base, top, value / HIGH);
    const monthWidth = Math.max(...MONTH_NAMES.map(widthOf));
    return {
      ...tokens,
      width,
      left,
      top,
      base,
      pitch,
      stepX: Array.from({ length: COUNT + 1 }, (_, i) => left + i * pitch),
      stepY: STEPS.map(({ sales }) => Math.round(y(sales))),
      guideY: NUMBERS.map((value) => Math.round(y(value)) + 0.5),
      // One letter per month where three do not fit.
      labels: STEPS.map(({ label }) => (pitch < monthWidth + space2 ? label[0] : label)),
      valueWidth: STEPS.map(({ value }) => widthOf(value)),
      shortWidth: STEPS.map(({ short }) => widthOf(short)),
      monthY: height - 1,
      // The field of dots under the line: a pattern, made once per colour.
      field: { color: '', fill: null as CanvasPattern | null, pitch: Math.round(space3) },
      keyWidth: readoutKeyWidth(tokens, KEYS),
      dash: [space1, space1],
      solid: [] as number[],
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { width, left, base, pitch, stepX, stepY, guideY, field } = state;
    const { tracking, cap, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: the whole line, November in the accent
    const at = still ? COUNT : clamp01((idle - LEAD) / (PER_STEP * COUNT)) * COUNT; // steps drawn
    // The marker: at the head of the line while it is drawn, then on its own way up the steps.
    const climbing = !still && idle >= END_AT;
    const way = climbing ? ((idle - END_AT) / CLIMB) % COUNT : Math.min(at, COUNT - 0.001);
    const on = Math.floor(way); // the month the marker is on

    if (field.color !== colors.ink) {
      const tile = document.createElement('canvas');
      tile.width = tile.height = field.pitch;
      const tileCtx = tile.getContext('2d')!;
      tileCtx.fillStyle = colors.ink;
      tileCtx.fillRect(0, 0, 1, 1);
      field.color = colors.ink;
      field.fill = ctx.createPattern(tile, 'repeat');
    }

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

    for (let i = 0; i < COUNT; i++) {
      const { isPartial } = STEPS[i];
      const isPeak = i === PEAK;
      // The month below its step.
      ctx.globalAlpha = shown;
      ctx.fillStyle = isPeak || (climbing && i === on) ? colors.ink : colors.dim;
      ctx.textAlign = 'center';
      ctx.fillText(state.labels[i], stepX[i] + pitch / 2 + tracking / 2, state.monthY);
      ctx.textAlign = 'left';

      const done = clamp01(at - i); // of this step: first the way to it, then along it
      if (done <= 0) continue;
      const risen = i ? clamp01(done / RISE) : 1;
      const along = i ? clamp01((done - RISE) / (1 - RISE)) : done;
      const fromY = i ? stepY[i - 1] : stepY[0];
      const endX = lerp(stepX[i], stepX[i + 1], along);

      // The field of dots under the step.
      if (along > 0) {
        ctx.globalAlpha = shown * (isPeak ? 0.5 : 0.28);
        ctx.fillStyle = field.fill ?? colors.grid;
        ctx.fillRect(stepX[i], stepY[i], endX - stepX[i], base - stepY[i]);
      }
      // The way to the step and the step. December 2011, nine days: dashed.
      ctx.globalAlpha = shown;
      ctx.strokeStyle = isPeak ? colors.accent : colors.ink;
      ctx.lineWidth = LINE;
      if (isPartial) ctx.setLineDash(state.dash);
      ctx.beginPath();
      ctx.moveTo(stepX[i], fromY);
      ctx.lineTo(stepX[i], lerp(fromY, stepY[i], risen));
      if (along > 0) ctx.lineTo(endX, stepY[i]);
      ctx.stroke();
      ctx.setLineDash(state.solid);
      ctx.lineWidth = 1;
      if (along <= 0) continue;

      // Its sales above the step: in short and dim; exact for November and for the month the
      // marker is on.
      const exact = isPeak || (climbing && i === on);
      const labelWidth = exact ? state.valueWidth[i] : state.shortWidth[i];
      const labelX = Math.min(Math.max(stepX[i] + pitch / 2 - labelWidth / 2, left), width - labelWidth);
      ctx.globalAlpha = shown * clamp01(along * 3);
      ctx.fillStyle = isPeak ? colors.accent : exact ? colors.ink : colors.dim;
      ctx.fillText(exact ? STEPS[i].value : STEPS[i].short, labelX, stepY[i] - space2 - DOT);
      if (isPartial) {
        ctx.fillStyle = colors.dim;
        ctx.textAlign = 'right';
        ctx.fillText(PARTIAL, width + tracking, stepY[i] + space2 + cap + 1);
        ctx.textAlign = 'left';
      }
    }

    // The marker. On its own way it fades at both ends.
    if (!still) {
      const part = way - on;
      const risen = on ? clamp01(part / RISE) : 1;
      const along = on ? clamp01((part - RISE) / (1 - RISE)) : part;
      const markerX = Math.min(lerp(stepX[on], stepX[on + 1], along), width - DOT);
      const markerY = lerp(on ? stepY[on - 1] : stepY[0], stepY[on], risen);
      ctx.globalAlpha = shown * (climbing ? clamp01(way * 3) * clamp01((COUNT - way) * 3) : 1);
      ctx.fillStyle = on === PEAK ? colors.accent : colors.ink;
      ctx.beginPath();
      ctx.arc(markerX, markerY, DOT, 0, Math.PI * 2);
      ctx.fill();
    }

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
  },
});
