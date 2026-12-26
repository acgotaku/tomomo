// Reed-Solomon codes over GF(256) with the polynomial of ISO/IEC 18004

const EXP = new Uint8Array(510);
const LOG = new Uint8Array(256);

for (let i = 0, value = 1; i < 255; i++) {
  EXP[i] = value;
  EXP[i + 255] = value;
  LOG[value] = i;
  value = (value << 1) ^ (value & 0x80 ? 0x11d : 0);
}

const multiply = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
const inverse = (a: number) => EXP[255 - LOG[a]];

/** The value of a polynomial, whose lowest coefficient comes first. */
const evaluate = (polynomial: Array<number>, x: number) => polynomial.reduceRight((sum, factor) => multiply(sum, x) ^ factor, 0);

/** The error correction codewords for a block of data. */
export function createEcc(data: Uint8Array, length: number): Uint8Array {
  // the product of (x - 2^i), highest coefficient first
  let generator = [1];
  for (let i = 0; i < length; i++) {
    const next = [...generator, 0];
    generator.forEach((factor, index) => {
      next[index + 1] ^= multiply(factor, EXP[i]);
    });
    generator = next;
  }

  const remainder = new Uint8Array(data.length + length);
  remainder.set(data);
  for (let i = 0; i < data.length; i++) {
    const factor = remainder[i];
    generator.forEach((value, index) => {
      remainder[i + index] ^= multiply(value, factor);
    });
  }
  return remainder.slice(data.length);
}

/**
 * Corrects the errors of a block, which ends with its ecc codewords, in place.
 * @returns false when there are too many errors
 */
export function correctErrors(block: Uint8Array, eccLength: number): boolean {
  const getSyndromes = () => Array.from({ length: eccLength }, (_, i) => block.reduce((sum, value) => multiply(sum, EXP[i]) ^ value, 0));
  const syndromes = getSyndromes();
  if (syndromes.every(value => value === 0)) {
    return true;
  }

  // Berlekamp-Massey: the error locator polynomial, lowest coefficient first
  let locator = [1];
  let previous = [1];
  let errors = 0;
  let shift = 1;
  let previousDelta = 1;
  for (let i = 0; i < eccLength; i++) {
    let delta = 0;
    for (let j = 0; j <= errors; j++) {
      delta ^= multiply(locator[j] ?? 0, syndromes[i - j]);
    }
    if (delta === 0) {
      shift++;
      continue;
    }
    const factor = multiply(delta, inverse(previousDelta));
    const next = [...locator];
    previous.forEach((value, index) => {
      next[index + shift] = (next[index + shift] ?? 0) ^ multiply(value, factor);
    });
    if (2 * errors <= i) {
      previous = locator;
      previousDelta = delta;
      errors = i + 1 - errors;
      shift = 1;
    } else {
      shift++;
    }
    locator = Array.from(next, value => value ?? 0);
  }
  if (errors * 2 > eccLength) {
    return false;
  }

  // Forney: the error values at the roots of the locator
  const evaluator = syndromes.map((_, i) => {
    let sum = 0;
    for (let j = 0; j <= i; j++) {
      sum ^= multiply(locator[j] ?? 0, syndromes[i - j]);
    }
    return sum;
  });
  const derivative = locator.slice(1).map((value, index) => (index % 2 === 0 ? value : 0));
  let found = 0;
  for (let position = 0; position < block.length; position++) {
    const x = EXP[position];
    const root = inverse(x);
    if (evaluate(locator, root) !== 0) {
      continue;
    }
    const divisor = evaluate(derivative, root);
    if (divisor === 0) {
      return false;
    }
    block[block.length - 1 - position] ^= multiply(x, multiply(evaluate(evaluator, root), inverse(divisor)));
    found++;
  }
  return found === errors && getSyndromes().every(value => value === 0);
}
