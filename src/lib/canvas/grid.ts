import { clamp01, easeInOutCubic } from './easing';

const FADE = 0.2; // share of the figure, on each side, over which the grid fades out

/** 0 on the edge of the figure, 1 away from it. */
const edgeFade = (position: number, size: number) =>
  easeInOutCubic(clamp01(Math.min(position, size - position) / (size * FADE)));

/**
 * Dashed vertical grid line that fades out toward the edges of the figure, so the figure has no
 * visible box. `x` is the left side of the 1px line. Uses the current fillStyle and globalAlpha.
 */
export function drawGridLine(
  ctx: CanvasRenderingContext2D,
  x: number,
  width: number,
  height: number,
  dash: number,
) {
  const alpha = ctx.globalAlpha;
  const lineAlpha = alpha * edgeFade(x, width);
  for (let y = 0; y < height; y += dash * 2) {
    ctx.globalAlpha = lineAlpha * edgeFade(y + dash / 2, height);
    ctx.fillRect(x, y, 1, dash);
  }
  ctx.globalAlpha = alpha;
}
