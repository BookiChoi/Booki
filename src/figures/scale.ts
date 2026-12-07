import { APPS, TOLL_ZONE_RIDES, YELLOW_CAB } from '../data/yellow-cap';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';

/*
 * Fig. 06 of Yellow Cap. Main verb: scale. Each fleet is one bar, all its rides: the rides in the
 * toll zone solid, the rides elsewhere hatched. The bar stretches from its length of 2024 to that
 * of 2026. For yellow cabs both parts grow, the part elsewhere more, so the zone is a smaller
 * slice of a longer bar. For Uber / Lyft the zone part shrinks. Then the bars go back.
 */

const FLEET_NAMES = { [YELLOW_CAB]: 'YELLOW CAB', [APPS]: 'UBER / LYFT' };
/** "+9.2%", "−7.3%": the change from `before` to `after`. */
const change = (before: number, after: number) => {
  const percent = (after / before - 1) * 100;
  return `${percent > 0 ? '+' : '−'}${Math.abs(percent).toFixed(1)}%`;
};

const ROWS = ([YELLOW_CAB, APPS] as const).map((fleet) => {
  const [before, after] = TOLL_ZONE_RIDES.filter((row) => row.fleet === fleet);
  const zone = { key: 'ZONE TRIPS', value: change(before.inZone, after.inZone), part: 0 };
  const elsewhere = {
    key: 'ELSEWHERE',
    value: change(before.all - before.inZone, after.all - after.inZone),
    part: 1,
  };
  return {
    name: FLEET_NAMES[fleet],
    before,
    after,
    // Brackets over the parts. Uber / Lyft: the zone only.
    notes: fleet === YELLOW_CAB ? [zone, elsewhere] : [zone],
    share: `${before.share.toFixed(2)}% → ${after.share.toFixed(2)}%`,
  };
});
const CAB = 0;
const PERIODS = [ROWS[CAB].before, ROWS[CAB].after].map(({ year }) => `JAN–SEP ${year}`);
const TOLL_NOTE = 'TOLL STARTS JAN 2025';
const SCALE_NOTE = 'EACH ROW ON ITS OWN SCALE';
const KEYS = ['PERIOD', 'CAB ZONE TRIPS', 'CAB SHARE', 'TOLL ZONE'];
const TOLL_ZONE = 'MANHATTAN BELOW 60TH STREET';
const withCommas = (count: number) => String(count).replace(/\B(?=(\d{3})+$)/g, ',');

const ROW_SPLIT = 0.6; // share of the height for the yellow cab row
const BAR = 0.5; // a bar, as a share of the height of its row, at most

// One round, s.
const BEFORE = 2; // the bars of 2024
const STRETCH = 1.5; // to 2026
const NOTES = 0.8; // the brackets draw on
const HOLD = 1.2; // with the brackets: 2 s on 2026
const BACK = 1.5; // to 2024, while the brackets fade
const BACK_AT = BEFORE + STRETCH + NOTES + HOLD;
const ROUND = BACK_AT + BACK;

const ZONE_ALPHA = [1, 0.45]; // the solid part, per row: the Uber / Lyft row is dimmer
const HATCH_ALPHA = [0.4, 0.22];
const EDGE_ALPHA = [0.5, 0.3];
const GHOST_ALPHA = 0.55;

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
  // The same numbers as TOLL_ZONE_RIDES, in words.
  ariaLabel:
    'Two bars, one per fleet, each on its own scale: all rides of January to September, in 2024 and stretched to 2026. The solid part is rides in the toll zone, Manhattan below 60th Street, the hatched part rides elsewhere. Yellow cabs: zone trips went from 21,879,062 to 23,901,494, up 9.2%; rides elsewhere grew 20.7%; the share of the zone fell from 73.65% to 71.66%. Uber and Lyft: zone trips fell 7.3%, and the share fell from 34.74% to 30.48%. The toll started in January 2025. This compares before and after; it does not show a cause.',
  // The readout and the bars of 2024 fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readTokens();
    const { textSize, tracking, space1, space2, space3, space5 } = tokens;
    const measure = document.createElement('canvas').getContext('2d')!;
    measure.font = tokens.font;
    measure.letterSpacing = `${tracking}px`;
    const widthOf = (text: string) => measure.measureText(text).width - tracking;
    const cap = textSize * 0.72; // height of the capitals
    const gap = widthOf(' ') + tracking * 2; // between a key and its value

    // Bottom: the two periods with the start of the toll between them, and the note on the
    // scale, on the same line if there is room.
    const periodWidths = PERIODS.map(widthOf);
    const tollX = periodWidths[0] + space2 * 2 + space5;
    const lastPeriodX = tollX + widthOf(TOLL_NOTE) + space2 * 2 + space5;
    const timelineWidth = lastPeriodX + periodWidths[1];
    const oneLine = timelineWidth + space5 + widthOf(SCALE_NOTE) <= width;
    const footer = oneLine ? textSize : textSize * 2 + space2;

    // Top to bottom: readout, the two rows, the footer.
    const top = textSize * KEYS.length + space2 * (KEYS.length - 1) + space5;
    const bottom = height - footer - space5;
    const head = cap + space3 + textSize + space2 + space1 + space2; // name, bracket and its label
    const foot = space1 + space2 + space1 + cap; // tick and the shares
    const ghost = space1; // the outline of 2024 stands out of the bar by this much
    let rowTop = top;
    const rows = ROWS.map(({ before, after, notes, share }, row) => {
      const rowHeight = (bottom - top) * (row === CAB ? ROW_SPLIT : 1 - ROW_SPLIT);
      const barHeight = Math.max(
        Math.min(rowHeight * BAR, rowHeight - head - foot - ghost * 2 - space5),
        space2,
      );
      const start = rowTop + (rowHeight - head - foot - ghost * 2 - barHeight) / 2;
      rowTop += rowHeight;
      const barY = Math.round(start + head + ghost);
      const barBottom = barY + Math.round(barHeight);
      const unit = width / Math.max(before.all, after.all); // px per ride: its own scale
      const elsewhere = (before.all - before.inZone) * unit;
      return {
        nameY: start + cap,
        noteY: start + cap + space3 + textSize, // baseline of the labels over the brackets
        bracketY: Math.round(start + cap + space3 + textSize + space2) + 0.5,
        barY,
        barHeight: barBottom - barY,
        shareY: barBottom + ghost + space1 + space2 + space1 + cap,
        zone: [before.inZone * unit, after.inZone * unit],
        all: [before.all * unit, after.all * unit],
        // The hatch lines of the part elsewhere keep their number, so they move apart as it grows.
        lines: Math.max(Math.round(elsewhere / (space1 * 1.5)), 1),
        noteWidths: notes.map(({ key, value }) => [
          widthOf(key),
          widthOf(key) + gap + widthOf(value),
        ]),
        shareWidths: [widthOf('SHARE'), widthOf('SHARE') + gap + widthOf(share)],
      };
    });

    return {
      ...tokens,
      width,
      cap,
      gap,
      ghost,
      rows,
      keyWidth: Math.max(...KEYS.map(widthOf)) + space5,
      footerY: height - footer + cap,
      tollX,
      lastPeriodX,
      periodWidths,
      tollWidth: widthOf(TOLL_NOTE),
      scaleNoteY: height - (oneLine ? textSize - cap : 0),
      dash: [space1, space1],
      solid: [] as number[],
      readout: { trips: -1, tripsText: '', share: -1, shareText: '' },
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { width, cap, gap, ghost, rows, dash, solid, readout } = state;
    const { textSize, tracking, space1, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: 2026, with all labels
    const time = still ? BACK_AT : idle % ROUND;
    const back = easeInOutCubic(clamp01((time - BACK_AT) / BACK));
    // 0: the bars of 2024. 1: the bars of 2026.
    const stretch = easeInOutCubic(clamp01((time - BEFORE) / STRETCH)) * (1 - back);
    const noted = still
      ? 1
      : clamp01((time - BEFORE - STRETCH) / NOTES) * (1 - clamp01(back * 3));
    const ghosted = clamp01(stretch * 5);
    // The period of the readout changes when the bars arrive.
    const period = time >= BEFORE + STRETCH ? 1 : 0;
    // Held: a soft light runs through the hatching.
    const held = !still && time > BEFORE + STRETCH ? time - BEFORE - STRETCH : -1;

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineWidth = 1;

    for (let row = 0; row < rows.length; row++) {
      const { barY, barHeight, zone, all, lines } = rows[row];
      const zoneWidth = lerp(zone[0], zone[1], stretch);
      const allWidth = lerp(all[0], all[1], stretch);
      const isCab = row === CAB;

      ctx.fillStyle = colors.dim;
      ctx.globalAlpha = shown;
      ctx.fillText(ROWS[row].name, 0, rows[row].nameY);

      // Rides in the zone: solid. Accent on the yellow cab row only.
      ctx.fillStyle = isCab ? colors.accent : colors.ink;
      ctx.globalAlpha = shown * ZONE_ALPHA[row];
      ctx.fillRect(0, barY, zoneWidth, barHeight);

      // Rides elsewhere: hatched, with a thin edge.
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = shown * EDGE_ALPHA[row];
      ctx.fillRect(zoneWidth, barY, allWidth - zoneWidth, 1);
      ctx.fillRect(zoneWidth, barY + barHeight - 1, allWidth - zoneWidth, 1);
      ctx.fillRect(allWidth - 1, barY, 1, barHeight);
      const lit = held < 0 ? -1 : ((held * 0.35) % 1.4) - 0.2; // place of the light, 0 to 1
      for (let i = 0; i < lines; i++) {
        const place = (i + 0.5) / lines;
        const glow = lit < -0.5 ? 0 : Math.max(1 - Math.abs(place - lit) * 8, 0);
        ctx.globalAlpha = shown * HATCH_ALPHA[row] * (1 + glow * 0.8);
        ctx.fillRect(Math.round(lerp(zoneWidth, allWidth, place)), barY + 1, 1, barHeight - 2);
      }

      // The bar of 2024 stays as a dashed outline, with a slit where it crosses the bar of 2026.
      if (ghosted) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = ghosted;
        ctx.fillRect(Math.round(zone[0]) - 2, barY, 4, barHeight);
        ctx.fillRect(Math.round(all[0]) - 2, barY, 4, barHeight);
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = colors.ink;
        ctx.globalAlpha = shown * ghosted * GHOST_ALPHA;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.rect(0.5, barY - ghost + 0.5, Math.round(all[0]) - 1, barHeight + ghost * 2 - 1);
        ctx.moveTo(Math.round(zone[0]) - 0.5, barY - ghost);
        ctx.lineTo(Math.round(zone[0]) - 0.5, barY + barHeight + ghost);
        ctx.stroke();
        ctx.setLineDash(solid);
      }

      if (!noted) continue;
      // Brackets over the parts, each with its change.
      const drawn = easeOutCubic(noted);
      const { bracketY, noteWidths } = rows[row];
      for (let i = 0; i < ROWS[row].notes.length; i++) {
        const { key, value, part } = ROWS[row].notes[i];
        const from = part === 0 ? 0 : zoneWidth;
        const to = part === 0 ? zoneWidth : allWidth;
        ctx.strokeStyle = colors.dim;
        ctx.globalAlpha = noted;
        ctx.beginPath();
        ctx.moveTo(from + 2.5, bracketY + space1);
        ctx.lineTo(from + 2.5, bracketY);
        ctx.lineTo(lerp(from + 2.5, to - 2.5, drawn), bracketY);
        if (drawn === 1) ctx.lineTo(to - 2.5, bracketY + space1);
        ctx.stroke();
        const [keyWidth, noteWidth] = noteWidths[i];
        const noteX = Math.min(Math.max((from + to - noteWidth) / 2, 0), width - noteWidth);
        ctx.globalAlpha = clamp01(noted * 2 - 1);
        ctx.fillStyle = colors.dim;
        ctx.fillText(key, noteX, rows[row].noteY);
        ctx.fillStyle = colors.ink;
        ctx.fillText(value, noteX + keyWidth + gap, rows[row].noteY);
      }
      // The share of the zone, at the line between the parts.
      const [keyWidth, shareWidth] = rows[row].shareWidths;
      const shareX = Math.min(Math.max(zoneWidth - shareWidth / 2, 0), width - shareWidth);
      ctx.fillStyle = colors.dim;
      ctx.globalAlpha = noted;
      ctx.fillRect(Math.round(zoneWidth) - 1, barY + barHeight + ghost + space1, 1, space2);
      ctx.globalAlpha = clamp01(noted * 2 - 1);
      ctx.fillText('SHARE', shareX, rows[row].shareY);
      ctx.fillStyle = colors.ink;
      ctx.fillText(ROWS[row].share, shareX + keyWidth + gap, rows[row].shareY);
    }

    // Footer: the two periods, the one of the bars bright, and the start of the toll between.
    const { footerY, tollX, lastPeriodX, periodWidths } = state;
    ctx.globalAlpha = shown;
    ctx.fillStyle = period === 0 ? colors.ink : colors.dim;
    ctx.fillText(PERIODS[0], 0, footerY);
    ctx.fillStyle = period === 1 ? colors.ink : colors.dim;
    ctx.fillText(PERIODS[1], lastPeriodX, footerY);
    ctx.fillStyle = colors.dim;
    ctx.fillText(TOLL_NOTE, tollX, footerY);
    const lineY = Math.round(footerY - cap / 2);
    ctx.fillRect(periodWidths[0] + space2, lineY, tollX - periodWidths[0] - space2 * 2, 1);
    const tollEnd = tollX + state.tollWidth;
    ctx.fillRect(tollEnd + space2, lineY, lastPeriodX - tollEnd - space2 * 2, 1);
    ctx.textAlign = 'right';
    ctx.fillText(SCALE_NOTE, width + tracking, state.scaleNoteY); // tracking follows the last letter
    ctx.textAlign = 'left';

    // Readout: dim key, bright value. The numbers run with the bars and stop on the real ones.
    const { before, after } = ROWS[CAB];
    const trips = Math.round(lerp(before.inZone, after.inZone, stretch));
    if (trips !== readout.trips) {
      readout.trips = trips;
      readout.tripsText = withCommas(trips);
    }
    const share = Math.round(lerp(before.share, after.share, stretch) * 100);
    if (share !== readout.share) {
      readout.share = share;
      readout.shareText = `${(share / 100).toFixed(2)}%`;
    }
    for (let line = 0; line < KEYS.length; line++) {
      const y = textSize + line * (textSize + space2);
      ctx.fillStyle = colors.dim;
      ctx.fillText(KEYS[line], 0, y);
      ctx.fillStyle = colors.ink;
      ctx.fillText(
        line === 0
          ? PERIODS[period]
          : line === 1
            ? readout.tripsText
            : line === 2
              ? readout.shareText
              : TOLL_ZONE,
        state.keyWidth,
        y,
      );
    }
  },
});
