import { segments, top4Share, totalRevenue } from '../data/airbnb';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 02 of Airbnb. Main verb: dim. A grid of boroughs and room types. Each group has a square as
 * large as its share of the estimated revenue. The squares grow in, largest first, and stay; all
 * but the four largest dim to ghosts. The accent goes from one of the four to the next, with its
 * share.
 */

const BOROUGHS = ['Manhattan', 'Brooklyn', 'Queens', 'Bronx', 'Staten Island'];
const ROOMS = ['Entire home/apt', 'Private room', 'Hotel room', 'Shared room'];
const BOROUGH_LABELS = BOROUGHS.map((name) => name.toUpperCase());
// "Whole homes" in the copy; "Entire home/apt" in the data.
const ROOM_LABELS = ROOMS.map((name) => (name === 'Entire home/apt' ? 'WHOLE HOME' : name.toUpperCase()));
const TOP = 4;
const LARGEST = segments[0].share; // fills its cell
// Largest first, as in the data. `side` is the side of the square as a share of its cell: the
// area follows the share.
const GROUPS = segments.map(({ borough, room, share }, rank) => ({
  column: BOROUGHS.indexOf(borough),
  row: ROOMS.indexOf(room),
  side: Math.sqrt(share / LARGEST),
  label: `${share % 1 && share !== 39 ? share.toFixed(2) : share.toFixed(1)}%`, // as in the copy
  isTop: rank < TOP,
}));
// Cells of the grid without a group: no such listings.
const EMPTY: { column: number; row: number }[] = [];
for (let row = 0; row < ROOMS.length; row++) {
  for (let column = 0; column < BOROUGHS.length; column++) {
    if (!GROUPS.some((group) => group.column === column && group.row === row)) EMPTY.push({ column, row });
  }
}
const KEYS = ['GROUPS', 'SHARE', 'TOTAL'];
const VALUES = [
  `${String(TOP).padStart(2, '0')} / ${GROUPS.length}`,
  `${top4Share}%`,
  `$${Math.round(totalRevenue / 1e6)}M`, // 389,298,622 -> $389M
];

// Once, s.
const LEAD = 0;
const GROW = 0.6; // a square
const GROW_STEP = (1.5 - GROW) / (GROUPS.length - 1); // all of them: 1.5 s
const DIM = 0.5;
const DIM_AT = 1.5;
// After that: the accent on one of the four largest at a time.
const EACH = 1.5; // s
const CROSS = 0.25; // of it, from one to the next
const SMALLEST = 3; // px, a square is never smaller: every group can be seen

export default defineFigure({
  ariaLabel:
    'A grid of five boroughs and four room types: 18 groups of listings, each with a square as large as its share of the estimated yearly revenue of $389 million. Four groups hold 84.2%: whole homes in Manhattan 39.0%, whole homes in Brooklyn 19.28%, private rooms in Brooklyn 13.25%, private rooms in Manhattan 12.69%. The other 14 groups are small. The Bronx and Staten Island have no hotel rooms.',
  // The readout and the grid fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { cap, space2, space3, space5, widthOf } = tokens;
    const left = Math.ceil(Math.max(...ROOM_LABELS.map(widthOf)) + space5);
    const headerY = readoutHeight(tokens, KEYS.length) + space5 + cap;
    const top = headerY + space3;
    const cellWidth = (width - left) / BOROUGHS.length;
    const cellHeight = (height - top) / ROOMS.length;
    const size = Math.floor(Math.min(cellWidth, cellHeight) - space2); // side of the largest square
    return {
      ...tokens,
      headerY,
      size,
      // Middle of each column and row.
      columnX: BOROUGHS.map((_, column) => left + (column + 0.5) * cellWidth),
      rowY: ROOMS.map((_, row) => top + (row + 0.5) * cellHeight),
      labelWidth: GROUPS.map(({ label }) => widthOf(label)),
      keyWidth: readoutKeyWidth(tokens, KEYS),
      dash: [space2 / 2, space2 / 2],
      solid: [] as number[],
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { size, columnX, rowY, tracking, cap } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: dimmed, the four largest in the accent with their shares
    const time = idle;
    const dimmed = still ? 1 : easeInOutCubic(clamp01((time - DIM_AT) / DIM));
    const left = 0;
    // Which of the four has the accent, and how far it has come over from the one before.
    const turn = Math.max(time - DIM_AT, 0) / EACH;
    const lit = Math.floor(turn) % TOP;
    const crossed = clamp01((turn - Math.floor(turn)) / CROSS);

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineWidth = 1;

    // Names of the boroughs and of the room types.
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.dim;
    ctx.textAlign = 'center';
    for (let column = 0; column < BOROUGHS.length; column++) {
      ctx.fillText(BOROUGH_LABELS[column], columnX[column] + tracking / 2, state.headerY);
    }
    ctx.textAlign = 'left';
    for (let row = 0; row < ROOMS.length; row++) ctx.fillText(ROOM_LABELS[row], 0, rowY[row] + cap / 2);

    // Cells without a group: a dashed outline and a dash.
    ctx.strokeStyle = colors.dim;
    ctx.setLineDash(state.dash);
    ctx.textAlign = 'center';
    for (const { column, row } of EMPTY) {
      const side = Math.round(size * 0.3);
      ctx.strokeRect(Math.round(columnX[column] - side / 2) + 0.5, Math.round(rowY[row] - side / 2) + 0.5, side, side);
      ctx.fillText('—', columnX[column], rowY[row] + cap / 2);
    }
    ctx.textAlign = 'left';
    ctx.setLineDash(state.solid);

    for (let i = 0; i < GROUPS.length; i++) {
      const group = GROUPS[i];
      const grown = still ? 1 : easeOutCubic(clamp01((time - LEAD - i * GROW_STEP) / GROW)) * (1 - left);
      if (grown <= 0) continue;
      const side = Math.max(Math.round(size * group.side * grown), SMALLEST);
      const x = Math.round(columnX[group.column] - side / 2);
      const y = Math.round(rowY[group.row] - side / 2);

      // The square: white, then in the accent for the four largest and a ghost for the others.
      // Always with an outline, so that the smallest groups can be seen too.
      // How much of the accent it has: all four in the still, one at a time otherwise.
      const accent = !group.isTop
        ? 0
        : still
          ? 1
          : i === lit
            ? crossed
            : i === (lit + TOP - 1) % TOP && turn >= 1
              ? 1 - crossed
              : 0;
      ctx.fillStyle = ctx.strokeStyle = colors.ink;
      ctx.globalAlpha = shown * clamp01(grown * 4) * lerp(0.85, group.isTop ? 0.45 * (1 - accent) : 0.12, dimmed);
      ctx.fillRect(x, y, side, side);
      ctx.globalAlpha = shown * clamp01(grown * 4) * lerp(0.85, group.isTop ? 0.7 * (1 - accent) : 0.45, dimmed);
      ctx.strokeRect(x + 0.5, y + 0.5, side - 1, side - 1);
      if (accent * dimmed <= 0) continue;
      ctx.fillStyle = colors.accent;
      ctx.globalAlpha = shown * dimmed * accent;
      ctx.fillRect(x, y, side, side);
      // Its share, cut out of the square.
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = dimmed * accent;
      ctx.fillText(group.label, columnX[group.column] - state.labelWidth[i] / 2, rowY[group.row] + cap / 2);
      ctx.globalCompositeOperation = 'source-over';
    }

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
  },
});
