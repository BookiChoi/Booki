import {
  APPS,
  CUMULATIVE_SHARE,
  YELLOW_CAB,
  ZONES,
  ZONES_FOR_80,
  type Fleet,
} from '../data/yellow-cap';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawGridLine } from '../lib/canvas/grid';

/*
 * Fig. 03 of Yellow Cap. Main verb: draw-on, with a rider. Two curves of cumulative pickup share
 * by zone rank draw on together, each led by a rider. The yellow cab curve shoots up; the
 * Uber / Lyft curve climbs slowly, and the space between them fills with hatching. The drawing
 * stays; the two riders keep going along their curves, pass after pass.
 */

const TABLE = CUMULATIVE_SHARE; // straight lines between its rows, nothing in between

const FIRST = 1;
const LAST = ZONES;
const TOP_FIVE = 5;
const TOP_FIVE_ROW = TABLE.findIndex(([rank]) => rank === TOP_FIVE);

// The story is in the first ranks, so they get more than their share of the width: the scale is
// linear up to BREAK and linear after it, with a mark on the axis where it changes.
// It changes at a rank of the table, so that every corner of a curve is a point of the data.
const BREAK = 50; // rank
const BREAK_AT = 0.58; // share of the plot width left of it
const BREAK_LABEL = `SCALE CHANGES AT ${BREAK}`;

/** Place of a rank on the X axis, 0 to 1. */
const placeOf = (rank: number) =>
  rank <= BREAK
    ? ((rank - FIRST) / (BREAK - FIRST)) * BREAK_AT
    : BREAK_AT + ((rank - BREAK) / (LAST - BREAK)) * (1 - BREAK_AT);
/** The rank at a place on the X axis. */
const rankAt = (place: number) =>
  place <= BREAK_AT
    ? FIRST + (place / BREAK_AT) * (BREAK - FIRST)
    : BREAK + ((place - BREAK_AT) / (1 - BREAK_AT)) * (LAST - BREAK);

/** Share (%) at any rank: a straight line between the two table points around it. */
function shareAt(rank: number, column: Fleet) {
  let i = 1;
  while (i < TABLE.length - 1 && TABLE[i][0] < rank) i++;
  const [fromRank, toRank] = [TABLE[i - 1][0], TABLE[i][0]];
  return lerp(TABLE[i - 1][column], TABLE[i][column], (rank - fromRank) / (toRank - fromRank));
}

// Corners of the curves: the rows of the table.
const CORNERS = TABLE.map(([rank]) => rank).filter((rank) => rank >= FIRST);

const SERIES = [
  { label: 'YELLOW CAB', column: YELLOW_CAB, at80: ZONES_FOR_80[YELLOW_CAB], labelRank: 10 },
  { label: 'UBER / LYFT', column: APPS, at80: ZONES_FOR_80[APPS], labelRank: 60 },
] as const;
const WEIGHTS = [2, 1.5]; // px
const ALPHAS = [1, 0.7];
const pad = (rank: number) => String(rank).padStart(3, '0');
const AT_80 = SERIES.map(({ at80 }) => pad(at80));
const TOP_FIVE_LABELS = SERIES.map(({ column }) => `${TABLE[TOP_FIVE_ROW][column].toFixed(2)}%`);
const TOP_FIVE_TITLE = `TOP ${TOP_FIVE} ZONES`;

// Rank labels under the axis, true ranks only. In a narrow figure the last ones go first.
const TICKS = [36, 128, FIRST, LAST, 5, 10, 17, BREAK];
const SHARE_LABELS = [0, 50, 80, 100]; // %, on the left edge
const GUIDES = [50, 80]; // %, dashed
const GRID_EVERY = 10; // %

const AXIS_ALPHA = 0.4;
const GUIDE_ALPHA = 0.15;
const DROP_ALPHA = 0.3;
const HATCH_ALPHA = 0.08;

const DRAW = 1.8; // s, the curves draw on once; then they stay
const PASS = 8; // s, a rider from rank 1 to the last: steady across the plot
const RIDER_FADE = 0.4; // s, a rider at both ends of its pass

const DOT = 3; // px, radius

type Box = readonly [left: number, top: number, right: number, bottom: number];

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
    space4: px('--space-4'),
    space5: px('--space-5'),
    space10: px('--space-10'),
  };
}

export default defineFigure({
  ariaLabel:
    'Two curves of cumulative pickup share by zone rank, from rank 1 to 263. The yellow cab curve rises fast: its top five zones hold 19.64% and it passes 80% at 36 zones. The Uber and Lyft curve rises slowly: its top five zones hold 7.17% and it passes 80% at 128 zones. The scale of the ranks changes at rank 50, to give the first ranks more room.',
  // The readout, the grid and the axes fade in. After that the drawing runs in rounds, without an
  // end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readTokens();
    const { textSize, tracking, space1, space2, space3, space4, space5, space10 } = tokens;
    const measure = document.createElement('canvas').getContext('2d')!;
    measure.font = tokens.font;
    measure.letterSpacing = `${tracking}px`;
    const widthOf = (text: string) => measure.measureText(text).width - tracking;
    const cap = textSize * 0.72; // height of the capitals

    // Share labels on the left edge, the plot right of them. Below the axis: ticks and rank
    // labels, then the note on the scale.
    const left = Math.ceil(widthOf('100%') + space2);
    const plotWidth = width - left;
    const top = Math.round(textSize * 4 + space2 * 3 + space5) + 0.5; // 100%, below the readout
    const base = Math.round(height - space1 * 4 - textSize * 2) + 0.5; // 0%
    const x = (rank: number) => left + placeOf(rank) * plotWidth;
    const y = (share: number) => lerp(base, top, share / 100);

    const cornerX = Float32Array.from(CORNERS, x);
    const cornerY = SERIES.map(({ column }) =>
      Float32Array.from(CORNERS, (rank) => y(shareAt(rank, column))),
    );
    /** Distance from a box to the nearest curve, px. */
    const clearance = ([boxLeft, boxTop, boxRight, boxBottom]: Box) => {
      let nearest = Infinity;
      for (const ys of cornerY) {
        for (let i = 1; i < CORNERS.length; i++) {
          const steps = Math.ceil(
            Math.hypot(cornerX[i] - cornerX[i - 1], ys[i] - ys[i - 1]) / 2,
          );
          for (let step = 0; step <= steps; step++) {
            const px = lerp(cornerX[i - 1], cornerX[i], step / steps);
            const py = lerp(ys[i - 1], ys[i], step / steps);
            const dx = Math.max(boxLeft - px, 0, px - boxRight);
            const dy = Math.max(boxTop - py, 0, py - boxBottom);
            nearest = Math.min(nearest, Math.hypot(dx, dy));
          }
        }
      }
      return nearest;
    };
    /** Box of a text that starts at `textX` on the baseline `baseline`. */
    const boxOf = (text: string, textX: number, baseline: number): Box => [
      textX,
      baseline - cap,
      textX + widthOf(text),
      baseline,
    ];
    const guideY = GUIDES.map((share) => Math.round(y(share)) + 0.5);

    // Top five: a bracket from the Uber / Lyft point up to the yellow cab point, and the three
    // labels right of it, as near as they stay clear of both curves. No room: no labels.
    const fiveX = Math.round(x(TOP_FIVE)) + 0.5;
    const fiveY = SERIES.map(({ column }) => y(TABLE[TOP_FIVE_ROW][column]));
    const fiveBaselines = [
      fiveY[0] + cap / 2,
      fiveY[1] + cap / 2,
      fiveY[0] + cap / 2 - textSize - space1, // the title, above the yellow cab number
    ];
    const fiveTexts = [...TOP_FIVE_LABELS, TOP_FIVE_TITLE];
    let fiveLabelX = 0;
    for (let at = fiveX + space4; at <= fiveX + space10 && !fiveLabelX; at += 2) {
      const boxes = fiveTexts.map((text, i) => boxOf(text, at, fiveBaselines[i]));
      const fits = boxes.every(
        (box) => clearance(box) >= space3 && box[2] <= width && box[3] <= base - space1,
      );
      if (fits) fiveLabelX = at;
    }

    // Where each curve passes 80%: a dot, a dashed drop to the axis, the rank right of the dot
    // and below the 80% guide.
    const at80X = SERIES.map(({ at80 }) => Math.round(x(at80)) + 0.5);
    const at80Y = SERIES.map(({ at80, column }) => y(shareAt(at80, column)));
    const at80LabelY = Math.max(...at80Y, guideY[1]) + DOT + space1 + cap;
    // The drop of one curve stops short of the other curve and goes on below it.
    const dropGap = SERIES.map(({ at80 }, s) => y(shareAt(at80, SERIES[1 - s].column)));

    // Names of the curves, in their colours: above and left of the yellow cab curve, below and
    // right of the Uber / Lyft curve. NaN: no room.
    const nameX = [NaN, NaN];
    const nameY = [0, 0];
    {
      const { label, labelRank, column } = SERIES[0];
      nameY[0] = y(shareAt(labelRank, column)) - space1;
      const labelWidth = widthOf(label);
      for (let right = x(labelRank) - space2; right - labelWidth >= 0; right -= 2) {
        if (clearance(boxOf(label, right - labelWidth, nameY[0])) < space2) continue;
        nameX[0] = right;
        break;
      }
    }
    {
      const { label, labelRank, column } = SERIES[1];
      let labelTop = y(shareAt(labelRank, column)) + space2;
      // Not on a guide.
      for (const guide of guideY) {
        if (guide > labelTop - space1 && guide < labelTop + cap + space1) labelTop = guide + space1;
      }
      nameY[1] = labelTop + cap;
      const limit = at80X[1] - space2 - widthOf(label); // left of the drop from 80%
      for (let at = x(labelRank) + space2; at <= limit; at += 2) {
        if (clearance(boxOf(label, at, nameY[1])) < space2) continue;
        nameX[1] = at;
        break;
      }
    }

    // Hatching between the curves: one thin line every few px, cut where a label sits.
    const cuts: Box[] = [boxOf(AT_80[0], at80X[0] + DOT + space1, at80LabelY)];
    if (fiveLabelX) {
      cuts.push(...fiveTexts.map((text, i) => boxOf(text, fiveLabelX, fiveBaselines[i])));
    }
    const hatch: number[] = []; // x, top, height of each piece, from left to right
    const hatchStep = space1 * 1.5;
    for (let hatchX = left + hatchStep; hatchX < width; hatchX += hatchStep) {
      const lineX = Math.round(hatchX);
      const rank = rankAt((lineX - left) / plotWidth);
      let pieces = [[y(shareAt(rank, YELLOW_CAB)) + space1, y(shareAt(rank, APPS)) - space1]];
      for (const [cutLeft, cutTop, cutRight, cutBottom] of cuts) {
        if (lineX < cutLeft - space1 || lineX > cutRight + space1) continue;
        pieces = pieces.flatMap(([from, to]) => [
          [from, Math.min(to, cutTop - space1)],
          [Math.max(from, cutBottom + space1), to],
        ]);
      }
      for (const [from, to] of pieces) if (to > from) hatch.push(lineX, from, to - from);
    }

    // Rank labels: every tick has its mark, a label only where it does not touch another.
    const tickLabels: { text: string; x: number; align: CanvasTextAlign }[] = [];
    const taken: [number, number][] = [];
    for (const rank of TICKS) {
      const text = pad(rank);
      const isLast = rank === LAST;
      const from = isLast ? width - widthOf(text) : x(rank) - widthOf(text) / 2;
      const to = from + widthOf(text);
      if (taken.some(([a, b]) => from < b + space2 && to > a - space2)) continue;
      taken.push([from, to]);
      // The tracking also follows the last letter: shift by it to align the digits.
      tickLabels.push(
        isLast
          ? { text, x: width + tracking, align: 'right' }
          : { text, x: x(rank) + tracking / 2, align: 'center' },
      );
    }
    const breakX = Math.round(x(BREAK));
    const breakLabelWidth = widthOf(BREAK_LABEL);

    return {
      ...tokens,
      width,
      left,
      plotWidth,
      top,
      base,
      cap,
      cornerX,
      cornerY,
      guideY,
      shareLabelY: SHARE_LABELS.map((share) => y(share) + cap / 2),
      gridX: TICKS.map((rank) => Math.round(x(rank))),
      gridY: Array.from({ length: 100 / GRID_EVERY - 1 }, (_, i) =>
        Math.round(base - y((i + 1) * GRID_EVERY)),
      ),
      tickLabels,
      breakX,
      breakLabelX: Math.min(Math.max(breakX - breakLabelWidth / 2, left), width - breakLabelWidth),
      fiveX,
      fiveY,
      fiveLabelX,
      fiveBaselines,
      at80X,
      at80Y,
      at80LabelY,
      dropGap,
      nameX,
      nameY,
      hatch: Float32Array.from(hatch),
      dash: [space1, space1],
      solid: [] as number[],
      readout: { row: -1, values: ['', '', ''] },
      x,
      y,
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { width, left, plotWidth, top, base, cap, cornerX, cornerY, guideY, hatch } = state;
    const { at80X, at80Y, fiveX, fiveY, fiveLabelX, nameX, dash, solid, readout } = state;
    const { textSize, tracking, space1, space2, space3 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: the finished drawing

    // The curves run from rank 1 to rank `to`: all the way after the first moments.
    const drawing = !still && idle < DRAW;
    const toPlace = drawing ? easeInOutCubic(idle / DRAW) : 1;
    const to = rankAt(toPlace);
    const from = FIRST;
    const fromX = left;
    const toX = left + toPlace * plotWidth;
    const notes = 1;
    // The riders: pass after pass, from rank 1 to the last. Only they fade, at both ends.
    const passed = (Math.max(idle - DRAW, 0) % PASS) / PASS;
    const riders =
      still || drawing ? 0 : clamp01((passed * PASS) / RIDER_FADE) * clamp01(((1 - passed) * PASS) / RIDER_FADE);
    const riderX = left + passed * plotWidth;
    const riderRank = rankAt(passed);
    // The dots of the notes breathe.
    const breath = still ? 0 : Math.sin(idle * 2.4) * 0.5;

    // Grid: a faint line at every rank label and every 10%, fading toward the edges.
    ctx.save();
    ctx.fillStyle = colors.grid;
    ctx.globalAlpha = shown;
    ctx.translate(0, top - 0.5);
    for (let i = 0; i < state.gridX.length; i++) {
      drawGridLine(ctx, state.gridX[i], width, base - top, space1);
    }
    ctx.translate(left, base - top);
    ctx.rotate(-Math.PI / 2); // the same line, lying down
    for (let i = 0; i < state.gridY.length; i++) {
      drawGridLine(ctx, state.gridY[i], base - top, plotWidth, space1);
    }
    ctx.restore();

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 1;

    // Share labels on the left edge, dashed guides at 50% and 80%.
    ctx.fillStyle = colors.dim;
    ctx.globalAlpha = shown;
    for (let i = 0; i < SHARE_LABELS.length; i++) {
      ctx.fillText(`${SHARE_LABELS[i]}%`, 0, state.shareLabelY[i]);
    }
    ctx.strokeStyle = colors.ink;
    ctx.globalAlpha = shown * GUIDE_ALPHA;
    ctx.setLineDash(dash);
    ctx.beginPath();
    for (let i = 0; i < guideY.length; i++) {
      ctx.moveTo(left, guideY[i]);
      ctx.lineTo(width, guideY[i]);
    }
    ctx.stroke();
    ctx.setLineDash(solid);

    // Axis, with two slashes where the scale changes, and a mark at every rank label.
    const { breakX } = state;
    ctx.globalAlpha = shown * AXIS_ALPHA;
    ctx.beginPath();
    ctx.moveTo(left, base);
    ctx.lineTo(breakX - space1, base);
    ctx.moveTo(breakX + space1, base);
    ctx.lineTo(width, base);
    for (let side = -1; side <= 1; side += 2) {
      ctx.moveTo(breakX + side * 2 - 2, base + space1);
      ctx.lineTo(breakX + side * 2 + 2, base - space1);
    }
    ctx.stroke();
    ctx.fillStyle = colors.ink;
    for (let i = 0; i < state.gridX.length; i++) {
      ctx.fillRect(Math.min(state.gridX[i], width - 1), base, 1, space1);
    }
    const tickY = base + space1 * 2 + cap;
    ctx.fillStyle = colors.dim;
    ctx.globalAlpha = shown;
    for (let i = 0; i < state.tickLabels.length; i++) {
      ctx.textAlign = state.tickLabels[i].align;
      ctx.fillText(state.tickLabels[i].text, state.tickLabels[i].x, tickY);
    }
    ctx.textAlign = 'left';
    ctx.globalAlpha = shown * 0.6;
    ctx.fillText(BREAK_LABEL, state.breakLabelX, tickY + space1 + textSize);

    // Hatching between the curves, as far as they are drawn.
    ctx.fillStyle = colors.ink;
    ctx.globalAlpha = HATCH_ALPHA;
    for (let i = 0; i < hatch.length; i += 3) {
      if (hatch[i] > toX) break;
      if (hatch[i] >= fromX) ctx.fillRect(hatch[i], hatch[i + 1], 1, hatch[i + 2]);
    }

    // Drops from 80% to the axis: dashed, and not across the other curve.
    ctx.strokeStyle = colors.ink;
    ctx.setLineDash(dash);
    for (let s = 0; s < SERIES.length; s++) {
      const passed = notes * clamp01((to - SERIES[s].at80) / (SERIES[s].at80 * 0.12));
      if (!passed) continue;
      const start = at80Y[s] + DOT + space1;
      const end = lerp(start, base, easeOutCubic(passed));
      const gap = state.dropGap[s];
      ctx.globalAlpha = notes * DROP_ALPHA;
      ctx.beginPath();
      ctx.moveTo(at80X[s], start);
      if (gap > start && gap < base) {
        ctx.lineTo(at80X[s], Math.min(end, gap - space2));
        if (end > gap + space2) {
          ctx.moveTo(at80X[s], gap + space2);
          ctx.lineTo(at80X[s], end);
        }
      } else {
        ctx.lineTo(at80X[s], end);
      }
      ctx.stroke();
    }
    ctx.setLineDash(solid);

    for (let s = 0; s < SERIES.length; s++) {
      const { column, at80, label, labelRank } = SERIES[s];
      const ys = cornerY[s];
      const color = s === 0 ? colors.accent : colors.ink;
      ctx.strokeStyle = ctx.fillStyle = color;

      // The curve: its corners between `from` and `to`, and the two ends.
      if (to > from) {
        ctx.lineWidth = WEIGHTS[s];
        ctx.globalAlpha = ALPHAS[s];
        ctx.beginPath();
        ctx.moveTo(fromX, state.y(shareAt(from, column)));
        for (let i = 0; i < CORNERS.length; i++) {
          if (CORNERS[i] > from && CORNERS[i] < to) ctx.lineTo(cornerX[i], ys[i]);
        }
        const endY = state.y(shareAt(to, column));
        ctx.lineTo(toX, endY);
        ctx.stroke();

        // The rider: a dot on the curve and a short tick through it.
        if (riders) {
          const riderY = state.y(shareAt(riderRank, column));
          ctx.globalAlpha = riders;
          ctx.fillRect(Math.round(riderX), riderY - space3, 1, space3 * 2);
          ctx.beginPath();
          ctx.arc(riderX, riderY, DOT + 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Where it passes 80%: a dot, and the rank.
      const passed = notes * clamp01((to - at80) / (at80 * 0.12));
      if (passed) {
        ctx.globalAlpha = passed;
        ctx.beginPath();
        ctx.arc(at80X[s], at80Y[s], DOT + breath, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colors.ink;
        ctx.fillText(AT_80[s], at80X[s] + DOT + space1, state.at80LabelY);
        ctx.fillStyle = color;
      }

      // Its point in the top five.
      const five = notes * clamp01((to - TOP_FIVE) / 3);
      if (five) {
        ctx.globalAlpha = five;
        ctx.beginPath();
        ctx.arc(fiveX, fiveY[s], DOT + breath, 0, Math.PI * 2);
        ctx.fill();
      }

      // Its name, in its colour.
      const named = notes * clamp01((to - labelRank) / (labelRank * 0.3));
      if (named && !Number.isNaN(nameX[s])) {
        ctx.globalAlpha = named * ALPHAS[s];
        ctx.textAlign = s === 0 ? 'right' : 'left';
        ctx.fillText(label, nameX[s] + (s === 0 ? tracking : 0), state.nameY[s]);
        ctx.textAlign = 'left';
      }
    }

    // Top five: the bracket between the two points, and the labels on short leaders.
    const five = notes * clamp01((to - TOP_FIVE) / 3);
    if (five) {
      const grown = easeOutCubic(five);
      ctx.lineWidth = 1;
      ctx.strokeStyle = colors.ink;
      ctx.globalAlpha = five * 0.6;
      ctx.beginPath();
      ctx.moveTo(fiveX, fiveY[1] - DOT - 1);
      ctx.lineTo(fiveX, lerp(fiveY[1] - DOT - 1, fiveY[0] + DOT + 1, grown));
      if (fiveLabelX) {
        for (let s = 0; s < SERIES.length; s++) {
          ctx.moveTo(fiveX + DOT + space1, fiveY[s]);
          ctx.lineTo(lerp(fiveX + DOT + space1, fiveLabelX - space1, grown), fiveY[s]);
        }
      }
      ctx.stroke();
      if (fiveLabelX) {
        ctx.globalAlpha = clamp01(five * 2 - 1);
        ctx.fillStyle = colors.accent;
        ctx.fillText(TOP_FIVE_LABELS[0], fiveLabelX, state.fiveBaselines[0]);
        ctx.fillStyle = colors.ink;
        ctx.fillText(TOP_FIVE_LABELS[1], fiveLabelX, state.fiveBaselines[1]);
        ctx.fillStyle = colors.dim;
        ctx.fillText(TOP_FIVE_TITLE, fiveLabelX, state.fiveBaselines[2]);
      }
    }

    // Readout: dim key, bright value. It follows the yellow cab rider: the last row of the table
    // that the rider has passed, held until the next, so only numbers that are in the data. In
    // the still it shows the top five, the number of the section.
    let row = TOP_FIVE_ROW;
    if (!still) {
      const at = drawing ? to : riderRank;
      row = 1;
      while (row < TABLE.length - 1 && TABLE[row + 1][0] <= at) row++;
    }
    if (row !== readout.row) {
      readout.row = row;
      readout.values[0] = pad(TABLE[row][0]);
      readout.values[1] = `${TABLE[row][YELLOW_CAB].toFixed(2)}%`;
      readout.values[2] = `${TABLE[row][APPS].toFixed(2)}%`;
    }
    const valueX = textSize * 9;
    ctx.globalAlpha = shown;
    for (let line = 0; line < 4; line++) {
      const lineY = textSize + line * (textSize + space2);
      ctx.fillStyle = colors.dim;
      ctx.fillText(
        line === 0 ? 'ZONE RANK' : line === 3 ? '80% AT' : SERIES[line - 1].label,
        0,
        lineY,
      );
      ctx.fillStyle = colors.ink;
      ctx.fillText(line === 3 ? AT_80.join(' / ') : readout.values[line], valueX, lineY);
    }
  },
});
