import type { Matrix } from './spec';

/** The light border in modules, as the standard requires */
const BORDER = 4;
/** The width and height of the images are close to this */
const IMAGE_SIZE = 1024;

/** The dark modules as an SVG path where a module is 1 × 1, a run of modules in a row is one rectangle */
function createPath({ size, modules }: Matrix): string {
  let path = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const start = x;
      while (x < size && modules[y * size + x]) {
        x++;
      }
      if (x > start) {
        path += `M${start + BORDER} ${y + BORDER}h${x - start}v1h${start - x}z`;
      }
    }
  }
  return path;
}

function getDimensions({ size }: Matrix) {
  const count = size + BORDER * 2;
  // whole pixels per module keep the edges sharp
  const scale = Math.floor(IMAGE_SIZE / count);
  return { count, scale, width: count * scale };
}

export function createSVG(matrix: Matrix): string {
  const { count, width } = getDimensions(matrix);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${width}" viewBox="0 0 ${count} ${count}" shape-rendering="crispEdges">` + `<path fill="#fff" d="M0 0h${count}v${count}H0z"/><path d="${createPath(matrix)}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function createPNG(matrix: Matrix): string {
  const { scale, width } = getDimensions(matrix);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = width;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, width);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#000';
  ctx.fill(new Path2D(createPath(matrix)));
  return canvas.toDataURL();
}
