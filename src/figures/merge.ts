import { data, genres, halves, meanShare } from '../data/netflix';
import { clamp01, easeInOutCubic, easeOutCubic } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 03 of Netflix. Main verb: merge. Seven report columns on the left, one per half-year, as
 * high as its number of rows. Dots leave them and merge into seven hubs on the right, one per
 * genre, as large as its average share of viewing. A bracket beside the hubs gives how much of the
 * viewing hours the labelled titles cover.
 */

const COUNT = genres.length;
const NAMES = genres.map((genre) => genre.toUpperCase());
const MEANS = genres.map((genre) => meanShare[genre]);
const MEAN_LABELS = MEANS.map((share) => `${share.toFixed(2)}%`);
const MEAN_TOTAL = MEANS.reduce((sum, share) => sum + share, 0);
const ROOTS = MEANS.map(Math.sqrt); // the area of a hub is its share
const ROWS = data.rowsByHalf;
const MOST_ROWS = Math.max(...ROWS);
const ROW_TOTAL = ROWS.reduce((sum, rows) => sum + rows, 0);
// Rounded from rowsByHalf: 18,214 -> "18.2K".
const ROW_LABELS = ROWS.map((rows) => `${(rows / 1000).toFixed(1)}K`);
const HALF_LABELS = halves.map((half) => half.split(' '));
const KEYS = ['ROWS', 'MATCHED'];
const MATCHED = `${Math.round(data.matchedPct)}%`;
const VALUES = [data.rows.toLocaleString('en-US'), ''];
const COVER_KEY = 'LABELLED';
const COVER = `${data.labelledHoursPct[0]}–${data.labelledHoursPct[1]}% OF HOURS, PER HALF-YEAR`;

const DOTS = 300;
const PERIOD = 5.2; // s, from one start of a dot to its next
const TRAVEL = 2.8; // s, from its column to its hub
const FADE = 0.12; // share of the way over which a dot comes and goes
const DOT = 2.5; // px

export default defineFigure({
  ariaLabel:
    'Seven report columns, one per half-year from the first half of 2023 to the first half of 2026, with 15,563 to 18,214 rows each: 115,956 rows in all. Dots flow from the columns into seven genre groups, sized by average share of viewing: Crime & Thriller 30.94%, Comedy & Romance 20.65%, Animation 13.54%, Sci-Fi & Fantasy 9.56%, Action & Adventure 8.45%, Documentary & Reality 6.21%, Kids & Family 5.78%. The labelled titles cover 80.4 to 85.6% of the viewing hours in each half-year. 94% of the titles found a match.',
  // The readout, the columns and the hubs fade in. After that the dots flow without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height, compact, random }) {
    const tokens = readLabelTokens();
    const { textSize, cap, space1, space2, space3, space5, widthOf } = tokens;
    const top = readoutHeight(tokens, KEYS.length) + space5;

    // Left: the columns, with the number of rows above and the half-year below each.
    const base = Math.round(height - textSize * 2 - space2 - space1);
    const pitch = Math.max(Math.min(width * 0.36, textSize * 4.5 * COUNT) / COUNT, widthOf('18.2K') + space1);
    const columnWidth = Math.max(Math.round(pitch * 0.16), 4);
    const tallest = base - top - cap - space2;
    const columnX = ROWS.map((_, i) => Math.round((i + 0.5) * pitch));
    const columnHeight = ROWS.map((rows) => (rows / MOST_ROWS) * tallest);

    // Right: the hubs, largest at the top, their names beside them, a bracket at the right edge.
    // Below them, two lines: how much of the hours the labelled titles cover.
    const nameWidth = Math.max(...NAMES.map(widthOf)) + space3;
    const binHeight = textSize * 2 + space1 + space3;
    const rootTotal = ROOTS.reduce((sum, root) => sum + root, 0);
    const room = height - top;
    const scale = Math.min(
      (room - binHeight - space3 * COUNT) / (2 * rootTotal),
      (width * 0.11) / ROOTS[0],
    );
    const gap = (room - binHeight - 2 * rootTotal * scale) / COUNT;
    const radius = ROOTS.map((root) => root * scale);
    const hubX = Math.round(width - nameWidth - space3 - space3 - radius[0]);
    const hubY: number[] = [];
    let at = top;
    for (let i = 0; i < COUNT; i++) {
      hubY.push(at + radius[i]);
      at += radius[i] * 2 + gap;
    }
    const coverY = at - gap + space3; // top of the two lines

    // Each dot has its column, its height in it, and its hub for good. Columns by
    // their rows, hubs by their share.
    const count = compact ? DOTS / 2 : DOTS;
    const fromX = new Float32Array(count);
    const fromY = new Float32Array(count);
    const toX = new Float32Array(count);
    const toY = new Float32Array(count);
    const offset = new Float32Array(count);
    const tone = new Float32Array(count); // brightness
    const order = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) {
      const other = Math.floor(random() * (i + 1));
      [order[i], order[other]] = [order[other], order[i]];
    }
    for (let i = 0; i < count; i++) {
      let column = 0;
      let rows = random() * ROW_TOTAL;
      while (column < COUNT - 1 && rows > ROWS[column]) rows -= ROWS[column++];
      fromX[i] = columnX[column] + (random() - 0.5) * columnWidth;
      fromY[i] = base - random() * columnHeight[column];

      // Evenly over the hubs, so that each gets its share of the dots exactly.
      let hub = 0;
      let share = ((order[i] + 0.5) / count) * MEAN_TOTAL;
      while (hub < COUNT - 1 && share > MEANS[hub]) share -= MEANS[hub++];
      const angle = random() * Math.PI * 2;
      const reach = Math.sqrt(random()) * radius[hub] * 0.6;
      toX[i] = hubX + Math.cos(angle) * reach;
      toY[i] = hubY[hub] + Math.sin(angle) * reach;
      tone[i] = 0.55 + random() * 0.45;
      offset[i] = random();
    }

    return {
      ...tokens,
      base,
      columnX,
      columnWidth,
      columnHeight,
      radius,
      hubX,
      hubY,
      coverY,
      bracketTop: hubY[0] - radius[0],
      bracketBottom: hubY[COUNT - 1] + radius[COUNT - 1],
      width,
      nameX: hubX + radius[0] + space3,
      count,
      fromX,
      fromY,
      toX,
      toY,
      offset,
      tone,
      keyWidth: readoutKeyWidth(tokens, KEYS),
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { base, columnX, columnWidth, columnHeight, radius, hubX, hubY, nameX } = state;
    const { fromX, fromY, toX, toY, offset, tone, count } = state;
    const { textSize, tracking, cap, space1, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: the dots of one moment, on their way
    const time = still ? PERIOD * 0.4 : idle;

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;

    // Columns: one report each.
    ctx.textAlign = 'center';
    for (let i = 0; i < columnX.length; i++) {
      const x = columnX[i];
      const columnTop = base - columnHeight[i];
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = shown * 0.3;
      ctx.fillRect(x - columnWidth / 2, columnTop, columnWidth, columnHeight[i]);
      ctx.globalAlpha = shown;
      ctx.fillRect(x - columnWidth / 2, columnTop, columnWidth, 1);
      ctx.fillStyle = colors.dim;
      ctx.fillText(ROW_LABELS[i], x + tracking / 2, columnTop - space2);
      ctx.fillText(HALF_LABELS[i][0], x + tracking / 2, base + space2 + cap);
      ctx.fillText(HALF_LABELS[i][1], x + tracking / 2, base + space2 + cap + space1 + textSize);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = colors.dim;
    ctx.globalAlpha = shown;
    ctx.fillRect(0, base, columnX[columnX.length - 1] + columnX[0], 1);

    // Dots, each on a curve that leaves its column and arrives at its hub level.
    ctx.fillStyle = colors.accent; // in flight: the accent
    for (let i = 0; i < count; i++) {
      const cycle = (time / PERIOD + offset[i]) % 1;
      const way = (cycle * PERIOD) / TRAVEL;
      if (way >= 1 || (still && (way < FADE || way > 1 - FADE))) continue;
      const t = easeInOutCubic(way);
      const u = 1 - t;
      const middle = (fromX[i] + toX[i]) / 2;
      // Cubic curve with both handles at the middle: level at its two ends.
      const x = u * u * u * fromX[i] + 3 * u * t * middle + t * t * t * toX[i];
      const y = u * u * (u + 3 * t) * fromY[i] + t * t * (3 * u + t) * toY[i];
      const fade = clamp01(way / FADE) * clamp01((1 - way) / FADE);
      ctx.globalAlpha = shown * fade * tone[i];
      ctx.fillRect(x - DOT / 2, y - DOT / 2, DOT, DOT);
    }

    // Hubs: one per genre.
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = colors.ink;
    for (let i = 0; i < radius.length; i++) {
      ctx.beginPath();
      ctx.arc(hubX, hubY[i], radius[i], 0, Math.PI * 2);
      ctx.globalAlpha = shown * 0.6;
      ctx.stroke();
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.ink;
      ctx.fillText(NAMES[i], nameX, hubY[i] - space1 / 2);
      ctx.fillStyle = colors.dim;
      ctx.fillText(MEAN_LABELS[i], nameX, hubY[i] + space1 / 2 + cap + space1 / 2);
    }
    // Bracket at the right edge, around all hubs: the labelled titles. Below it, how much of the
    // viewing hours they cover.
    const bracketX = Math.floor(state.width) - 0.5;
    ctx.strokeStyle = colors.dim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bracketX - space2, state.bracketTop + 0.5);
    ctx.lineTo(bracketX, state.bracketTop + 0.5);
    ctx.lineTo(bracketX, state.bracketBottom - 0.5);
    ctx.lineTo(bracketX - space2, state.bracketBottom - 0.5);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillStyle = colors.dim;
    ctx.fillText(COVER_KEY, state.width + tracking, state.coverY + cap);
    ctx.fillStyle = colors.ink;
    ctx.fillText(COVER, state.width + tracking, state.coverY + cap + space1 + textSize);
    ctx.textAlign = 'left';

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
    // The match rate, in the accent.
    ctx.fillStyle = colors.accent;
    ctx.fillText(MATCHED, state.keyWidth, textSize * 2 + space2);
  },
});
