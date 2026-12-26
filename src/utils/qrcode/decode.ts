import { correctErrors } from './galois';
import { ALPHANUMERIC, createLayout, FORMATS, getBlocks, getCodewordOrder, getCountBits, getDataPositions, getFormatPositions, MASKS, MODES, type Matrix, type Mode } from './spec';

export interface QRCodeContent {
  /** the raw data */
  bytes: Uint8Array;
  /** undefined for binary data */
  text?: string;
  /** The character set of the text is not certain, it can also be binary data */
  guessed: boolean;
}

/** The character sets that are common in extended channel interpretations */
const CHARSETS: Record<number, string> = {
  1: 'iso-8859-1',
  3: 'iso-8859-1',
  20: 'shift_jis',
  25: 'utf-16be',
  26: 'utf-8',
  27: 'ascii',
  28: 'big5',
  29: 'gb18030',
  30: 'euc-kr'
};

const MODE_CHARSETS: Partial<Record<Mode, string>> = {
  kanji: 'shift_jis',
  hanzi: 'gb18030'
};

/** The group separator, which ends a field of a GS1 code */
const SEPARATOR = '\x1d';

class BitReader {
  private position = 0;

  constructor(private readonly bytes: Uint8Array) {}

  get available(): number {
    return this.bytes.length * 8 - this.position;
  }

  read(length: number): number {
    if (length > this.available) {
      throw new RangeError('The data of the QR code is incomplete');
    }
    let value = 0;
    for (let i = 0; i < length; i++, this.position++) {
      const bit = this.bytes[this.position >> 3] >>> (7 - (this.position & 7));
      value = (value << 1) | (bit & 1);
    }
    return value;
  }
}

/** Characters of two bytes, which are packed into 13 bits. */
const readDoubleBytes = (reader: BitReader, count: number, base: number, restore: (value: number) => number) =>
  Array.from({ length: count }, () => {
    const value = reader.read(13);
    const code = restore((Math.floor(value / base) << 8) | (value % base));
    return [code >> 8, code & 0xff];
  }).flat();

const readers: Record<Mode, (reader: BitReader, count: number) => Array<number>> = {
  numeric: (reader, count) => {
    let digits = '';
    while (digits.length < count) {
      const length = Math.min(3, count - digits.length);
      digits += String(reader.read(length * 3 + 1)).padStart(length, '0');
    }
    return Array.from(digits, char => char.charCodeAt(0));
  },
  alphanumeric: (reader, count) => {
    const values: Array<number> = [];
    while (values.length < count) {
      if (count - values.length > 1) {
        const pair = reader.read(11);
        values.push(Math.floor(pair / 45), pair % 45);
      } else {
        values.push(reader.read(6));
      }
    }
    return values.map(value => ALPHANUMERIC.charCodeAt(value));
  },
  byte: (reader, count) => Array.from({ length: count }, () => reader.read(8)),
  kanji: (reader, count) => readDoubleBytes(reader, count, 0xc0, value => value + (value < 0x1f00 ? 0x8140 : 0xc140)),
  hanzi: (reader, count) => readDoubleBytes(reader, count, 0x60, value => value + (value < 0x0a00 ? 0xa1a1 : 0xa6a1))
};

/** The number of a character set, which takes one to three bytes. */
function readCharset(reader: BitReader): number {
  const first = reader.read(8);
  if (first < 0x80) {
    return first;
  }
  return first < 0xc0 ? ((first & 0x3f) << 8) | reader.read(8) : ((first & 0x1f) << 16) | reader.read(16);
}

/** In GS1 codes, % is the separator between two fields and %% is a percent sign. */
const restoreSeparators = (bytes: Array<number>) =>
  Array.from(
    String.fromCharCode(...bytes).replace(/%%?/g, match => (match === '%' ? SEPARATOR : '%')),
    char => char.charCodeAt(0)
  );

/** @returns undefined when the bytes are not a text */
function decodeText(bytes: Array<number>, charset?: string, gs1 = false): string | undefined {
  if (!charset) {
    return undefined;
  }
  try {
    const text = new TextDecoder(charset, { fatal: true }).decode(new Uint8Array(bytes));
    // a byte order mark alone is not a text
    if (bytes.length && !text) {
      return undefined;
    }
    const content = gs1 ? text.replaceAll(SEPARATOR, '') : text;
    // control and private characters only occur in binary data
    // eslint-disable-next-line no-control-regex
    return /[\0-\x08\x0e-\x1f\x7f\ue000-\uf8ff]/.test(content) ? undefined : text;
  } catch {
    return undefined;
  }
}

function readContent(data: Uint8Array, version: number): QRCodeContent {
  const reader = new BitReader(data);
  // neighbors with the same character set are decoded together, since a
  // character can be split between them
  const parts: Array<{ bytes: Array<number>; charset?: string }> = [];
  let charset: string | undefined = 'utf-8';
  let gs1 = false;

  while (reader.available >= 4) {
    const indicator = reader.read(4);
    if (indicator === 0) {
      break;
    }
    if (indicator === 3) {
      reader.read(16); // one of several codes that belong together
      continue;
    }
    if (indicator === 5) {
      gs1 = true;
      continue;
    }
    if (indicator === 9) {
      reader.read(8); // the application of an industry code, which has the same separators
      gs1 = true;
      continue;
    }
    if (indicator === 7) {
      charset = CHARSETS[readCharset(reader)];
      continue;
    }

    const mode = (Object.keys(MODES) as Array<Mode>).find(key => MODES[key].indicator === indicator);
    if (!mode) {
      throw new RangeError('The QR code has an unknown mode');
    }
    if (mode === 'hanzi') {
      reader.read(4); // the subset, there is only GB 2312
    }
    const count = reader.read(getCountBits(mode, version));
    let bytes = readers[mode](reader, count);
    if (gs1 && mode === 'alphanumeric') {
      bytes = restoreSeparators(bytes);
    }
    const partCharset = MODE_CHARSETS[mode] ?? charset;
    const previous = parts.at(-1);
    if (previous && previous.charset === partCharset) {
      previous.bytes = previous.bytes.concat(bytes);
    } else {
      parts.push({ bytes, charset: partCharset });
    }
  }

  const bytes = new Uint8Array(parts.flatMap(part => part.bytes));
  const texts = parts.map(part => decodeText(part.bytes, part.charset, gs1));
  if (!texts.includes(undefined)) {
    return { bytes, text: texts.join(''), guessed: false };
  }
  // Japanese codes often use Shift_JIS without saying so
  const text = decodeText([...bytes], 'shift_jis');
  return { bytes, text, guessed: text !== undefined };
}

const countBits = (value: number) => {
  let count = 0;
  for (let rest = value; rest; rest &= rest - 1) {
    count++;
  }
  return count;
};

/** The formats that differ from the drawn one in a few modules, best first. */
function readFormats({ size, modules }: Matrix) {
  const copies = getFormatPositions(size).map(positions => positions.reduce((bits, [x, y], i) => bits | (modules[y * size + x] << i), 0));
  return FORMATS.map(format => ({
    ...format,
    errors: Math.min(...copies.map(copy => countBits(copy ^ format.bits)))
  }))
    .filter(({ errors }) => errors <= 3)
    .sort((a, b) => a.errors - b.errors)
    .slice(0, 2);
}

/** @returns undefined when the matrix is not a readable QR code */
export function decodeMatrix(matrix: Matrix): QRCodeContent | undefined {
  const { size, modules } = matrix;
  const version = (size - 17) / 4;
  const formats = readFormats(matrix);
  if (!formats.length) {
    return undefined;
  }

  const positions = [...getDataPositions(createLayout(version))];
  for (const { level, mask } of formats) {
    const blocks = getBlocks(version, level);
    const { eccLength, dataLengths } = blocks;
    const codewords = dataLengths.map(length => new Uint8Array(length + eccLength));
    let offset = 0;
    for (const [block, index] of getCodewordOrder(blocks)) {
      let codeword = 0;
      for (let i = 0; i < 8; i++) {
        const [x, y] = positions[offset++];
        const dark = modules[y * size + x] ^ (MASKS[mask](x, y) ? 1 : 0);
        codeword = (codeword << 1) | dark;
      }
      codewords[block][index] = codeword;
    }

    if (codewords.every(block => correctErrors(block, eccLength))) {
      const data = codewords.flatMap((block, i) => [...block.subarray(0, dataLengths[i])]);
      try {
        return readContent(new Uint8Array(data), version);
      } catch {
        // the corrected data makes no sense, so it was not a QR code
      }
    }
  }
  return undefined;
}
