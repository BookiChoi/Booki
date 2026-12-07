import { customerGroups, customers } from '../data/online-retail';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 01 of Online Retail. Main verb: cluster. Dots drift in a loose cloud, then each goes to
 * its group of customers: more or fewer orders, more or less spend than the typical customer.
 * The size of a cluster is the share of sales of its group; how many customers it has stands
 * beside it. A bar under each group fills to its share of sales. One group carries the shop.
 * The clusters stay and stir; a thin stream of dots keeps running from each into its bar.
 */

const PER_POINT = 5; // dots per percent of sales: the area of a cluster follows the share
// Where each group stands: column (orders), row (spend, the larger on top).
const PLACES: Record<string, [number, number]> = {
  VIP: [1, 0],
  'Big Spender': [0, 0],
  'Loyal Small Buyer': [1, 1],
  Casual: [0, 1],
};
// Dots per group: share of sales × 5, rounded (85.1% -> 426, 6.8% -> 34, 1.5% -> 8, 6.5% -> 33).
// For the eye: the size is the share, a dot is not a customer.
const GROUPS = customerGroups.map(({ group, customers: count, salesPct }) => ({
  label: group.toUpperCase(),
  dots: Math.round(salesPct * PER_POINT),
  count: `${count.toLocaleString('en-US')} CUSTOMERS`,
  share: salesPct,
  shareLabel: `${salesPct}%`,
  column: PLACES[group][0],
  row: PLACES[group][1],
  isTop: group === 'VIP',
}));
const DOTS = GROUPS.reduce((sum, { dots }) => sum + dots, 0);
const LARGEST = Math.max(...GROUPS.map(({ dots }) => dots));
const VIP = customerGroups[0];
const KEYS = ['VIP', 'SALES'];
const VALUES = [VIP.customers.toLocaleString('en-US'), `${VIP.salesPct}%`];
const COLUMN_LABELS = [`${customers.medianOrders} ORDERS OR FEWER`, `MORE THAN ${customers.medianOrders} ORDERS`];
const ROW_LABELS = [`MORE THAN £${customers.medianSpend}`, `£${customers.medianSpend} OR LESS`];
const LEGEND = 'SIZE = SHARE OF SALES';
const GOLDEN = Math.PI * (3 - Math.sqrt(5)); // angle from one dot of a cluster to the next

// Once, s: clustered, with the bars, within 2 s.
const LEAD = 0.1; // the cloud
const SPREAD = 0.4; // the dots do not leave together
const GATHER = 1; // a dot, to its group
const BAR = 0.5;
const BARS_AT = LEAD + SPREAD + GATHER;
// After that, per bar: dots from the cluster down into the bar. For the eye only; no rate.
const FEED = 5; // dots
const FEED_SPEED = 0.6; // of the way, per s
const DRIFT = 10; // px, in the cloud
const JITTER = 0.7; // px, in a cluster
const BAR_HEIGHT = 3;

export default defineFigure({
  ariaLabel:
    'Known customers in four groups, each drawn as a cluster as large as its share of sales, sorted by orders (2 or fewer, more than 2) and spend (£671.69 or less, more than £671.69). VIP, 1,720 customers with more of both, bring in 85.1% of sales to known customers. Big Spender, 445 customers, 6.8%. Loyal Small Buyer, 283 customers, 1.5%. Casual, 1,883 customers, 6.5%.',
  // The readout and the regions fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height, random }) {
    const tokens = readLabelTokens();
    const { cap, space2, space3, space5, widthOf } = tokens;
    // Top to bottom: readout, then twice the name of a row and its two regions, then the names
    // of the columns.
    const top = readoutHeight(tokens, KEYS.length) + space5;
    const rowLabel = cap + space2;
    const regionWidth = Math.floor((width - space3) / 2);
    const regionHeight = Math.max(Math.floor((height - top - rowLabel * 2 - space3 - cap - space3) / 2), 1);
    const regionX = [0, width - regionWidth];
    const regionY = [top + rowLabel, top + rowLabel * 2 + regionHeight + space3].map(Math.round);
    // In a region: its name, the cluster, the share of sales and its bar.
    const clusterTop = space3 + cap + space2;
    const clusterBottom = regionHeight - space3 - BAR_HEIGHT - space2 - cap - space2;
    const largest = Math.max(Math.min(regionWidth / 2 - space3, (clusterBottom - clusterTop) / 2), 1);
    const dot = Math.max(Math.min((largest / Math.sqrt(LARGEST)) * 0.55, 3), 1); // px, radius

    const startX = new Float32Array(DOTS);
    const startY = new Float32Array(DOTS);
    const toX = new Float32Array(DOTS);
    const toY = new Float32Array(DOTS);
    const phase = new Float32Array(DOTS);
    const feedX: number[] = []; // per group: under its cluster, where the stream starts
    const feedY: number[] = [];
    const countX: number[] = [];
    const countY: number[] = [];
    let index = 0;
    for (const group of GROUPS) {
      const centreX = regionX[group.column] + regionWidth / 2;
      const centreY = regionY[group.row] + (clusterTop + clusterBottom) / 2;
      // The same density in all four: the area of a cluster follows its customers.
      const radius = largest * Math.sqrt(group.dots / LARGEST);
      feedX.push(centreX);
      feedY.push(centreY + radius + dot * 2);
      // How many customers: right of the cluster, or under the name where that does not fit.
      const beside = centreX + radius + space3;
      const fits = beside + widthOf(group.count) <= regionX[group.column] + regionWidth - space2;
      countX.push(fits ? beside : regionX[group.column] + space3);
      countY.push(fits ? centreY + cap / 2 : regionY[group.row] + space3 + cap * 2 + space2);
      for (let i = 0; i < group.dots; i++, index++) {
        const distance = radius * Math.sqrt((i + 0.5) / group.dots);
        toX[index] = centreX + Math.cos(i * GOLDEN) * distance;
        toY[index] = centreY + Math.sin(i * GOLDEN) * distance;
        // The cloud: anywhere over the regions. The same places on every load.
        startX[index] = lerp(DRIFT, width - DRIFT, random());
        startY[index] = lerp(regionY[0] + DRIFT, regionY[1] + regionHeight - DRIFT, random());
        phase[index] = random();
      }
    }
    return {
      ...tokens,
      width,
      regionWidth,
      regionHeight,
      regionX,
      regionY,
      dot,
      startX,
      startY,
      toX,
      toY,
      phase,
      feedX,
      feedY,
      countX,
      countY,
      columnsY: regionY[1] + regionHeight + space3 + cap,
      legendWidth: widthOf(LEGEND),
      keyWidth: readoutKeyWidth(tokens, KEYS),
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { regionWidth, regionHeight, regionX, regionY, dot, startX, startY, toX, toY, phase } = state;
    const { tracking, cap, space1, space2, space3 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: clustered, with the bars
    const time = idle;
    const kept = 1;
    const sorted = (still ? 1 : easeInOutCubic(clamp01((time - LEAD) / (SPREAD + GATHER)))) * kept;
    const filled = (still ? 1 : easeOutCubic(clamp01((time - BARS_AT) / BAR))) * kept;

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineWidth = 1;

    // Names of the rows and columns, and what a dot is.
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.dim;
    for (let row = 0; row < 2; row++) ctx.fillText(ROW_LABELS[row], 0, regionY[row] - space2);
    ctx.textAlign = 'center';
    for (let column = 0; column < 2; column++) {
      ctx.fillText(COLUMN_LABELS[column], regionX[column] + regionWidth / 2 + tracking / 2, state.columnsY);
    }
    ctx.textAlign = 'left';
    ctx.fillText(LEGEND, state.width - state.legendWidth, state.textSize);

    let index = 0;
    for (let g = 0; g < GROUPS.length; g++) {
      const group = GROUPS[g];
      const x = regionX[group.column];
      const y = regionY[group.row];

      // The region and the name of its group.
      ctx.globalAlpha = shown * 0.5;
      ctx.strokeStyle = colors.dim;
      ctx.strokeRect(x + 0.5, y + 0.5, regionWidth - 1, regionHeight - 1);
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.ink;
      ctx.fillText(group.label, x + space3, y + space3 + cap);
      ctx.fillStyle = colors.dim;
      ctx.globalAlpha = shown * sorted;
      ctx.fillText(group.count, state.countX[g], state.countY[g]);

      // Its dots: from the cloud to the cluster. They never stand quite still.
      ctx.beginPath();
      for (let i = 0; i < group.dots; i++, index++) {
        const gathered = still
          ? 1
          : easeInOutCubic(clamp01((time - LEAD - phase[index] * SPREAD) / GATHER)) * kept;
        const sway = lerp(DRIFT, JITTER, gathered);
        const turn = phase[index] * Math.PI * 2;
        const dotX = lerp(startX[index], toX[index], gathered) + Math.sin(idle * 0.5 + turn) * sway;
        const dotY = lerp(startY[index], toY[index], gathered) + Math.cos(idle * 0.4 + turn * 3) * sway;
        ctx.moveTo(dotX + dot, dotY);
        ctx.arc(dotX, dotY, dot, 0, Math.PI * 2);
      }
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = shown * lerp(0.6, group.isTop ? 0 : 0.45, sorted);
      ctx.fill();
      if (group.isTop && sorted > 0) {
        ctx.fillStyle = colors.accent;
        ctx.globalAlpha = shown * sorted;
        ctx.fill();
      }

      // Its share of sales: a bar on a scale from 0 to 100%, the width of the region.
      const barX = x + space3;
      const barY = y + regionHeight - space3 - BAR_HEIGHT;
      const barWidth = regionWidth - space3 * 2;
      ctx.globalAlpha = shown * 0.5;
      ctx.fillStyle = colors.dim;
      ctx.fillRect(barX, barY + 1, barWidth, 1);
      ctx.fillRect(barX, barY - space1, 1, BAR_HEIGHT + space1);
      ctx.fillRect(barX + barWidth - 1, barY - space1, 1, BAR_HEIGHT + space1);
      if (filled <= 0) continue;
      ctx.globalAlpha = shown * (group.isTop ? 1 : 0.6);
      ctx.fillStyle = group.isTop ? colors.accent : colors.ink;
      ctx.fillRect(barX, barY, Math.max((barWidth * group.share * filled) / 100, 1), BAR_HEIGHT);
      ctx.globalAlpha = shown * clamp01(filled * 2);
      ctx.fillStyle = colors.ink;
      ctx.fillText(group.shareLabel, barX + space2, barY - space2);

      // The stream into the bar.
      if (still || filled < 1) continue;
      const fill = Math.max((barWidth * group.share) / 100, space2);
      ctx.fillStyle = group.isTop ? colors.accent : colors.ink;
      for (let k = 0; k < FEED; k++) {
        const way = (idle * FEED_SPEED + k / FEED + g * 0.13) % 1;
        ctx.globalAlpha = shown * 0.8 * clamp01(way * 5) * clamp01((1 - way) * 5);
        ctx.fillRect(
          lerp(state.feedX[g], barX + fill * ((k * 0.37 + 0.2) % 1), way * way) - 1,
          lerp(state.feedY[g], barY, way) - 1,
          2,
          2,
        );
      }
    }

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
  },
});
