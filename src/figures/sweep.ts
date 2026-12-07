import { LATE_NIGHT_SHARE, SMALLEST_LATE_NIGHT_GAP } from '../data/yellow-cap';
import { clamp01, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';

/*
 * Fig. 05 of Yellow Cap. Main verb: sweep. A scan line crosses twelve months. In each month it
 * passes, two lines grow from the weekday share of late-night rides up to the weekend share: one
 * for yellow cabs, one for Uber / Lyft. Every month has the gap. The lines hold, fade from the
 * left, and the scan starts again.
 */

const MONTH_NAMES = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ');
const MONTHS = LATE_NIGHT_SHARE.map(({ month, yellowCab, apps }) => ({
  name: MONTH_NAMES[Number(month.slice(5)) - 1],
  year: month.slice(0, 4),
  // Per fleet: [weekday, weekend]. Yellow cab first.
  shares: [
    [yellowCab.weekday, yellowCab.weekend],
    [apps.weekday, apps.weekend],
  ],
}));
const COUNT = MONTHS.length;
const FLEETS = 2;
const CAB = 0;
const WEAKEST = LATE_NIGHT_SHARE.findIndex(({ month }) => month === SMALLEST_LATE_NIGHT_GAP.month);
const WEAKEST_LABEL = `CABS' WEAKEST · ${MONTHS[WEAKEST].name}`;
// A year is marked once, under its first month.
const YEAR_STARTS = MONTHS.map(({ year }, i) => i === 0 || MONTHS[i - 1].year !== year);

// One scale for both fleets, %.
const LOW = 10;
const HIGH = 30;
const GUIDES = [
  { share: 30, label: '30%' },
  { share: 25, label: '25%' },
  { share: 20, label: '20%' },
  { share: 15, label: '15%' },
];

/** Readout of each month: weekend minus weekday, from the table, one decimal. */
const GAPS = MONTHS.map(({ shares }) =>
  shares.map(([weekday, weekend]) => `${(weekend - weekday).toFixed(1)} PTS`),
);
const COUNTS = Array.from(
  { length: COUNT + 1 },
  (_, n) => `${String(n).padStart(2, '0')} / ${COUNT}`,
);
const NO_VALUE = '—';
const KEYS = ['MONTHS', 'CAB GAP', 'APP GAP', 'LATE NIGHT'];
const LATE_NIGHT = '10 PM – 5 AM';
const LEGEND = ['YELLOW CAB', 'UBER / LYFT']; // which line is which, right of the readout
const APP_ALPHA = 0.8;

// One round, s.
const PER_MONTH = 1; // the scan line, from one month to the next
const SCAN = COUNT * PER_MONTH;
const GROW = 0.5; // a line, from its weekday dot to its weekend dot
const HOLD = 3;
const FADE_STEP = 0.11; // the lines fade one month after the other, from the left
const FADE = 0.5; // one month
const REST = 0.7;
const FADE_AT = SCAN + GROW + HOLD;
const ROUND = FADE_AT + FADE_STEP * (COUNT - 1) + FADE + REST;
const SCAN_FADE = 0.5; // s, the scan line comes and goes at the edges

const ROOMY = 14; // text sizes; height of a plot with room for notes
const DOT = 3; // px, radius
const LINE = 2; // px

function readTokens() {
  const root = getComputedStyle(document.documentElement);
  const token = (name: string) => root.getPropertyValue(name).trim();
  const px = (name: string) => parseFloat(token(name)) * parseFloat(root.fontSize); // rem tokens
  const textSize = px('--text-label');
  return {
    font: `${token('--weight-regular')} ${textSize}px ${token('--font-label')}`,
    tracking: parseFloat(token('--tracking-figure')) * textSize,
    textSize,
    space1: px('--space-1'),
    space2: px('--space-2'),
    space5: px('--space-5'),
  };
}

export default defineFigure({
  // The same numbers as LATE_NIGHT_SHARE, in words.
  ariaLabel:
    'Twelve months, October 2025 to September 2026. In each month two vertical lines run from the weekday share of late-night rides, 10 p.m. to 5 a.m., up to the weekend share. Yellow cabs: 13.0 to 15.9% on weekdays, 25.6 to 29.3% on weekends. Uber and Lyft: 16.2 to 18.5% on weekdays, 26.3 to 28.5% on weekends. The weekend share is higher in all twelve months. The smallest yellow cab gap is December, 10.1 points.',
  // The readout, the guides and the months fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readTokens();
    const { textSize, space1, space2, space5 } = tokens;
    const measure = document.createElement('canvas').getContext('2d')!;
    measure.font = tokens.font;
    measure.letterSpacing = `${tokens.tracking}px`;

    const keyWidth = Math.max(...KEYS.map((key) => measure.measureText(key).width)) + space5;
    const legendLine = space2 * 2; // px, length of the line of a legend entry
    const top = Math.round(textSize * 4 + space2 * 3 + space5) + 0.5; // 30%, below the readout
    const base = Math.round(height - textSize * 2 - space2 * 2 - space1) + 0.5; // 10%; months below
    const y = (share: number) => lerp(base, top, (share - LOW) / (HIGH - LOW));
    const column = width / COUNT;
    const apart = Math.max(DOT + 1, Math.min(column * 0.12, space2 * 1.5)); // a line from the middle

    return {
      ...tokens,
      width,
      top,
      base,
      column,
      // Per month and fleet: x of the line, y of its weekday and of its weekend dot.
      lineX: MONTHS.flatMap((_, i) =>
        [-1, 1].map((side) => Math.round((i + 0.5) * column + side * apart)),
      ),
      weekdayY: MONTHS.flatMap(({ shares }) => shares.map(([weekday]) => y(weekday))),
      weekendY: MONTHS.flatMap(({ shares }) => shares.map(([, weekend]) => y(weekend))),
      guideY: GUIDES.map(({ share }) => Math.round(y(share)) + 0.5),
      // WEEKEND above and WEEKDAY below the dots of the first month.
      weekendLabelY: y(Math.max(...MONTHS[0].shares.map(([, weekend]) => weekend))) - DOT - space2,
      weekdayLabelY:
        y(Math.min(...MONTHS[0].shares.map(([weekday]) => weekday))) + DOT + space2 + textSize * 0.72,
      keyWidth,
      // Right of the readout, or at the right edge if the figure is narrow: the first two
      // values of the readout are short.
      legendX: Math.min(
        keyWidth + measure.measureText(LATE_NIGHT).width + space5 * 2,
        width - legendLine - space2 - Math.max(...LEGEND.map((name) => measure.measureText(name).width)),
      ),
      legendLine,
      // A low plot has no room for the notes, and only for the labels of its two ends.
      roomy: base - top > textSize * ROOMY,
      dash: [space1, space1],
      solid: [] as number[],
    };
  },

  draw(ctx, state, { progress, idle, colors }) {
    const { width, top, base, column, lineX, weekdayY, weekendY, guideY } = state;
    const { textSize, tracking, space1, space2, roomy } = state;
    const shown = easeOutCubic(progress.enter);
    const still = progress.enter === 1 && idle === 0; // reduced motion: all twelve months
    const time = still ? SCAN + GROW : idle % ROUND;
    // Months the scan line has reached; the readout shows the last of them.
    const reached = Math.min(Math.floor(time / PER_MONTH + 0.5), COUNT);
    const breath = time > SCAN + GROW && !still ? Math.sin((time - SCAN - GROW) * 2.4) * 0.5 : 0;
    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineWidth = 1;

    // Scale: the 10% line, and dashed guides above it.
    ctx.strokeStyle = ctx.fillStyle = colors.dim;
    ctx.globalAlpha = shown;
    ctx.fillRect(0, base - 0.5, width, 1);
    ctx.textAlign = 'right';
    ctx.globalAlpha = shown * 0.45;
    ctx.fillText(`${LOW}%`, width + tracking, base - space2); // tracking follows the last letter too
    ctx.setLineDash(state.dash);
    for (let i = 0; i < GUIDES.length; i++) {
      ctx.beginPath();
      ctx.moveTo(0, guideY[i]);
      ctx.lineTo(width, guideY[i]);
      ctx.stroke();
      if (roomy || i === 0) ctx.fillText(GUIDES[i].label, width + tracking, guideY[i] - space2);
    }
    ctx.setLineDash(state.solid);

    // Months, and each year once. The month of the readout is bright.
    ctx.textAlign = 'center';
    const monthY = base + space2 + textSize * 0.72;
    for (let i = 0; i < COUNT; i++) {
      const x = (i + 0.5) * column + tracking / 2;
      const isCurrent = i === reached - 1;
      ctx.fillStyle = isCurrent ? colors.ink : colors.dim;
      ctx.globalAlpha = shown;
      ctx.fillText(MONTHS[i].name, x, monthY);
      if (YEAR_STARTS[i]) {
        ctx.fillStyle = colors.dim;
        ctx.globalAlpha = shown * 0.6;
        ctx.fillText(MONTHS[i].year, x, monthY + textSize + space1);
      }
    }
    ctx.textAlign = 'left';

    // The scan line: steady, soft at both ends of its way.
    if (!still && time < SCAN) {
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha =
        shown * 0.35 * clamp01(time / SCAN_FADE) * clamp01((SCAN - time) / SCAN_FADE);
      ctx.fillRect(Math.round((time / SCAN) * width), top, 1, base - top);
    }

    // Per month, two lines from the weekday dot (open) up to the weekend dot (filled).
    for (let i = 0; i < COUNT; i++) {
      const since = time - (i + 0.5) * PER_MONTH; // s since the scan line reached the month
      if (since <= 0) break;
      const grown = easeOutCubic(clamp01(since / GROW));
      const left = 1 - clamp01((time - FADE_AT - i * FADE_STEP) / FADE);
      if (left === 0) continue;
      const appear = clamp01(since / (GROW / 2));

      for (let fleet = 0; fleet < FLEETS; fleet++) {
        const at = i * FLEETS + fleet;
        const x = lineX[at];
        const from = weekdayY[at];
        const tip = lerp(from, weekendY[at], grown);
        const isCab = fleet === CAB;
        ctx.strokeStyle = ctx.fillStyle = isCab ? colors.accent : colors.ink;
        // The weakest month of the cabs is a little dimmer.
        ctx.globalAlpha = shown * left * appear * (!isCab ? APP_ALPHA : i === WEAKEST ? 0.55 : 1);
        ctx.beginPath();
        ctx.arc(x, from, DOT - 0.5, 0, Math.PI * 2);
        ctx.stroke();
        if (from - DOT > tip) ctx.fillRect(x - LINE / 2, tip, LINE, from - DOT - tip);
        ctx.beginPath();
        ctx.arc(x, tip, DOT + breath, 0, Math.PI * 2);
        ctx.fill();
      }

      // Notes: what the two dots are, at the first month; the weakest month.
      if (i === 0 && roomy) {
        ctx.fillStyle = colors.dim;
        ctx.globalAlpha = shown * left * appear;
        ctx.fillText('WEEKDAY', 0, state.weekdayLabelY);
        ctx.globalAlpha = shown * left * clamp01(since / GROW - 0.5) * 2;
        ctx.fillText('WEEKEND', 0, state.weekendLabelY);
      }
      if (i === WEAKEST && roomy) {
        const x = lineX[i * FLEETS + CAB];
        const labelY = base - space2 - 0.5;
        ctx.fillStyle = colors.dim;
        ctx.globalAlpha = shown * left * grown;
        const leaderY = weekdayY[i * FLEETS + CAB] + DOT + space1;
        ctx.fillRect(x - 0.5, leaderY, 1, labelY - textSize - space1 - leaderY);
        ctx.fillStyle = colors.ink;
        ctx.textAlign = 'center';
        ctx.fillText(WEAKEST_LABEL, x + tracking / 2, labelY);
        ctx.textAlign = 'left';
      }
    }

    // Legend: a short line in the colour of each fleet, and its name.
    for (let fleet = 0; fleet < FLEETS; fleet++) {
      const lineY = textSize + fleet * (textSize + space2);
      ctx.fillStyle = fleet === CAB ? colors.accent : colors.ink;
      ctx.globalAlpha = shown * (fleet === CAB ? 1 : APP_ALPHA);
      ctx.fillRect(state.legendX, Math.round(lineY - textSize * 0.36) - LINE / 2, state.legendLine, LINE);
      ctx.fillStyle = colors.dim;
      ctx.globalAlpha = shown;
      ctx.fillText(LEGEND[fleet], state.legendX + state.legendLine + space2, lineY);
    }

    // Readout: dim key, bright value.
    ctx.globalAlpha = shown;
    for (let line = 0; line < KEYS.length; line++) {
      const lineY = textSize + line * (textSize + space2);
      ctx.fillStyle = colors.dim;
      ctx.fillText(KEYS[line], 0, lineY);
      ctx.fillStyle = colors.ink;
      ctx.fillText(
        line === 0
          ? COUNTS[reached]
          : line === 3
            ? LATE_NIGHT
            : reached === 0
              ? NO_VALUE
              : GAPS[reached - 1][line - 1],
        state.keyWidth,
        lineY,
      );
    }
  },
});
