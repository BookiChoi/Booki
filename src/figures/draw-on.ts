import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';

/*
 * Fig. 03 of Yellow Cap. Main verb: draw-on, with a rider. Two curves of cumulative pickup share
 * by zone rank draw on together, each led by a rider. The yellow cab curve shoots up; the
 * Uber / Lyft curve climbs slowly. The drawing holds, erases from the left, and starts again.
 */

// Verified (BA-Portfolio main 69b1905, outputs/q1/q1_cumulative_share.csv, Oct 2025 – Sep 2026):
// cumulative share of pickups (%) in the busiest `rank` zones. Straight lines between these points.
// TODO: replace with the full 263-row CSV if exported
const TABLE = [
  // rank, yellow cab, Uber / Lyft
  [0, 0, 0],
  [1, 4.47, 1.95],
  [2, 8.58, 3.54],
  [3, 12.58, 4.85],
  [4, 16.57, 6.03],
  [5, 19.64, 7.17],
  [6, 22.68, 8.3],
  [7, 25.59, 9.43],
  [8, 28.47, 10.55],
  [9, 31.09, 11.59],
  [10, 33.69, 12.61],
  [17, 50.95, 19.47],
  [20, 57.12, 22.2],
  [36, 80.72, 35.08],
  [50, 90.24, 44.59],
  [60, 93.07, 50.49],
  [100, 97.56, 70.14],
  [128, 98.62, 80.17],
  [150, 99.12, 86.43],
  [200, 99.83, 96.56],
  [263, 100, 100],
] as const;

const FIRST = 1;
const LAST = 263;
const TOP_FIVE = 5;
const SERIES = [
  { label: 'YELLOW CAB', column: 1, at80: 36, at80Label: '036', labelRank: 60, shown: 0.5 },
  { label: 'UBER / LYFT', column: 2, at80: 128, at80Label: '128', labelRank: 100, shown: 0.25 },
] as const;
const GUIDES = [
  { share: 80, label: '80%', alpha: 0.6 },
  { share: 50, label: '50%', alpha: 0.35 },
];

/** Share (%) at any rank: a straight line between the two table points around it. */
function shareAt(rank: number, column: 1 | 2) {
  let i = 1;
  while (i < TABLE.length - 1 && TABLE[i][0] < rank) i++;
  const [fromRank, toRank] = [TABLE[i - 1][0], TABLE[i][0]];
  return lerp(TABLE[i - 1][column], TABLE[i][column], (rank - fromRank) / (toRank - fromRank));
}

// One round, s: draw, hold, erase from the left, a short rest.
const DRAW = 12;
const HOLD = 3;
const ERASE = 2;
const REST = 0.6;
const ROUND = DRAW + HOLD + ERASE + REST;

// The rider spends this share of the drawing time on the first ranks, where the story is.
const SLOW_UNTIL = 40; // rank
const SLOW_TIME = 0.55;
const SLOW_SPEED = (SLOW_UNTIL - FIRST) / SLOW_TIME; // ranks per drawing time
// After it the rider speeds up, starting at the same speed.
const FAST_START = (SLOW_SPEED * (1 - SLOW_TIME)) / (LAST - SLOW_UNTIL);

/** Rank of the riders, `time` 0 to 1 through the drawing. Eased by rank, not by time. */
function riderRank(time: number) {
  if (time < SLOW_TIME) return FIRST + SLOW_SPEED * time;
  const rest = (time - SLOW_TIME) / (1 - SLOW_TIME);
  return SLOW_UNTIL + (LAST - SLOW_UNTIL) * (FAST_START * rest + (1 - FAST_START) * rest * rest);
}

const RIDER = 3; // px, radius
const LABEL_WIDTH = 4.6; // "19.64%", in text sizes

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
    space3: px('--space-3'),
    space5: px('--space-5'),
  };
}

export default defineFigure({
  ariaLabel:
    'Two curves of cumulative pickup share by zone rank, from rank 1 to 263. The yellow cab curve rises fast: its top five zones hold 19.64% and it passes 80% at 36 zones. The Uber and Lyft curve rises slowly: its top five zones hold 7.17% and it passes 80% at 128 zones.',
  // The readout and the guides fade in. After that the drawing runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readTokens();
    const { textSize, space1, space2, space5 } = tokens;
    const top = textSize * 4 + space2 * 3 + space5; // 100%, below the readout
    const base = Math.round(height - textSize - space2 - space1) + 0.5; // 0%, rank labels below
    const x = (rank: number) => ((rank - FIRST) / (LAST - FIRST)) * width;
    const y = (share: number) => lerp(base, top, share / 100);

    // The top-five numbers. The Uber / Lyft one sits right of its point, under its curve. The
    // yellow cab one sits between the two curves, with a leader. A small figure has no room
    // there, and then neither is drawn.
    const fiveX = x(TOP_FIVE);
    const labelX = fiveX + space5;
    const roomTop = y(shareAt(TOP_FIVE + (space5 / width) * (LAST - FIRST), 1)) + space1;
    const roomBottom =
      y(shareAt(TOP_FIVE + ((space5 + textSize * LABEL_WIDTH) / width) * (LAST - FIRST), 2)) -
      space1;
    return {
      ...tokens,
      width,
      base,
      // The table in px, one array per curve.
      pointX: Float32Array.from(TABLE, ([rank]) => x(rank)),
      pointY: SERIES.map(({ column }) => Float32Array.from(TABLE, (row) => y(row[column]))),
      guideY: GUIDES.map(({ share }) => Math.round(y(share)) + 0.5),
      at80X: SERIES.map(({ at80 }) => Math.round(x(at80)) + 0.5),
      at80Y: SERIES.map(({ at80, column }) => y(shareAt(at80, column))),
      curveLabelX: SERIES.map(({ labelRank }) => x(labelRank)),
      curveLabelY: SERIES.map(({ labelRank, column }) => y(shareAt(labelRank, column))),
      fiveX,
      fiveY: SERIES.map(({ column }) => y(shareAt(TOP_FIVE, column))),
      fiveLabels: SERIES.map(({ column }) => `${shareAt(TOP_FIVE, column).toFixed(2)}%`),
      labelX,
      // Baseline of the yellow cab number, or 0 without room for it.
      labelY: roomBottom - roomTop >= textSize + space2 ? (roomTop + roomBottom + textSize) / 2 : 0,
      dash: [space1, space1],
      solid: [] as number[],
      readout: { rank: -1, values: ['', '', ''] },
      x,
      y,
    };
  },

  draw(ctx, state, { progress, idle, colors }) {
    const { width, base, pointX, pointY, guideY, at80X, at80Y, dash, solid, readout } = state;
    const { textSize, tracking, space1, space2, space3 } = state;
    const shown = easeOutCubic(progress.enter);
    const still = progress.enter === 1 && idle === 0; // reduced motion: the finished drawing
    const capMiddle = textSize * 0.36; // from the baseline of the text to the middle of its capitals

    // Where this round is: the curves run from rank `from` to rank `to`.
    const time = still ? DRAW : idle % ROUND;
    const to = time < DRAW ? riderRank(time / DRAW) : LAST;
    const erased = easeInOutCubic(clamp01((time - DRAW - HOLD) / ERASE));
    const from = lerp(FIRST, LAST, erased);
    const notes = 1 - clamp01(erased * 4); // labels and riders leave first
    const breath = time > DRAW ? Math.sin((time - DRAW) * 2.4) * 0.6 : 0;

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineJoin = 'round';

    // Axis and guides.
    ctx.lineWidth = 1;
    ctx.strokeStyle = colors.dim;
    ctx.fillStyle = colors.dim;
    ctx.globalAlpha = shown;
    ctx.beginPath();
    ctx.moveTo(0, base);
    ctx.lineTo(width, base);
    ctx.stroke();
    ctx.setLineDash(dash);
    ctx.textAlign = 'right';
    for (let i = 0; i < GUIDES.length; i++) {
      ctx.globalAlpha = shown * GUIDES[i].alpha;
      ctx.beginPath();
      ctx.moveTo(0, guideY[i]);
      ctx.lineTo(width, guideY[i]);
      ctx.stroke();
      ctx.fillText(GUIDES[i].label, width + tracking, guideY[i] - space2); // tracking: see below
    }
    ctx.textAlign = 'left';
    ctx.setLineDash(solid);

    for (let s = 0; s < SERIES.length; s++) {
      const { column, at80, at80Label, label, labelRank } = SERIES[s];
      const ys = pointY[s];
      const color = s === 0 ? colors.accent : colors.ink;

      // Where the curve passes 80%: a leader down to the axis, with the rank below it.
      const leader = notes * clamp01((to - at80) / (at80 * 0.12));
      if (leader) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = colors.dim;
        ctx.globalAlpha = notes;
        ctx.beginPath();
        ctx.moveTo(at80X[s], at80Y[s]);
        ctx.lineTo(at80X[s], lerp(at80Y[s], base, easeOutCubic(leader)));
        ctx.stroke();
        ctx.globalAlpha = notes * clamp01(leader * 2 - 1);
        ctx.fillStyle = colors.ink;
        ctx.textAlign = 'center';
        // The tracking also follows the last letter: shift by half of it to centre the digits.
        ctx.fillText(at80Label, at80X[s] + tracking / 2, base + space2 + textSize * 0.72);
        ctx.textAlign = 'left';
      }

      // The curve: the table points between `from` and `to`, and the two ends.
      if (to > from) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = color;
        ctx.globalAlpha = s === 0 ? 1 : 0.8;
        ctx.beginPath();
        ctx.moveTo(state.x(from), state.y(shareAt(from, column)));
        for (let i = 1; i < TABLE.length; i++) {
          if (TABLE[i][0] > from && TABLE[i][0] < to) ctx.lineTo(pointX[i], ys[i]);
        }
        const endX = state.x(to);
        const endY = state.y(shareAt(to, column));
        ctx.lineTo(endX, endY);
        ctx.stroke();

        // The rider: a dot on the leading edge and a short tick through it.
        ctx.globalAlpha = notes;
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(endX) - (endX > width - 1 ? 1 : 0), endY - space3, 1, space3 * 2);
        ctx.beginPath();
        ctx.arc(endX, endY, RIDER + breath, 0, Math.PI * 2);
        ctx.fill();
      }

      // Top five: a tick on the curve and its share.
      const five = notes * clamp01((to - TOP_FIVE) / 3);
      const fiveY = state.fiveY[s];
      // Both or none: in a small figure there is no room between the curves.
      if (five && state.labelY > 0) {
        const textY = s === 0 ? state.labelY : fiveY + textSize + space1;
        ctx.lineWidth = 1;
        ctx.strokeStyle = colors.dim;
        ctx.globalAlpha = five;
        ctx.beginPath();
        ctx.moveTo(state.fiveX - space1, fiveY);
        ctx.lineTo(state.fiveX + space1, fiveY);
        if (s === 0) {
          ctx.moveTo(state.fiveX + space1, fiveY);
          ctx.lineTo(state.labelX - space1, textY - capMiddle);
        }
        ctx.stroke();
        ctx.fillStyle = colors.ink;
        ctx.fillText(state.fiveLabels[s], s === 0 ? state.labelX : state.fiveX + space2, textY);
      }

      // Name of the curve, below it.
      ctx.globalAlpha = notes * clamp01((to - labelRank) / (labelRank * 0.2));
      ctx.fillStyle = colors.dim;
      ctx.fillText(label, state.curveLabelX[s], state.curveLabelY[s] + space2 * 2 + textSize);
    }

    // Readout: dim key, bright value. The values are those at the riders' rank.
    const rank = Math.floor(to);
    if (rank !== readout.rank) {
      readout.rank = rank;
      readout.values[0] = String(rank).padStart(3, '0');
      readout.values[1] = `${shareAt(rank, 1).toFixed(2)}%`;
      readout.values[2] = `${shareAt(rank, 2).toFixed(2)}%`;
    }
    const valueX = textSize * 9;
    ctx.globalAlpha = shown;
    for (let row = 0; row < 4; row++) {
      const rowY = textSize + row * (textSize + space2);
      ctx.fillStyle = colors.dim;
      ctx.fillText(row === 0 ? 'ZONE RANK' : row === 3 ? '80% AT' : SERIES[row - 1].label, 0, rowY);
      ctx.fillStyle = colors.ink;
      ctx.fillText(row === 3 ? '036 / 128' : readout.values[row], valueX, rowY);
    }
  },
});
