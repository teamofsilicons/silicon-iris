export type RandomSource = () => number;

export function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

export function hashString(value: string): number {
  let hash = 1_779_033_703 ^ value.length;

  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 3_432_918_353);
    hash = (hash << 13) | (hash >>> 19);
  }

  hash = Math.imul(hash ^ (hash >>> 16), 2_246_822_507);
  hash = Math.imul(hash ^ (hash >>> 13), 3_266_489_909);

  return (hash ^ (hash >>> 16)) >>> 0;
}

export function createRandom(seed: number): RandomSource {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b_79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;

    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function randomFloat(random: RandomSource, minimum: number, maximum: number): number {
  return minimum + random() * (maximum - minimum);
}

export function randomInteger(random: RandomSource, minimum: number, maximum: number): number {
  return minimum + Math.floor(random() * (maximum - minimum + 1));
}

export function randomGaussian(random: RandomSource): number {
  const first = Math.max(random(), 1e-9);
  const second = random();

  return Math.sqrt(-2 * Math.log(first)) * Math.cos(2 * Math.PI * second);
}

export function randomItem<T>(random: RandomSource, items: readonly [T, ...T[]]): T {
  return items[Math.floor(random() * items.length)]!;
}

export function createValueNoise(
  random: RandomSource,
  latticeSize: number,
): (horizontal: number, vertical: number) => number {
  const stride = latticeSize + 1;
  const lattice = new Float32Array(stride * stride);

  for (let index = 0; index < lattice.length; index += 1) {
    lattice[index] = random();
  }

  const sample = (horizontal: number, vertical: number): number => {
    const x = clamp(horizontal, 0, latticeSize);
    const y = clamp(vertical, 0, latticeSize);
    return lattice[y * stride + x]!;
  };
  const fade = (value: number): number => value * value * (3 - 2 * value);

  return (horizontal, vertical) => {
    const x = horizontal * latticeSize;
    const y = vertical * latticeSize;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const xFraction = fade(x - x0);
    const yFraction = fade(y - y0);
    const top = sample(x0, y0) + (sample(x0 + 1, y0) - sample(x0, y0)) * xFraction;
    const bottom = sample(x0, y0 + 1) + (sample(x0 + 1, y0 + 1) - sample(x0, y0 + 1)) * xFraction;

    return top + (bottom - top) * yFraction;
  };
}
