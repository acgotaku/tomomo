import { decodeMatrix, type QRCodeContent } from './decode';
import { getAlignmentPositions, getSize, MAX_VERSION, type Matrix } from './spec';

interface Point {
  x: number;
  y: number;
}

/** An image with one byte per pixel: a brightness, or 1 for dark pixels */
interface Bitmap {
  width: number;
  height: number;
  data: Uint8Array;
}

interface Finder extends Point {
  /** the size of a module */
  module: number;
  /** the number of rows it was found in */
  count: number;
}

/** From the position in the matrix to the position in the image */
type Transform = (x: number, y: number) => Point;

/** Where the color of a module is read, relative to its center */
const SAMPLES = [
  [0, 0, 3],
  [-0.25, -0.25, 1],
  [0.25, -0.25, 1],
  [-0.25, 0.25, 1],
  [0.25, 0.25, 1]
];

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

const isDark = ({ width, height, data }: Bitmap, x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && data[Math.floor(y) * width + Math.floor(x)] === 1;

/** Converts to brightness, and shrinks by averaging `factor` pixels. */
function createGray({ width, height, data }: Pick<ImageData, 'width' | 'height' | 'data'>, factor: number): Bitmap {
  const gray = {
    width: Math.floor(width / factor),
    height: Math.floor(height / factor),
    data: new Uint8Array(Math.floor(width / factor) * Math.floor(height / factor))
  };
  for (let y = 0; y < gray.height; y++) {
    for (let x = 0; x < gray.width; x++) {
      let sum = 0;
      for (let dy = 0; dy < factor; dy++) {
        for (let dx = 0; dx < factor; dx++) {
          const i = ((y * factor + dy) * width + x * factor + dx) * 4;
          sum += data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
        }
      }
      gray.data[y * gray.width + x] = sum / (factor * factor);
    }
  }
  return gray;
}

/** Compares each pixel with the average around it, for uneven light. */
function binarizeLocally(gray: Bitmap, windowSize: number): Bitmap {
  const { width, height, data } = gray;
  const radius = Math.max(2, windowSize >> 1);
  const sums = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += data[y * width + x];
      sums[(y + 1) * (width + 1) + x + 1] = sums[y * (width + 1) + x + 1] + row;
    }
  }

  const result = new Uint8Array(data.length);
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, y - radius);
    const bottom = Math.min(height, y + radius + 1);
    for (let x = 0; x < width; x++) {
      const left = Math.max(0, x - radius);
      const right = Math.min(width, x + radius + 1);
      const sum = sums[bottom * (width + 1) + right] - sums[top * (width + 1) + right] - sums[bottom * (width + 1) + left] + sums[top * (width + 1) + left];
      const mean = sum / ((bottom - top) * (right - left));
      result[y * width + x] = data[y * width + x] < mean * 0.97 ? 1 : 0;
    }
  }
  return { width, height, data: result };
}

/** Splits all pixels at the brightness that separates them best (Otsu). */
function binarizeGlobally(gray: Bitmap): Bitmap {
  const histogram = new Array<number>(256).fill(0);
  gray.data.forEach(value => histogram[value]++);
  const total = histogram.reduce((sum, count, value) => sum + count * value, 0);

  let threshold = 0;
  let best = -1;
  let count = 0;
  let sum = 0;
  histogram.forEach((amount, value) => {
    count += amount;
    sum += amount * value;
    const rest = gray.data.length - count;
    if (count && rest) {
      const variance = count * rest * (sum / count - (total - sum) / rest) ** 2;
      if (variance > best) {
        best = variance;
        threshold = value;
      }
    }
  });
  return { ...gray, data: gray.data.map(value => (value <= threshold ? 1 : 0)) };
}

/** Whether five runs have the proportions of a finder pattern, 1:1:3:1:1. */
function isFinder(runs: ArrayLike<number>): boolean {
  const module = (runs[0] + runs[1] + runs[2] + runs[3] + runs[4]) / 7;
  // short runs can be off by a pixel
  const tolerance = Math.max(module * 0.5, 0.75);
  return module >= 1 && Math.abs(runs[0] - module) <= tolerance && Math.abs(runs[1] - module) <= tolerance && Math.abs(runs[2] - module * 3) <= tolerance * 2 && Math.abs(runs[3] - module) <= tolerance && Math.abs(runs[4] - module) <= tolerance;
}

/** Checks a finder pattern along a line, and moves the point to its center. */
function centerFinder(bitmap: Bitmap, { x, y }: Point, dx: number, dy: number, limit: number): (Point & { module: number }) | undefined {
  if (!isDark(bitmap, x, y)) {
    return undefined;
  }
  const walk = (sign: number) => {
    const runs = [0, 0, 0];
    let step = 1;
    for (let run = 0; run < 3; run++) {
      while (step <= limit && isDark(bitmap, x + dx * step * sign, y + dy * step * sign) === (run !== 1)) {
        runs[run]++;
        step++;
      }
    }
    return runs;
  };
  const before = walk(-1);
  const after = walk(1);
  const runs = [before[2], before[1], before[0] + 1 + after[0], after[1], after[2]];
  if (!isFinder(runs)) {
    return undefined;
  }
  const offset = (after[0] - before[0]) / 2;
  return {
    x: Math.floor(x) + 0.5 + dx * offset,
    y: Math.floor(y) + 0.5 + dy * offset,
    module: runs.reduce((sum, run) => sum + run) / 7
  };
}

function findFinders(bitmap: Bitmap): Array<Finder> {
  const { width, height, data } = bitmap;
  const finders: Array<Finder> = [];

  const check = (end: number, y: number, runs: Array<number>) => {
    const size = runs.reduce((sum, run) => sum + run);
    const x = end - runs[4] - runs[3] - runs[2] / 2;
    const vertical = centerFinder(bitmap, { x, y }, 0, 1, size * 2);
    const center = vertical && centerFinder(bitmap, vertical, 1, 0, size * 2);
    if (!center) {
      return;
    }
    const module = (vertical.module + center.module) / 2;
    const known = finders.find(finder => distance(finder, center) < finder.module * 2 && Math.abs(finder.module - module) < finder.module * 0.5);
    if (known) {
      const { count } = known;
      known.x = (known.x * count + center.x) / (count + 1);
      known.y = (known.y * count + center.y) / (count + 1);
      known.module = (known.module * count + module) / (count + 1);
      known.count++;
    } else {
      finders.push({ x: center.x, y: center.y, module, count: 1 });
    }
  };

  for (let y = 0; y < height; y++) {
    // the last five runs, the newest one is still growing
    let runs = [0, 0, 0, 0, 0];
    let color = 0;
    for (let x = 0; x <= width; x++) {
      const next = x < width ? data[y * width + x] : 0;
      if (next === color) {
        runs[4]++;
        continue;
      }
      if (color === 1 && isFinder(runs)) {
        check(x, y, runs);
      }
      runs = [runs[1], runs[2], runs[3], runs[4], 1];
      color = next;
    }
  }
  return finders;
}

type Corners = [topLeft: Finder, topRight: Finder, bottomLeft: Finder];

/** The groups of finders that can belong to one code, best first. */
function findCorners(finders: Array<Finder>): Array<Corners> {
  const candidates = finders
    // the center is three modules high, so it has to be found in more than one row
    .filter(({ count, module }) => count * 2 >= module)
    .sort((a, b) => b.count / b.module - a.count / a.module)
    .slice(0, 16);
  const groups: Array<{ corners: Corners; score: number }> = [];

  candidates.forEach((a, i) => {
    candidates.slice(i + 1).forEach((b, j) => {
      candidates.slice(i + j + 2).forEach(c => {
        // the longest side is opposite to the top left corner
        const [[, topLeft, first, second]] = (
          [
            [distance(b, c), a, b, c],
            [distance(a, c), b, a, c],
            [distance(a, b), c, a, b]
          ] as Array<[number, Finder, Finder, Finder]>
        ).sort((left, right) => right[0] - left[0]);
        const sides = [distance(topLeft, first), distance(topLeft, second)];
        const modules = [a.module, b.module, c.module];
        const module = (a.module + b.module + c.module) / 3;
        const spread = Math.max(...modules) / Math.min(...modules) - 1;
        const skew = Math.abs(Math.log(sides[0] / sides[1]));
        const cosine = ((first.x - topLeft.x) * (second.x - topLeft.x) + (first.y - topLeft.y) * (second.y - topLeft.y)) / (sides[0] * sides[1]);
        const score = spread + skew + Math.abs(cosine);
        if (Math.min(...sides) < module * 9 || score > 1.8) {
          return;
        }
        const clockwise = (first.x - topLeft.x) * (second.y - topLeft.y) - (first.y - topLeft.y) * (second.x - topLeft.x) > 0;
        groups.push({
          corners: clockwise ? [topLeft, first, second] : [topLeft, second, first],
          score
        });
      });
    });
  });
  return groups
    .sort((a, b) => a.score - b.score)
    .slice(0, 12)
    .map(({ corners }) => corners);
}

/** The size of a module in the direction of another finder. */
function measureModule(bitmap: Bitmap, from: Point, to: Point): number {
  const length = distance(from, to);
  const dx = (to.x - from.x) / length;
  const dy = (to.y - from.y) / length;
  const walk = (sign: number) => {
    let step = 0;
    for (const dark of [true, false, true]) {
      while (step < length && isDark(bitmap, from.x + dx * step * sign, from.y + dy * step * sign) === dark) {
        step += 0.25;
      }
    }
    return step;
  };
  return (walk(1) + walk(-1)) / 7;
}

/** Solves linear equations, given as rows that end with the constant. */
function solve(rows: Array<Array<number>>): Array<number> {
  const count = rows.length;
  for (let column = 0; column < count; column++) {
    let pivot = column;
    for (let row = column + 1; row < count; row++) {
      if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) {
        pivot = row;
      }
    }
    [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
    for (let row = 0; row < count; row++) {
      if (row !== column) {
        const factor = rows[row][column] / rows[column][column];
        for (let i = column; i <= count; i++) {
          rows[row][i] -= factor * rows[column][i];
        }
      }
    }
  }
  return rows.map((row, i) => row[count] / row[i]);
}

/** The perspective that fits pairs of matrix and image positions best. */
function createTransform(pairs: Array<[from: Point, to: Point]>): Transform {
  const origin = pairs[0][1];
  const scale = distance(origin, pairs[1][1]);
  const matrixScale = distance(pairs[0][0], pairs[1][0]);
  const equations = pairs.flatMap(([from, to]) => {
    const x = from.x / matrixScale;
    const y = from.y / matrixScale;
    const u = (to.x - origin.x) / scale;
    const v = (to.y - origin.y) / scale;
    return [
      [x, y, 1, 0, 0, 0, -u * x, -u * y, u],
      [0, 0, 0, x, y, 1, -v * x, -v * y, v]
    ];
  });
  // least squares, which is exact for four pairs
  const [a, b, c, d, e, f, g, h] = solve(Array.from({ length: 8 }, (_, row) => Array.from({ length: 9 }, (_, column) => equations.reduce((sum, equation) => sum + equation[row] * equation[column], 0))));
  return (matrixX, matrixY) => {
    const x = matrixX / matrixScale;
    const y = matrixY / matrixScale;
    const divisor = g * x + h * y + 1;
    return {
      x: origin.x + ((a * x + b * y + c) / divisor) * scale,
      y: origin.y + ((d * x + e * y + f) / divisor) * scale
    };
  };
}

/** Finds the alignment patterns around a position, best first. */
function findAlignments(bitmap: Bitmap, center: Point, right: Point, down: Point, radius: number): Array<Point> {
  const step = Math.max(0.5, Math.hypot(right.x, right.y) / 4);
  const length = Math.hypot(right.x, right.y) * radius;
  const count = Math.ceil(length / step);
  const matches: Array<Point & { score: number }> = [];
  for (let i = -count; i <= count; i++) {
    for (let j = -count; j <= count; j++) {
      const x = center.x + j * step;
      const y = center.y + i * step;
      if (!isDark(bitmap, x, y)) {
        continue;
      }
      let errors = 0;
      for (let row = -2; row <= 2 && errors <= 4; row++) {
        for (let column = -2; column <= 2; column++) {
          const ring = Math.max(Math.abs(row), Math.abs(column));
          const dark = isDark(bitmap, x + right.x * column + down.x * row, y + right.y * column + down.y * row);
          errors += dark === (ring !== 1) ? 0 : 1;
        }
      }
      if (errors <= 4) {
        matches.push({ x, y, score: 25 - errors });
      }
    }
  }

  // neighboring matches belong to the same pattern
  const module = Math.hypot(right.x, right.y);
  const groups: Array<Array<Point & { score: number }>> = [];
  for (const match of matches.sort((a, b) => b.score - a.score)) {
    const group = groups.find(([best]) => distance(best, match) < module * 1.2);
    if (!group) {
      groups.push([match]);
    } else if (match.score === group[0].score) {
      group.push(match);
    }
  }
  return groups
    .map(group => ({
      x: group.reduce((sum, { x }) => sum + x, 0) / group.length,
      y: group.reduce((sum, { y }) => sum + y, 0) / group.length,
      score: group[0].score
    }))
    .sort((a, b) => b.score - a.score || distance(a, center) - distance(b, center));
}

function sample(bitmap: Bitmap, size: number, transform: Transform): Matrix {
  const modules = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // the center decides, unless all other points disagree
      let dark = 0;
      for (const [dx, dy, weight] of SAMPLES) {
        const point = transform(x + 0.5 + dx, y + 0.5 + dy);
        dark += isDark(bitmap, point.x, point.y) ? weight : -weight;
      }
      modules[y * size + x] = dark > 0 ? 1 : 0;
    }
  }
  return { size, modules };
}

/** Whether the dots between the finders are where they should be. */
function hasTiming(bitmap: Bitmap, size: number, transform: Transform): boolean {
  let errors = 0;
  for (let i = 8; i < size - 8; i++) {
    for (const point of [transform(i + 0.5, 6.5), transform(6.5, i + 0.5)]) {
      errors += isDark(bitmap, point.x, point.y) === (i % 2 === 0) ? 0 : 1;
    }
  }
  return errors <= (size - 16) * 2 * 0.25;
}

const transpose = ({ size, modules }: Matrix): Matrix => ({
  size,
  modules: modules.map((_, i) => modules[(i % size) * size + Math.floor(i / size)])
});

function decodeSample(bitmap: Bitmap, size: number, transform: Transform): QRCodeContent | undefined {
  if (!hasTiming(bitmap, size, transform)) {
    return undefined;
  }
  const matrix = sample(bitmap, size, transform);
  // the image can be mirrored
  return decodeMatrix(matrix) ?? decodeMatrix(transpose(matrix));
}

/** Reads the code between three finders, assuming a version. */
function decodeVersion(bitmap: Bitmap, [topLeft, topRight, bottomLeft]: Corners, version: number): QRCodeContent | undefined {
  const size = getSize(version);
  const span = size - 7;
  const right = {
    x: (topRight.x - topLeft.x) / span,
    y: (topRight.y - topLeft.y) / span
  };
  const down = {
    x: (bottomLeft.x - topLeft.x) / span,
    y: (bottomLeft.y - topLeft.y) / span
  };
  const corners: Array<[Point, Point]> = [
    [{ x: 3.5, y: 3.5 }, topLeft],
    [{ x: size - 3.5, y: 3.5 }, topRight],
    [{ x: 3.5, y: size - 3.5 }, bottomLeft]
  ];
  // without perspective, the finders are the corners of a parallelogram
  const guess = (x: number, y: number) => ({
    x: topLeft.x + right.x * (x - 3.5) + down.x * (y - 3.5),
    y: topLeft.y + right.y * (x - 3.5) + down.y * (y - 3.5)
  });

  const positions = getAlignmentPositions(version);
  if (positions.length) {
    const last = size - 6.5;
    const radius = Math.max(4, size * 0.2);
    const alignments = findAlignments(bitmap, guess(last, last), right, down, radius);
    for (const alignment of alignments.slice(0, 6)) {
      const pairs: typeof corners = [...corners, [{ x: last, y: last }, alignment]];
      const transform = createTransform(pairs);
      const content = decodeSample(bitmap, size, transform);
      if (content) {
        return content;
      }

      // large codes have more patterns, which even out a curved surface
      if (positions.length > 2) {
        for (const y of positions) {
          for (const x of positions) {
            const center = transform(x + 0.5, y + 0.5);
            const [found] = findAlignments(bitmap, center, right, down, 1.5);
            if (found && (x > 6 || y > 6)) {
              pairs.push([{ x: x + 0.5, y: y + 0.5 }, found]);
            }
          }
        }
        const refined = decodeSample(bitmap, size, createTransform(pairs));
        if (refined) {
          return refined;
        }
      }
    }
  }

  return decodeSample(bitmap, size, createTransform([...corners, [{ x: size - 3.5, y: size - 3.5 }, guess(size - 3.5, size - 3.5)]]));
}

function decodeBitmap(bitmap: Bitmap): QRCodeContent | undefined {
  for (const corners of findCorners(findFinders(bitmap))) {
    const [topLeft, topRight, bottomLeft] = corners;
    const measure = (from: Finder, to: Finder) => distance(from, to) / ((measureModule(bitmap, from, to) + measureModule(bitmap, to, from)) / 2);
    const span = (measure(topLeft, topRight) + measure(topLeft, bottomLeft)) / 2;
    const estimate = Math.round((span + 7 - 17) / 4);
    for (const offset of [0, 1, -1, 2, -2]) {
      const version = estimate + offset;
      if (version >= 1 && version <= MAX_VERSION) {
        const content = decodeVersion(bitmap, corners, version);
        if (content) {
          return content;
        }
      }
    }
  }
  return undefined;
}

/**
 * Finds a QR code in an image and reads it.
 * @returns undefined when no code can be read
 */
export function decodeQRCode(image: Pick<ImageData, 'width' | 'height' | 'data'>): QRCodeContent | undefined {
  const longest = Math.max(image.width, image.height);
  // small images are fast and have less noise, large ones have more details
  const factors = new Set([800, 1600, 3200].map(target => Math.ceil(longest / target)));
  for (const factor of factors) {
    const gray = createGray(image, factor);
    const inverted = { ...gray, data: gray.data.map(value => 255 - value) };
    const length = Math.min(gray.width, gray.height);
    for (const source of [gray, inverted]) {
      const content = decodeBitmap(binarizeLocally(source, length / 6)) ?? decodeBitmap(binarizeGlobally(source)) ?? decodeBitmap(binarizeLocally(source, length / 20));
      if (content) {
        return content;
      }
    }
  }
  return undefined;
}
