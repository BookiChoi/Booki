/** Answers "is this point within `reach` px of the element's ink?" Coordinates are relative to its box. */
export type InkMask = (x: number, y: number) => boolean;

/**
 * Draws the element's letters and SVG paths on an offscreen canvas, each outlined by `reach`.
 * A circle of radius `reach` overlaps the ink exactly when its centre is inside that shape,
 * so a hit test is one pixel lookup. Build it after the fonts have loaded.
 */
export function createInkMask(element: Element, reach: number): InkMask {
  const box = element.getBoundingClientRect();
  const { fontSize } = getComputedStyle(element);
  // Room for the outline, and for ink outside the box (descenders, parentheses).
  const pad = Math.ceil(reach + parseFloat(fontSize) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(box.width) + pad * 2;
  canvas.height = Math.ceil(box.height) + pad * 2;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.lineJoin = 'round';

  const originX = pad - box.left;
  const originY = pad - box.top;

  // Letters one by one, at the positions the browser laid them out (kerning and tracking included).
  const range = document.createRange();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const style = getComputedStyle(node.parentElement!);
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.lineWidth = reach * 2;

    for (let i = 0; i < node.data.length; i++) {
      if (!node.data[i].trim()) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getBoundingClientRect();
      const letter = style.textTransform === 'uppercase' ? node.data[i].toUpperCase() : node.data[i];
      const x = rect.left + originX;
      const y = rect.top + originY + ctx.measureText(letter).fontBoundingBoxAscent;
      ctx.fillText(letter, x, y);
      ctx.strokeText(letter, x, y);
    }
  }

  for (const path of element.querySelectorAll('path')) {
    const matrix = path.getScreenCTM();
    if (!matrix) continue;
    const { a, b, c, d, e, f } = matrix;
    const shape = new Path2D(path.getAttribute('d') ?? '');
    ctx.setTransform(a, b, c, d, e + originX, f + originY);
    ctx.lineWidth = (reach * 2) / Math.hypot(a, b);
    ctx.fill(shape);
    ctx.stroke(shape);
  }

  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);

  return (x, y) => {
    const column = Math.floor(x + pad);
    const row = Math.floor(y + pad);
    if (column < 0 || row < 0 || column >= width || row >= height) return false;
    return data[(row * width + column) * 4 + 3] > 127;
  };
}
