import type { FigureColors } from './figure';

/**
 * Text and spacing of a figure, from the CSS tokens. Call it in `setup`: it reads the document.
 * `widthOf` measures a label without the tracking after its last letter.
 */
export function readLabelTokens() {
  const root = getComputedStyle(document.documentElement);
  const token = (name: string) => root.getPropertyValue(name).trim();
  const px = (name: string) => parseFloat(token(name)) * parseFloat(root.fontSize); // rem tokens
  const textSize = px('--text-label');
  const tracking = parseFloat(token('--tracking-figure')) * textSize;
  const font = `${token('--weight-regular')} ${textSize}px ${token('--font-label')}`;
  const measure = document.createElement('canvas').getContext('2d')!;
  measure.font = font;
  measure.letterSpacing = `${tracking}px`;
  return {
    token,
    px,
    font,
    tracking,
    textSize,
    cap: textSize * 0.72, // height of the capitals
    space1: px('--space-1'),
    space2: px('--space-2'),
    space3: px('--space-3'),
    space4: px('--space-4'),
    space5: px('--space-5'),
    widthOf: (text: string) => measure.measureText(text).width - tracking,
  };
}

export type LabelTokens = ReturnType<typeof readLabelTokens>;

/** Height of a readout of `lines` lines, from the top of the figure. */
export const readoutHeight = (tokens: LabelTokens, lines: number) =>
  tokens.textSize * lines + tokens.space2 * (lines - 1);

/** Width of the key column of a readout. */
export const readoutKeyWidth = (tokens: LabelTokens, keys: readonly string[]) =>
  Math.max(...keys.map(tokens.widthOf)) + tokens.space5;

/** Readout in the top left corner: dim key, bright value. Sets font, alignment and alpha. */
export function drawReadout(
  ctx: CanvasRenderingContext2D,
  tokens: LabelTokens,
  colors: FigureColors,
  alpha: number,
  keys: readonly string[],
  values: readonly string[],
  keyWidth: number,
) {
  ctx.font = tokens.font;
  ctx.letterSpacing = `${tokens.tracking}px`;
  ctx.textAlign = 'left';
  ctx.globalAlpha = alpha;
  for (let line = 0; line < keys.length; line++) {
    const y = tokens.textSize + line * (tokens.textSize + tokens.space2);
    ctx.fillStyle = colors.dim;
    ctx.fillText(keys[line], 0, y);
    ctx.fillStyle = colors.ink;
    ctx.fillText(values[line], keyWidth, y);
  }
}
