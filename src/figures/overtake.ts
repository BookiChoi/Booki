import { growth, reviewYears, reviews } from '../data/airbnb';
import { clamp01, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 04 of Airbnb. Main verb: overtake. Two runners, Manhattan and Brooklyn, go through the
 * years 2010 to 2025; each leaves its reviews per year behind as a line. Both fall in 2020. In
 * 2024 Manhattan ends above Brooklyn again, and the gap grows in 2025. The lines stay; the two
 * run the years again and again, over their own lines.
 */

const YEARS = reviewYears;
const LAST = YEARS.length - 1;
const NAMES = ['MANHATTAN', 'BROOKLYN'];
const SERIES = [reviews.Manhattan, reviews.Brooklyn];
const CRASH = YEARS.indexOf(2020);
const AHEAD_FROM = YEARS.indexOf(2024); // Manhattan ahead again, and for good
const FLAG = 'MANHATTAN AHEAD';
// The lead of Manhattan in 2024 and 2025, as verified (= Manhattan − Brooklyn).
const GAPS = [2024, 2025].map((year) => ({
  index: YEARS.indexOf(year),
  label: `+${growth.manhattanLead[year as 2024 | 2025].toLocaleString('en-US')}`,
}));
// Which of the two has more reviews in each year, from the data.
const LEADERS = YEARS.map((_, i) => (SERIES[0][i] > SERIES[1][i] ? NAMES[0] : NAMES[1]));
const YEAR_LABELS = YEARS.map(String);
const LABELLED = YEARS.map((year) => year % 5 === 0 || year === 2024);
const KEYS = ['YEAR', 'LEAD', growth.post.period];
const RATE = `MANHATTAN ${growth.post.Manhattan}% A YEAR`;

// One scale for both, reviews per year.
const HIGH = 60000;
const NUMBERS = [0, 20000, 40000, 60000];
const NUMBER_LABELS = NUMBERS.map((count) => count.toLocaleString('en-US'));

// One round, s.
const LEAD = 0.5;
const PER_YEAR = 0.5;
const HOLD = 2;
const FADE = 0.3; // the runners only, before they start again
const END_AT = LEAD + PER_YEAR * LAST;
const ROUND = END_AT + HOLD + FADE + 0.3;

const DOT = 4; // px, radius
const LINE = 2; // px

export default defineFigure({
  ariaLabel:
    'Reviews per year in Manhattan and Brooklyn, 2010 to 2025, on a scale from 0 to 60,000. Both rise until 2019, Brooklyn to 42,636 and Manhattan to 29,197, and fall in 2020, to 15,908 and 11,902. Both grow back. In 2024 Manhattan is ahead again, by 3,840 reviews, and in 2025 by 7,643: 55,718 against 48,075. From 2021 to 2025 Manhattan grew 17.1% a year.',
  // The readout and the axes fade in. After that the two run in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { textSize, space1, space2, space3, space5, widthOf } = tokens;
    const left = Math.ceil(widthOf(NUMBER_LABELS[NUMBER_LABELS.length - 1]) + space3);
    // Right of the last year: the names that ride with the dots, and the end of the flag.
    const right = Math.floor(width - Math.max(...NAMES.map(widthOf)) - DOT - space2 * 2);
    const top = Math.round(readoutHeight(tokens, KEYS.length) + space5) + 0.5; // HIGH
    const base = Math.round(height - textSize - space2 * 2) + 0.5; // 0
    const step = (right - left) / LAST;
    const y = (count: number) => lerp(base, top, count / HIGH);
    return {
      ...tokens,
      left,
      right,
      top,
      base,
      yearX: YEARS.map((_, i) => left + i * step),
      pointY: SERIES.map((counts) => counts.map(y)),
      guideY: NUMBERS.map((count) => Math.round(y(count)) + 0.5),
      keyWidth: readoutKeyWidth(tokens, KEYS),
      values: ['', '', RATE],
      dash: [space1, space1],
      solid: [] as number[],
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { left, right, top, base, yearX, pointY, guideY } = state;
    const { tracking, cap, space1, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: both lines to 2025, the flag and both gaps
    const time = still ? END_AT : idle % ROUND;
    const kept = 1;
    const full = still || idle >= ROUND; // after the first run the lines and notes stay
    const riding = still ? 1 : clamp01(time / FADE) * (1 - clamp01((time - END_AT - HOLD) / FADE));
    const at = clamp01((time - LEAD) / (PER_YEAR * LAST)) * LAST; // in years since the first
    const year = Math.min(Math.floor(at), LAST - 1);
    const part = at - year; // straight from one year to the next
    const reached = Math.floor(at + 0.001); // last year both have arrived in

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineWidth = 1;

    // Guides and numbers of the review axis; the years below.
    for (let i = 0; i < guideY.length; i++) {
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.grid;
      ctx.fillRect(left, guideY[i] - 0.5, right - left, 1);
      ctx.fillStyle = colors.dim;
      ctx.textAlign = 'right';
      ctx.fillText(NUMBER_LABELS[i], left - space2 * 1.5 + tracking, guideY[i] + cap / 2);
    }
    ctx.textAlign = 'center';
    for (let i = 0; i <= LAST; i++) {
      ctx.globalAlpha = shown * 0.6;
      ctx.fillStyle = colors.dim;
      ctx.fillRect(Math.round(yearX[i]), base, 1, LABELLED[i] ? space1 * 1.5 : space1);
      if (!LABELLED[i]) continue;
      ctx.globalAlpha = shown;
      ctx.fillText(YEAR_LABELS[i], yearX[i] + tracking / 2, base + space2 + space1 + cap);
    }
    ctx.textAlign = 'left';

    // 2020, once the runners are there: a dim line through the plot.
    if (full || at >= CRASH) {
      ctx.strokeStyle = colors.dim;
      ctx.globalAlpha = shown * (full ? 1 : clamp01((at - CRASH) * 2));
      ctx.setLineDash(state.dash);
      ctx.beginPath();
      ctx.moveTo(Math.round(yearX[CRASH]) + 0.5, top);
      ctx.lineTo(Math.round(yearX[CRASH]) + 0.5, base);
      ctx.stroke();
      ctx.setLineDash(state.solid);
    }

    // The two runners: a line behind each, a dot, and its name riding with it. The one that is
    // higher has its name above, the other below.
    const nowY = [0, 0];
    const nowX = lerp(yearX[year], yearX[year + 1], part);
    for (let s = 0; s < SERIES.length; s++) nowY[s] = lerp(pointY[s][year], pointY[s][year + 1], part);
    ctx.lineJoin = 'round';
    for (let s = SERIES.length - 1; s >= 0; s--) {
      ctx.strokeStyle = ctx.fillStyle = s ? colors.ink : colors.accent;
      ctx.lineWidth = LINE;
      ctx.globalAlpha = shown * kept * (s ? 0.8 : 1);
      ctx.beginPath();
      for (let i = 0; i <= (full ? LAST : year); i++) ctx.lineTo(yearX[i], pointY[s][i]);
      if (!full) ctx.lineTo(nowX, nowY[s]);
      ctx.stroke();
      ctx.globalAlpha = shown * riding * (s ? 0.8 : 1);
      ctx.beginPath();
      ctx.arc(nowX, nowY[s], DOT, 0, Math.PI * 2);
      ctx.fill();
      const isUpper = nowY[s] < nowY[1 - s] || (nowY[s] === nowY[1 - s] && s === 0);
      ctx.fillStyle = s ? colors.ink : colors.accent;
      ctx.fillText(NAMES[s], nowX + DOT + space2, isUpper ? nowY[s] - space2 : nowY[s] + space2 + cap);
    }
    ctx.lineWidth = 1;

    // Manhattan ahead again: a flag on a pole over its 2024 point, and the gap in 2024 and 2025.
    if (full || reached >= AHEAD_FROM) {
      const flagX = Math.round(yearX[AHEAD_FROM]) + 0.5;
      ctx.globalAlpha = shown * (full ? 1 : clamp01((time - LEAD - AHEAD_FROM * PER_YEAR) / 0.3));
      ctx.strokeStyle = ctx.fillStyle = colors.ink;
      ctx.beginPath();
      ctx.moveTo(flagX, pointY[0][AHEAD_FROM] - DOT - space1);
      ctx.lineTo(flagX, top);
      ctx.stroke();
      ctx.fillText(FLAG, flagX + space2, top + cap);
    }
    for (let g = 0; g < GAPS.length; g++) {
      const { index, label } = GAPS[g];
      if (!full && reached < index) continue;
      const x = Math.round(yearX[index]) + 0.5;
      const upper = pointY[0][index];
      const lower = pointY[1][index];
      ctx.globalAlpha = shown * (full ? 1 : clamp01((time - LEAD - index * PER_YEAR) / 0.3));
      ctx.strokeStyle = ctx.fillStyle = colors.ink;
      ctx.beginPath();
      ctx.moveTo(x, upper + DOT + 1);
      ctx.lineTo(x, lower - DOT - 1);
      ctx.stroke();
      if (index === LAST) {
        // Between the two names, right of the dots.
        ctx.fillText(label, x + DOT + space2, (upper + lower) / 2 + cap / 2);
      } else {
        // Below and left of the lower point: the lines come from above there.
        ctx.textAlign = 'right';
        ctx.fillText(label, x - DOT - space1 + tracking, lower + DOT + space2 + cap);
        ctx.textAlign = 'left';
      }
    }

    state.values[0] = YEAR_LABELS[reached];
    state.values[1] = LEADERS[reached];
    drawReadout(ctx, state, colors, shown, KEYS, state.values, state.keyWidth);
  },
});
