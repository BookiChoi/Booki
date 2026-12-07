import { products } from '../data/online-retail';
import { clamp01, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 05 of Online Retail. Main verb: stack. Products stack up in the left column, best sellers
 * first, one chip for every ten. The right column fills with their share of sales. The first 803
 * products already carry 78.2%, 868 reach 80%; all the others add the last fifth. The columns
 * are full and stay full. A highlight walks up the stack, chip by chip, and the band between
 * the columns goes with it: so few products, so much of the sales.
 */

const PER_CHIP = 10;
const CHIPS = Math.round(products.total / PER_CHIP); // 4,019 ÷ 10 -> 402
const PER_ROW = 6; // chips; 402 = 6 × 67 rows
const CHIP_ROWS = CHIPS / PER_ROW;
// The points that are known: products so far, share of sales. Between them the share is drawn as
// a straight line: the shape there is assumed, not measured.
const KNOWN = [
  [0, 0],
  [products.top20Count, products.top20Pct],
  [products.for80Count, 80],
  [products.total, 100],
];
const TOTAL = products.total.toLocaleString('en-US');
const FIFTH = `${products.top20Count} · ${products.top20Pct}%`;
const EIGHTY = '80%';
const FOR_EIGHTY = String(products.for80Count);
const KEYS = ['PRODUCTS', 'SALES'];
const TITLES = ['PRODUCTS', 'SALES'];
const LEGEND = `1 CHIP = ${PER_CHIP} PRODUCTS`;
const NOTE = 'SHIPPING AND FEES LEFT OUT';

/** Share of sales of the first `count` products. */
function shareOf(count: number) {
  for (let i = 1; i < KNOWN.length; i++) {
    if (count <= KNOWN[i][0]) {
      const part = (count - KNOWN[i - 1][0]) / (KNOWN[i][0] - KNOWN[i - 1][0]);
      return lerp(KNOWN[i - 1][1], KNOWN[i][1], part);
    }
  }
  return 100;
}

// The walk, s: a highlight goes up the stack chip by chip, with a pause at 803 and at 868
// products, on to the top, and starts again at the bottom. Nothing is cleared.
const FIRST = 1.5; // to 803
const PAUSE = 1;
const SECOND = 0.3; // to 868
const REST = 1.5; // to the top
const SECOND_AT = FIRST + PAUSE;
const REST_AT = SECOND_AT + SECOND + PAUSE;
const ROUND = REST_AT + REST;
const TRAIL = 6; // chips behind the highlight that still glow

export default defineFigure({
  ariaLabel:
    'Two columns: 4,019 products stacked from the best seller up, one chip for every ten, and their share of sales from 0 to 100%. The first 803 products bring in 78.2% of sales. 868 products reach 80%. All the other products add the last fifth. Shipping and fees are left out.',
  // The figure fades in, full. The highlight walks without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { textSize, cap, space2, space3, space5, widthOf } = tokens;
    // Top to bottom: readout, the names of the columns, the columns, the legend and the note.
    const titleY = readoutHeight(tokens, KEYS.length) + space5 + cap;
    const top = Math.round(titleY + space3);
    const isNarrow = widthOf(LEGEND) + widthOf(NOTE) + space5 > width; // then on two lines
    const base = Math.round(height - textSize * (isNarrow ? 2 : 1) - space2 * (isNarrow ? 1 : 0) - space3);
    const columnHeight = Math.max(base - top, 1);
    // Left and right of the columns: their numbers.
    const leftRoom = Math.ceil(widthOf(TOTAL) + space3);
    const rightRoom = Math.ceil(widthOf(FIFTH) + space3);
    const columnWidth = Math.max(Math.round((width - leftRoom - rightRoom) * 0.3), PER_ROW * 2);
    const chipWidth = columnWidth / PER_ROW;
    const chipHeight = columnHeight / CHIP_ROWS;
    return {
      ...tokens,
      width,
      titleY,
      top,
      base,
      columnHeight,
      columnWidth,
      leftX: leftRoom,
      rightX: width - rightRoom - columnWidth,
      chipWidth,
      chipHeight,
      gap: chipHeight >= 4 ? 1 : 0,
      legendY: height - 1,
      noteX: isNarrow ? 0 : width - widthOf(NOTE),
      noteY: isNarrow ? height - 1 - textSize - space2 : height - 1,
      keyWidth: readoutKeyWidth(tokens, KEYS),
      values: ['', ''],
      shown: { count: -1 },
      dash: [space2 / 2, space2 / 2],
      solid: [] as number[],
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { top, base, columnHeight, columnWidth, leftX, rightX, chipWidth, chipHeight, gap } = state;
    const { tracking, cap, space1, space2, space3 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: both columns full, with both marks
    const emptied = 0;
    const count = products.total; // the columns are full, always
    const share = 100;
    // Products the highlight has walked over. `still`: at the 868 that reach 80%.
    const time = idle % ROUND;
    const walked = still
      ? products.for80Count
      : time < SECOND_AT
        ? products.top20Count * clamp01(time / FIRST)
        : time < REST_AT
          ? lerp(products.top20Count, products.for80Count, clamp01((time - SECOND_AT) / SECOND))
          : lerp(products.for80Count, products.total, clamp01((time - REST_AT) / REST));
    const head = Math.min(Math.floor(walked / PER_CHIP), CHIPS - 1); // the chip it is on
    const walkedShare = shareOf(walked);
    const levelOf = (products_: number) => base - (products_ / products.total) * columnHeight;
    const shareY = (percent: number) => base - (percent / 100) * columnHeight;

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineWidth = 1;

    // The two columns: outline, name, the ends of their scales.
    ctx.globalAlpha = shown * 0.5;
    ctx.strokeStyle = colors.dim;
    ctx.strokeRect(leftX - 0.5, top - 0.5, columnWidth + 1, columnHeight + 1);
    ctx.strokeRect(rightX - 0.5, top - 0.5, columnWidth + 1, columnHeight + 1);
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.dim;
    ctx.fillText(TITLES[0], leftX, state.titleY);
    ctx.fillText(TITLES[1], rightX, state.titleY);
    ctx.fillText('100%', rightX + columnWidth + space3, top + cap);
    ctx.fillText('0%', rightX + columnWidth + space3, base);
    ctx.textAlign = 'right';
    ctx.fillText(TOTAL, leftX - space3 + tracking, top + cap);
    ctx.fillText('0', leftX - space3 + tracking, base);
    ctx.textAlign = 'left';
    ctx.fillText(LEGEND, 0, state.legendY);
    ctx.fillText(NOTE, state.noteX, state.noteY);

    // Left: the chips, from the bottom. The first 803 products in the accent, up to 868 white,
    // the rest grey.
    const chips = count / PER_CHIP;
    const whole = Math.min(Math.ceil(chips), CHIPS);
    for (let chip = 0; chip < whole; chip++) {
      const from = chip * PER_CHIP;
      const isFifth = from < products.top20Count;
      ctx.fillStyle = isFifth ? colors.accent : colors.ink;
      ctx.globalAlpha = shown * (isFifth ? 1 : from < products.for80Count ? 0.9 : 0.3);
      const chipX = leftX + (chip % PER_ROW) * chipWidth;
      const chipY = base - (Math.floor(chip / PER_ROW) + 1) * chipHeight + gap;
      ctx.fillRect(chipX, chipY, chipWidth - (chipWidth >= 4 ? 1 : 0), chipHeight - gap);
      // The highlight, and the few chips behind it.
      if (still || chip > head || chip <= head - TRAIL) continue;
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = shown * (1 - (head - chip) / TRAIL);
      ctx.fillRect(
        chipX,
        chipY,
        chipWidth - (chipWidth >= 4 ? 1 : 0),
        chipHeight - gap,
      );
    }

    // Right: the share of sales, in the same three parts.
    const fifthY = shareY(Math.min(share, products.top20Pct));
    const eightyY = shareY(Math.min(share, 80));
    const nowY = shareY(share);
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.accent;
    ctx.fillRect(rightX, fifthY, columnWidth, base - fifthY);
    ctx.fillStyle = colors.ink;
    ctx.globalAlpha = shown * 0.9;
    ctx.fillRect(rightX, eightyY, columnWidth, fifthY - eightyY);
    ctx.globalAlpha = shown * 0.3;
    ctx.fillRect(rightX, nowY, columnWidth, eightyY - nowY);

    // The band between the two tops. Dashed: between the known points its place is assumed.
    const leftEdge = leftX + columnWidth + space1;
    const rightEdge = rightX - space1;
    if (count > 0) {
      ctx.globalAlpha = shown * 0.07;
      ctx.fillStyle = colors.ink;
      ctx.beginPath();
      ctx.moveTo(leftEdge, base);
      ctx.lineTo(leftEdge, levelOf(walked));
      ctx.lineTo(rightEdge, shareY(walkedShare));
      ctx.lineTo(rightEdge, base);
      ctx.fill();
      ctx.globalAlpha = shown * 0.7;
      ctx.strokeStyle = colors.dim;
      ctx.setLineDash(state.dash);
      ctx.beginPath();
      ctx.moveTo(leftEdge, levelOf(walked));
      ctx.lineTo(rightEdge, shareY(walkedShare));
      ctx.stroke();
      // Where the highlight is in the share of sales.
      if (!still) {
        ctx.setLineDash(state.solid);
        ctx.globalAlpha = shown;
        ctx.fillStyle = colors.ink;
        ctx.fillRect(rightX, Math.round(shareY(walkedShare)) - 1, columnWidth, 2);
      }
      ctx.setLineDash(state.solid);
    }

    // The two marks, once the stack is there: 803 products and 78.2%, 868 products and 80%.
    const first = clamp01((count - products.top20Count + 1) / 1) * (1 - emptied);
    if (count >= products.top20Count - 0.5 && first > 0) {
      ctx.globalAlpha = shown * (1 - emptied);
      ctx.strokeStyle = ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.moveTo(leftEdge, levelOf(products.top20Count));
      ctx.lineTo(rightEdge, shareY(products.top20Pct));
      ctx.stroke();
      ctx.fillText(FIFTH, rightX + columnWidth + space3, shareY(products.top20Pct) + space1 + cap);
    }
    if (count >= products.for80Count - 0.5) {
      const y = Math.round(shareY(80)) + 0.5;
      ctx.globalAlpha = shown * (1 - emptied);
      ctx.strokeStyle = ctx.fillStyle = colors.ink;
      ctx.beginPath();
      ctx.moveTo(leftEdge, levelOf(products.for80Count));
      ctx.lineTo(rightEdge, y);
      ctx.stroke();
      ctx.setLineDash(state.dash);
      ctx.beginPath();
      ctx.moveTo(rightEdge, y);
      ctx.lineTo(rightX + columnWidth + space2, y);
      ctx.stroke();
      ctx.setLineDash(state.solid);
      ctx.fillText(EIGHTY, rightX + columnWidth + space3, y - space1);
      ctx.textAlign = 'right';
      ctx.fillText(FOR_EIGHTY, leftX - space3 + tracking, levelOf(products.for80Count) + cap / 2);
      ctx.textAlign = 'left';
    }

    // Readout: it counts with the highlight up to the 868 products that reach 80%, and stays
    // there while the highlight goes on to the top.
    const counted = Math.min(Math.round(walked), products.for80Count);
    if (counted !== state.shown.count) {
      const percent = shareOf(counted);
      state.shown.count = counted;
      state.values[0] = `${String(counted).padStart(4, '0')} / ${TOTAL}`;
      state.values[1] = `${Number.isInteger(percent) ? percent : percent.toFixed(1)}%`;
    }
    drawReadout(ctx, state, colors, shown, KEYS, state.values, state.keyWidth);
  },
});
