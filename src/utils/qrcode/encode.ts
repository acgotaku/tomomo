import { createEcc } from './galois';
import { ALPHANUMERIC, createLayout, FORMATS, getBlocks, getCodewordOrder, getCountBits, getDataPositions, getFormatPositions, MASKS, MAX_VERSION, MODES, type Level, type Matrix, type Mode } from './spec';

const LEVEL: Level = 'M';

class BitWriter {
  readonly bits: Array<number> = [];

  write(value: number, length: number): void {
    for (let i = length - 1; i >= 0; i--) {
      this.bits.push((value >>> i) & 1);
    }
  }
}

interface Segment {
  mode: Mode;
  bytes: Uint8Array;
}

/** The modes for a text, with the bits per character in sixths of a bit to avoid fractions */
const TEXT_MODES = [
  { mode: 'byte', cost: 48, pattern: /[^]/ },
  { mode: 'alphanumeric', cost: 33, pattern: /[0-9A-Z $%*+\-./:]/ },
  { mode: 'numeric', cost: 20, pattern: /\d/ }
] as const;

/** Splits a text into segments, so that it takes the fewest bits in the version. */
function createSegments(bytes: Uint8Array, version: number): Array<Segment> {
  const headers = TEXT_MODES.map(({ mode }) => (4 + getCountBits(mode, version)) * 6);
  // the lowest cost of the text so far, when it goes on in each of the modes
  let costs = headers;
  // the mode of each byte, which depends on the mode after it
  const choices: Array<Array<number>> = [];
  for (const byte of bytes) {
    const char = String.fromCharCode(byte);
    const ends = TEXT_MODES.map(({ cost, pattern }, mode) => (pattern.test(char) ? costs[mode] + cost : Infinity));
    const choice = headers.map((_, mode) => mode);
    costs = headers.map((header, next) => {
      let lowest = ends[next];
      ends.forEach((end, mode) => {
        // a segment takes whole bits
        const cost = Math.ceil(end / 6) * 6 + header;
        if (cost < lowest) {
          lowest = cost;
          choice[next] = mode;
        }
      });
      return lowest;
    });
    choices.push(choice);
  }

  const segments: Array<Segment> = [];
  let current = costs.indexOf(Math.min(...costs));
  let end = bytes.length;
  for (let i = bytes.length - 1; i >= 0; i--) {
    const mode = choices[i][current];
    if (mode !== current) {
      segments.unshift({ mode: TEXT_MODES[current].mode, bytes: bytes.subarray(i + 1, end) });
      end = i + 1;
      current = mode;
    }
  }
  segments.unshift({ mode: TEXT_MODES[current].mode, bytes: bytes.subarray(0, end) });
  return segments;
}

function writeSegment(writer: BitWriter, { mode, bytes }: Segment, version: number): void {
  writer.write(MODES[mode].indicator, 4);
  writer.write(bytes.length, getCountBits(mode, version));
  if (mode === 'byte') {
    bytes.forEach(byte => writer.write(byte, 8));
    return;
  }

  const text = String.fromCharCode(...bytes);
  if (mode === 'numeric') {
    for (const digits of text.match(/\d{1,3}/g) ?? []) {
      writer.write(Number(digits), digits.length * 3 + 1);
    }
    return;
  }
  for (const [first, second] of text.match(/..?/g) ?? []) {
    const value = ALPHANUMERIC.indexOf(first);
    if (second) {
      writer.write(value * 45 + ALPHANUMERIC.indexOf(second), 11);
    } else {
      writer.write(value, 6);
    }
  }
}

/** Writes the data in the smallest version that holds it. */
function writeData(data: string | Uint8Array): { version: number; writer: BitWriter } | undefined {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  // digits take the least space, 10 bits for three of them
  if ((bytes.length * 10) / 3 > getCapacity(MAX_VERSION)) {
    return undefined;
  }

  let writer: BitWriter | undefined;
  for (let version = 1; version <= MAX_VERSION; version++) {
    // the length of the counts only changes in versions 10 and 27
    if (!writer || version === 10 || version === 27) {
      writer = new BitWriter();
      const segments: Array<Segment> = typeof data === 'string' ? createSegments(bytes, version) : [{ mode: 'byte', bytes }];
      for (const segment of segments) {
        writeSegment(writer, segment, version);
      }
    }
    if (writer.bits.length <= getCapacity(version)) {
      return { version, writer };
    }
  }
}

const getCapacity = (version: number) => getBlocks(version, LEVEL).dataLengths.reduce((sum, value) => sum + value) * 8;

function createCodewords(writer: BitWriter, version: number) {
  const capacity = getCapacity(version);
  // the terminator, then padding up to the capacity
  writer.write(0, Math.min(4, capacity - writer.bits.length));
  writer.write(0, (8 - (writer.bits.length % 8)) % 8);
  for (let padding = 0xec; writer.bits.length < capacity; padding ^= 0xec ^ 0x11) {
    writer.write(padding, 8);
  }

  const data = new Uint8Array(capacity / 8);
  writer.bits.forEach((bit, index) => {
    data[index >> 3] |= bit << (7 - (index & 7));
  });

  const blocks = getBlocks(version, LEVEL);
  let offset = 0;
  const codewords = blocks.dataLengths.map(length => {
    const block = data.subarray(offset, (offset += length));
    return [...block, ...createEcc(block, blocks.eccLength)];
  });
  return Array.from(getCodewordOrder(blocks), ([block, index]) => codewords[block][index]);
}

/** How hard a code is to read, by the rules of the standard. */
function getPenalty({ size, modules }: Matrix): number {
  let penalty = 0;

  for (const [step, lineStep] of [
    [1, size],
    [size, 1]
  ]) {
    for (let line = 0; line < size; line++) {
      const start = line * lineStep;
      let run = 0;
      let history = 0;
      for (let i = 0; i < size; i++) {
        const dark = modules[start + i * step];
        // long runs of one color
        run = i > 0 && dark === modules[start + (i - 1) * step] ? run + 1 : 1;
        if (run === 5) {
          penalty += 3;
        } else if (run > 5) {
          penalty++;
        }
        // patterns that look like a finder next to a light area
        history = ((history << 1) | dark) & 0x7ff;
        if (i >= 10 && (history === 0x5d0 || history === 0x05d)) {
          penalty += 40;
        }
      }
    }
  }

  // squares of one color
  for (let y = 1; y < size; y++) {
    for (let x = 1; x < size; x++) {
      const index = y * size + x;
      const sum = modules[index] + modules[index - 1] + modules[index - size] + modules[index - size - 1];
      if (sum === 0 || sum === 4) {
        penalty += 3;
      }
    }
  }

  // an uneven share of dark modules
  const dark = modules.reduce((sum, value) => sum + value, 0);
  return penalty + Math.floor(Math.abs((dark / modules.length) * 100 - 50) / 5) * 10;
}

/**
 * Creates the smallest QR code for a text, or for binary data.
 * @returns undefined when the data does not fit into a QR code
 */
export function encodeQRCode(data: string | Uint8Array): Matrix | undefined {
  const written = writeData(data);
  if (!written) {
    return undefined;
  }
  const { version, writer } = written;

  const layout = createLayout(version);
  const { size, modules } = layout;
  const codewords = createCodewords(writer, version);
  const positions = [...getDataPositions(layout)];
  positions.forEach(([x, y], i) => {
    // a few modules can remain after the last codeword
    modules[y * size + x] = ((codewords[i >> 3] ?? 0) >>> (7 - (i & 7))) & 1;
  });

  let best: Matrix | undefined;
  let lowest = Infinity;
  for (const { bits, mask } of FORMATS.filter(({ level }) => level === LEVEL)) {
    const masked = { size, modules: modules.slice() };
    for (const [x, y] of positions) {
      masked.modules[y * size + x] ^= MASKS[mask](x, y) ? 1 : 0;
    }
    for (const copy of getFormatPositions(size)) {
      copy.forEach(([x, y], i) => {
        masked.modules[y * size + x] = (bits >>> i) & 1;
      });
    }
    const penalty = getPenalty(masked);
    if (penalty < lowest) {
      best = masked;
      lowest = penalty;
    }
  }
  return best;
}
