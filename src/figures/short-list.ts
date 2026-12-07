// Shape fitted to verified anchors; TODO replace with real per-zone shares from BA-Portfolio
import { clamp01, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';

/*
 * Fig. 01 of Yellow Cap. Pickups fall into New York's 263 taxi zones, busiest zone on the left.
 * Yellow cabs pile up in a few zones; Uber and Lyft spread out. It never finishes: old pickups
 * fade at the bottom of each pile while new ones land on top, so the piles keep their shape.
 */

const ZONES = 263;

// Verified (BA-Portfolio Projects/nyc-taxi-trips, Oct 2025 – Sep 2026): [zones, share of pickups
// in that many of the busiest zones].
const YELLOW_ANCHORS = [[5, 0.1964], [17, 0.5], [36, 0.8], [ZONES, 1]] as const;
const APP_ANCHORS = [[5, 0.0717], [128, 0.8], [ZONES, 1]] as const;
const TAIL_LEVEL = 0.7; // level of the tail, as a share of its mean
const YELLOW_80 = 36;
const APP_80 = 128;

/** x between `low` and `high` where the rising function `f` crosses 0. */
function solve(f: (x: number) => number, low: number, high: number) {
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (f(middle) < 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** `first + first * ratio + ...`, `count` terms. */
function sum(first: number, ratio: number, count: number) {
  let total = 0;
  for (let i = 0; i < count; i++, first *= ratio) total += first;
  return total;
}

/**
 * Share of each zone, falling from zone to zone, that adds up to every anchor exactly. Each
 * stretch between two anchors falls at a constant rate; the first two stretches share one rate.
 * The last stretch falls toward a level instead of zero. That level is an assumption, not data:
 * the anchors only give the total of the tail, not how it is spread.
 */
function fitShares(anchors: readonly (readonly [number, number])[]) {
  const shares = new Float64Array(ZONES);
  const [[n1, s1], [end2, c2]] = anchors;
  const n2 = end2 - n1;
  const ratio = solve((q) => sum(q ** n1, q, n2) / sum(1, q, n1) - (c2 - s1) / s1, 0.5, 1);
  let share = s1 / sum(1, ratio, n1);
  for (let zone = 0; zone < end2; zone++, share *= ratio) shares[zone] = share;

  for (let i = 2; i < anchors.length; i++) {
    const start = anchors[i - 1][0];
    const count = anchors[i][0] - start;
    const target = anchors[i][1] - anchors[i - 1][1];
    const level = i === anchors.length - 1 ? (TAIL_LEVEL * target) / count : 0;
    const drop = shares[start - 1] - level;
    const q = solve((x) => count * level + sum(drop * x, x, count) - target, 0, 1);
    share = drop * q;
    for (let zone = start; zone < start + count; zone++, share *= q) shares[zone] = level + share;
  }
  return shares;
}

const ROWS = [
  { label: 'YELLOW CAB', shares: fitShares(YELLOW_ANCHORS), bracket: YELLOW_80, value: '036' },
  { label: 'UBER / LYFT', shares: fitShares(APP_ANCHORS), bracket: APP_80, value: '128' },
];

const LIFE = 32; // s, a pickup stays in its pile
const FADE = 2; // s, at the end of its life
const FALL = 2.4; // s, from the top of the yellow cab row to its baseline
const FADE_IN = 0.3; // s
const STREAK = 6; // px, length of a falling pickup
const FILL = 0.9; // the tallest yellow cab pile, as a share of its row height
const ROW_SPLIT = 0.6; // share of the height for the yellow cab row; the other row's piles are low
const MIN_TALLEST = 12; // pickups in the tallest pile
const MAX_TALLEST = 48; // above it the pickups get taller instead of more

function readTokens() {
  const root = getComputedStyle(document.documentElement);
  const token = (name: string) => root.getPropertyValue(name).trim();
  const px = (name: string) => parseFloat(token(name)) * parseFloat(root.fontSize); // rem tokens
  const textSize = px('--text-label');
  return {
    font: `${token('--weight-regular')} ${textSize}px ${token('--font-label')}`,
    tracking: `${parseFloat(token('--tracking-figure')) * textSize}px`,
    textSize,
    space1: px('--space-1'),
    space2: px('--space-2'),
    space4: px('--space-4'),
  };
}

export default defineFigure({
  ariaLabel:
    'Pickups fall into the 263 taxi zones of New York, busiest zone on the left, in two rows. Yellow cab pickups pile up in a few zones on the left: 36 zones cover 80% of them. Uber and Lyft pickups spread wide and low: 128 zones cover 80%.',
  // No phases: the figure fades in and then runs without an end.
  durations: { enter: 600, build: 0, event: 0, settle: 0 },

  setup({ width, height, random }) {
    const tokens = readTokens();
    const { textSize, space1, space2, space4 } = tokens;
    const pitch = width / ZONES;
    const gap = pitch >= 3 ? 1 : 0; // px, between columns and between pickups
    const top = textSize * 2 + space2 + space4; // below the readout
    const footer = space2 + textSize; // bracket and its number
    // Readout, two rows and their brackets fill the height.
    const bothRows = Math.max(height - top - space4 - footer * 2, 0);
    const rowHeights = [bothRows * ROW_SPLIT, bothRows * (1 - ROW_SPLIT)];
    // One scale for both rows: a pickup is the same share of its fleet's pickups in each, and the
    // busiest yellow cab zone sets the height. It stays below the row label.
    const pileHeight = Math.max(
      Math.min(rowHeights[0] * FILL, rowHeights[0] - textSize - space1),
      0,
    );
    // Pickups as high as they are wide while that fills the row; in a high row they get taller.
    const tallest = Math.min(
      Math.max(Math.round(pileHeight / (pitch + gap)), MIN_TALLEST),
      MAX_TALLEST,
    );
    const step = pileHeight / tallest;
    const dots = Math.round(tallest / ROWS[0].shares[0]); // per row

    const edges = Float32Array.from({ length: ZONES + 1 }, (_, zone) => Math.round(zone * pitch));
    return {
      ...tokens,
      step,
      dotHeight: Math.max(step - gap, 1),
      streakWidth: pitch >= 4 ? 2 : 1,
      dots,
      rate: dots / LIFE, // pickups per second, per row
      speed: rowHeights[0] / FALL, // px per second
      x: edges,
      columnWidth: Float32Array.from({ length: ZONES }, (_, zone) =>
        Math.max(edges[zone + 1] - edges[zone] - gap, 1),
      ),
      heights: new Float32Array(ZONES), // scratch for one frame
      readout: { count: -1, text: '' },
      field: { color: '', fills: [] as CanvasGradient[] },
      rows: ROWS.map(({ shares, bracket }, row) => {
        // Zone of every pickup: each zone gets its share of the pickups, then the order is mixed.
        // The piles hold exactly one round of it, so they keep their heights.
        const zones = new Uint16Array(dots);
        let zone = 0;
        let covered = shares[0];
        for (let i = 0; i < dots; i++) {
          const place = (i + random()) / dots;
          while (zone < ZONES - 1 && place > covered) covered += shares[++zone];
          zones[i] = zone;
        }
        for (let i = dots - 1; i > 0; i--) {
          const other = Math.floor(random() * (i + 1));
          const kept = zones[i];
          zones[i] = zones[other];
          zones[other] = kept;
        }
        const rowTop = top + row * (rowHeights[0] + footer + space4);
        return {
          zones,
          top: rowTop,
          base: Math.round(rowTop + rowHeights[row]),
          bracketEnd: edges[bracket],
        };
      }),
    };
  },

  draw(ctx, state, { progress, elapsed, idle, colors }) {
    const { rows, x, columnWidth, heights, step, dotHeight, streakWidth, speed } = state;
    const { dots, rate } = state;
    const { readout, field, textSize, space1, space2 } = state;
    const time = elapsed.enter / 1000 + idle; // s
    const shown = easeOutCubic(progress.enter);
    const still = progress.enter === 1 && idle === 0; // reduced motion: nothing in the air
    const capMiddle = textSize * 0.36; // from the baseline of the text to the middle of its capitals
    ctx.lineWidth = 1;
    ctx.font = state.font;
    ctx.letterSpacing = state.tracking;

    // One faint line per zone, fading out toward the top of its row. Made once per colour.
    if (field.color !== colors.grid) {
      field.color = colors.grid;
      field.fills = rows.map(({ top, base }) => {
        const fill = ctx.createLinearGradient(0, top, 0, base);
        fill.addColorStop(0, 'transparent');
        fill.addColorStop(0.5, colors.grid);
        return fill;
      });
    }

    let count = 0;
    for (let r = 0; r < rows.length; r++) {
      const { zones, top, base, bracketEnd } = rows[r];
      const offset = r / rows.length; // the rows do not drop in step
      const newest = Math.floor(time * rate + offset);
      count += dots + newest; // the piles are full from the start

      ctx.globalAlpha = shown;
      ctx.fillStyle = field.fills[r];
      for (let zone = 0; zone < ZONES; zone++) ctx.fillRect(x[zone], top, 1, base - top);
      ctx.fillStyle = colors.dim;
      ctx.fillRect(0, base, x[ZONES], 1);

      // Bracket under the zones that cover 80%.
      const bracketY = base + space2 + 0.5;
      ctx.strokeStyle = colors.dim;
      ctx.beginPath();
      ctx.moveTo(0.5, bracketY - space1);
      ctx.lineTo(0.5, bracketY);
      ctx.lineTo(bracketEnd - 0.5, bracketY);
      ctx.lineTo(bracketEnd - 0.5, bracketY - space1);
      ctx.stroke();
      ctx.fillStyle = colors.ink;
      ctx.fillText(ROWS[r].value, bracketEnd + space2, bracketY + capMiddle);
      ctx.fillStyle = colors.dim;
      ctx.fillText(ROWS[r].label, 0, top + textSize);

      // Pickups, oldest first, so that each one lands on those before it.
      heights.fill(0);
      const first = newest - dots + 1;
      let index = ((first % dots) + dots) % dots;
      let accent = false;
      ctx.fillStyle = colors.ink;
      for (let i = first; i <= newest; i++, index = index + 1 === dots ? 0 : index + 1) {
        const zone = zones[index];
        const age = time - (i - offset) / rate;
        const weight = clamp01((LIFE - age) / FADE); // a fading pickup lets its pile sink
        const below = heights[zone];
        heights[zone] = below + weight;
        const restY = base - (below + 1) * step;
        const fallY = top + age * speed;

        if (fallY < restY) {
          if (still) continue;
          if (accent) ctx.fillStyle = colors.ink;
          accent = false;
          ctx.globalAlpha = shown * 0.45 * clamp01(age / FADE_IN);
          ctx.fillRect(x[zone], fallY - STREAK, streakWidth, STREAK);
          continue;
        }
        // Accent: yellow cab pickups in the zones that cover 80%.
        const isAccent = r === 0 && zone < YELLOW_80;
        if (isAccent !== accent) ctx.fillStyle = isAccent ? colors.accent : colors.ink;
        accent = isAccent;
        ctx.globalAlpha = shown * weight * lerp(1, 0.35, age / LIFE);
        ctx.fillRect(x[zone], restY, columnWidth[zone], dotHeight);
      }
    }

    // Readout: dim key, bright value.
    if (count !== readout.count) {
      readout.count = count;
      readout.text = String(count).replace(/\B(?=(\d{3})+$)/g, ',');
    }
    const secondRow = textSize * 2 + space2;
    const valueX = textSize * 10.5;
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.dim;
    ctx.fillText('PICKUPS', 0, textSize);
    ctx.fillText('ZONES FOR 80%', 0, secondRow);
    ctx.fillStyle = colors.ink;
    ctx.fillText(readout.text, valueX, textSize);
    ctx.fillText('036 / 128', valueX, secondRow);
  },
});
