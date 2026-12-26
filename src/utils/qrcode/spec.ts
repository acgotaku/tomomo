// The layout of QR codes (model 2), shared by the encoder and the decoder

export type Level = 'L' | 'M' | 'Q' | 'H';

/** A square of modules, row by row. Dark modules are 1. */
export interface Matrix {
  size: number;
  modules: Uint8Array;
}

export const MAX_VERSION = 40;

/** Mode indicators, with the length of the character count per version group */
export const MODES = {
  numeric: { indicator: 1, countBits: [10, 12, 14] },
  alphanumeric: { indicator: 2, countBits: [9, 11, 13] },
  byte: { indicator: 4, countBits: [8, 16, 16] },
  kanji: { indicator: 8, countBits: [8, 10, 12] },
  /** an extension of the Chinese standard GB/T 18284 */
  hanzi: { indicator: 13, countBits: [8, 10, 12] }
};
export type Mode = keyof typeof MODES;

export const ALPHANUMERIC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

export const getCountBits = (mode: Mode, version: number) => MODES[mode].countBits[version < 10 ? 0 : version < 27 ? 1 : 2];

export const getSize = (version: number) => version * 4 + 17;

// prettier-ignore
const ECC_LENGTH: Record<Level, Array<number>> = {
  L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  Q: [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  H: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
};

// prettier-ignore
const BLOCK_COUNT: Record<Level, Array<number>> = {
  L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  Q: [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  H: [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
};

/** The centers of the alignment patterns on both axes. */
export function getAlignmentPositions(version: number): Array<number> {
  if (version === 1) {
    return [];
  }
  const count = Math.floor(version / 7) + 2;
  const last = getSize(version) - 7;
  const step = version === 32 ? 26 : Math.ceil((last - 6) / (count - 1) / 2) * 2;
  return [6, ...Array.from({ length: count - 1 }, (_, i) => last - (count - 2 - i) * step)];
}

/** The number of codewords that fit into the modules without a function. */
function getCodewordCount(version: number): number {
  let modules = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const count = Math.floor(version / 7) + 2;
    modules -= (25 * count - 10) * count - 55;
  }
  if (version >= 7) {
    modules -= 36;
  }
  return modules >> 3;
}

export interface Blocks {
  eccLength: number;
  /** the number of data codewords of each block */
  dataLengths: Array<number>;
}

export function getBlocks(version: number, level: Level): Blocks {
  const eccLength = ECC_LENGTH[level][version - 1];
  const count = BLOCK_COUNT[level][version - 1];
  const total = getCodewordCount(version);
  const dataLength = Math.floor(total / count) - eccLength;
  return {
    eccLength,
    dataLengths: Array.from({ length: count }, (_, i) => (i < count - (total % count) ? dataLength : dataLength + 1))
  };
}

/** The block and the index in it for each codeword, in the order they are drawn. */
export function* getCodewordOrder({ eccLength, dataLengths }: Blocks): Generator<[block: number, index: number]> {
  for (let i = 0; i < Math.max(...dataLengths); i++) {
    for (let block = 0; block < dataLengths.length; block++) {
      if (i < dataLengths[block]) {
        yield [block, i];
      }
    }
  }
  for (let i = 0; i < eccLength; i++) {
    for (let block = 0; block < dataLengths.length; block++) {
      yield [block, dataLengths[block] + i];
    }
  }
}

export const MASKS: Array<(x: number, y: number) => boolean> = [(x, y) => (x + y) % 2 === 0, (_, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0, (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];

/** Appends the remainder of a BCH code. */
function appendBch(data: number, length: number, polynomial: number): number {
  let remainder = data;
  for (let i = 0; i < length; i++) {
    remainder = (remainder << 1) ^ ((remainder >>> (length - 1)) * polynomial);
  }
  return (data << length) | remainder;
}

/** All combinations of level and mask, with the bits that stand for them */
export const FORMATS = (['M', 'L', 'H', 'Q'] as const).flatMap((level, levelBits) =>
  MASKS.map((_, mask) => ({
    level: level as Level,
    mask,
    bits: appendBch((levelBits << 3) | mask, 10, 0x537) ^ 0x5412
  }))
);

type Position = [x: number, y: number];

/** The modules of the two copies of the format, lowest bit first. */
export function getFormatPositions(size: number): Array<Array<Position>> {
  const bits = Array.from({ length: 15 }, (_, i) => i);
  return [
    bits.map(i => {
      if (i < 8) {
        return [8, i < 6 ? i : i + 1];
      }
      return [i === 8 ? 7 : 14 - i, 8];
    }),
    bits.map(i => (i < 8 ? [size - 1 - i, 8] : [8, size - 15 + i]))
  ];
}

export interface Layout extends Matrix {
  /** 1 for the modules that do not hold data */
  reserved: Uint8Array;
}

/** The patterns that are the same in all codes of a version. */
export function createLayout(version: number): Layout {
  const size = getSize(version);
  const modules = new Uint8Array(size * size);
  const reserved = new Uint8Array(size * size);
  const set = (x: number, y: number, dark: boolean) => {
    if (x >= 0 && y >= 0 && x < size && y < size) {
      modules[y * size + x] = dark ? 1 : 0;
      reserved[y * size + x] = 1;
    }
  };
  // squares around a center, whose rings are dark except the given ones
  const drawSquares = (centerX: number, centerY: number, radius: number, lightRings: Array<number>) => {
    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        const ring = Math.max(Math.abs(x), Math.abs(y));
        set(centerX + x, centerY + y, !lightRings.includes(ring));
      }
    }
  };

  for (let i = 0; i < size; i++) {
    set(i, 6, i % 2 === 0);
    set(6, i, i % 2 === 0);
  }

  drawSquares(3, 3, 4, [2, 4]);
  drawSquares(size - 4, 3, 4, [2, 4]);
  drawSquares(3, size - 4, 4, [2, 4]);

  const positions = getAlignmentPositions(version);
  const last = size - 7;
  for (const y of positions) {
    for (const x of positions) {
      const overlapsFinder = (x === 6 && (y === 6 || y === last)) || (x === last && y === 6);
      if (!overlapsFinder) {
        drawSquares(x, y, 2, [1]);
      }
    }
  }

  getFormatPositions(size)
    .flat()
    .forEach(([x, y]) => set(x, y, false));
  set(8, size - 8, true);

  if (version >= 7) {
    const bits = appendBch(version, 12, 0x1f25);
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      const dark = ((bits >>> i) & 1) === 1;
      set(a, b, dark);
      set(b, a, dark);
    }
  }

  return { size, modules, reserved };
}

/** The data modules, in the zigzag order in which they hold the codewords. */
export function* getDataPositions({ size, reserved }: Layout): Generator<Position> {
  let upward = true;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) {
      right--; // the vertical timing pattern
    }
    for (let i = 0; i < size; i++) {
      const y = upward ? size - 1 - i : i;
      for (const x of [right, right - 1]) {
        if (!reserved[y * size + x]) {
          yield [x, y];
        }
      }
    }
    upward = !upward;
  }
}
