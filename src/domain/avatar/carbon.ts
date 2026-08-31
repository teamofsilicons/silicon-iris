import {
  clamp,
  createRandom,
  createValueNoise,
  hashString,
  randomFloat,
  randomGaussian,
  randomInteger,
  type RandomSource,
} from "./random";
import { AVATAR_RADIUS, AVATAR_SIZE, createSvgDocument, formatNumber } from "./svg";
import { AVATAR_GENERATOR_VERSION, type GeneratedAvatar } from "./types";

interface BrandStop {
  at: number;
  rgb: readonly [number, number, number];
}

interface FieldLobe {
  cos: number;
  radiusX: number;
  radiusY: number;
  sin: number;
  weight: number;
  x: number;
  y: number;
}

interface CarbonDot {
  color: string;
  intensity: number;
  x: number;
  y: number;
}

export interface CarbonModel {
  dots: CarbonDot[];
  grid: number;
  seed: number;
}

const DEFAULT_GRID_SIZE = 20;
const DEFAULT_DOT_SCALE = 1;
const DEFAULT_BLOOM = 0.55;
const FIELD_BACKGROUND = "rgb(6,10,24)";
const LIGHTNESS_ENVELOPE = 0.72;

const BRAND_STOPS: readonly [BrandStop, ...BrandStop[]] = [
  { at: 0, rgb: [0x14, 0x24, 0x5f] },
  { at: 0.18, rgb: [0x2b, 0x4c, 0xf2] },
  { at: 0.36, rgb: [0x76, 0xd4, 0xf0] },
  { at: 0.56, rgb: [0xf1, 0x53, 0x47] },
  { at: 0.76, rgb: [0xfe, 0xad, 0x75] },
  { at: 0.92, rgb: [0xf9, 0xf9, 0x87] },
  { at: 1, rgb: [0xff, 0xfd, 0xf9] },
];

function interpolateBrandColor(position: number): [number, number, number] {
  const normalizedPosition = clamp(position, 0, 1);
  let upperIndex = 1;

  while (upperIndex < BRAND_STOPS.length - 1 && normalizedPosition > BRAND_STOPS[upperIndex]!.at) {
    upperIndex += 1;
  }

  const lowerStop = BRAND_STOPS[upperIndex - 1]!;
  const upperStop = BRAND_STOPS[upperIndex]!;
  const progress = clamp(
    (normalizedPosition - lowerStop.at) / Math.max(1e-6, upperStop.at - lowerStop.at),
    0,
    1,
  );

  return lowerStop.rgb.map(
    (channel, index) => channel + (upperStop.rgb[index]! - channel) * progress,
  ) as [number, number, number];
}

function perceivedLightness(color: readonly number[]): number {
  return (Math.max(...color) + Math.min(...color)) / 510;
}

function createEmberColor(intensity: number, rampPosition: number): string {
  const source = interpolateBrandColor(rampPosition);
  const sourceLightness = perceivedLightness(source);
  const targetLightness =
    (1 - LIGHTNESS_ENVELOPE) * sourceLightness +
    LIGHTNESS_ENVELOPE * (0.08 + 0.82 * Math.pow(intensity, 1.35));

  const output = source.map((channel) => {
    if (targetLightness <= sourceLightness) {
      return channel * (sourceLightness > 1e-4 ? targetLightness / sourceLightness : 0);
    }

    const mix = (targetLightness - sourceLightness) / Math.max(1e-4, 1 - sourceLightness);
    return channel + (255 - channel) * mix;
  });

  return `rgb(${output.map((channel) => Math.round(clamp(channel, 0, 255))).join(",")})`;
}

function createLobes(random: RandomSource): { lobes: FieldLobe[]; high: number; width: number } {
  const axis = random() * Math.PI * 2;
  const drift = randomFloat(random, 0.14, 0.34);
  const lobeCount = randomInteger(random, 2, 5);
  const lobes: FieldLobe[] = [];

  for (let index = 0; index < lobeCount; index += 1) {
    const along = (index === 0 ? 0 : randomGaussian(random)) * drift;
    const across = randomGaussian(random) * drift * 0.42;
    const lean = axis + randomFloat(random, -0.5, 0.5);
    const length = randomFloat(random, 0.14, 0.38) * (index === 0 ? 1.3 : 0.85);

    lobes.push({
      cos: Math.cos(lean),
      radiusX: length,
      radiusY: length * randomFloat(random, 0.22, 1),
      sin: Math.sin(lean),
      weight: index === 0 ? 1 : randomFloat(random, 0.3, 0.85),
      x: 0.5 + Math.cos(axis) * along - Math.sin(axis) * across,
      y: 0.5 + Math.sin(axis) * along + Math.cos(axis) * across,
    });
  }

  const width = randomFloat(random, 0.42, 1);

  return { high: randomFloat(random, width, 1), lobes, width };
}

function buildField(
  random: RandomSource,
  grid: number,
): {
  high: number;
  values: Float32Array[];
  width: number;
} {
  const { high, lobes, width } = createLobes(random);
  const broadNoise = createValueNoise(random, 3);
  const fineNoise = createValueNoise(random, 6);
  const gamma = randomFloat(random, 1, 1.7);
  const values = Array.from({ length: grid }, () => new Float32Array(grid));
  let peak = 1e-9;

  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < grid; x += 1) {
      const normalizedX = (x + 0.5) / grid;
      const normalizedY = (y + 0.5) / grid;
      let value = 0;

      for (const lobe of lobes) {
        const deltaX = normalizedX - lobe.x;
        const deltaY = normalizedY - lobe.y;
        const projectedX = (deltaX * lobe.cos + deltaY * lobe.sin) / lobe.radiusX;
        const projectedY = (-deltaX * lobe.sin + deltaY * lobe.cos) / lobe.radiusY;
        value += lobe.weight / (1 + projectedX * projectedX + projectedY * projectedY);
      }

      value *= 0.45 + 0.85 * broadNoise(normalizedX, normalizedY);
      value *= 0.8 + 0.4 * fineNoise(normalizedX, normalizedY);
      values[y]![x] = value;
      peak = Math.max(peak, value);
    }
  }

  for (const row of values) {
    for (let x = 0; x < grid; x += 1) {
      row[x] = Math.pow(clamp(row[x]! / peak, 0, 1), gamma);
    }
  }

  const sparkCount = randomInteger(random, 1, 3);
  for (let index = 0; index < sparkCount; index += 1) {
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const x = randomInteger(random, 0, grid - 1);
      const y = randomInteger(random, 0, grid - 1);
      const value = values[y]![x]!;

      if (value > 0.18 && value < 0.72) {
        values[y]![x] = 1;
        break;
      }
    }
  }

  return { high, values, width };
}

export function createCarbonModel(id: string): CarbonModel {
  const seed = hashString(`carbon:${id}`);
  const random = createRandom(seed);

  random();
  random();
  random();

  const field = buildField(random, DEFAULT_GRID_SIZE);
  const low = clamp(field.high - field.width, 0, field.high);
  const dots: CarbonDot[] = [];

  for (let y = 0; y < DEFAULT_GRID_SIZE; y += 1) {
    for (let x = 0; x < DEFAULT_GRID_SIZE; x += 1) {
      const intensity = field.values[y]![x]!;
      dots.push({
        color: createEmberColor(intensity, low + intensity * (field.high - low)),
        intensity,
        x,
        y,
      });
    }
  }

  return { dots, grid: DEFAULT_GRID_SIZE, seed };
}

function dotRadius(unit: number, intensity: number): number {
  return unit * (0.11 + 0.38 * Math.pow(intensity, 0.72)) * DEFAULT_DOT_SCALE;
}

export function createCarbonSvg(model: CarbonModel): string {
  const unit = AVATAR_SIZE / model.grid;
  const clipPath = `<clipPath id="tile"><rect width="${AVATAR_SIZE}" height="${AVATAR_SIZE}" rx="${formatNumber(AVATAR_RADIUS)}"/></clipPath>`;
  const bloomFilter =
    '<filter id="bloom" x="-35%" y="-35%" width="170%" height="170%"><feGaussianBlur stdDeviation="7"/></filter>';
  const glow = model.dots
    .filter((dot) => dot.intensity >= 0.26)
    .map((dot) => {
      const radius = dotRadius(unit, dot.intensity) * (2.1 + 3.6 * DEFAULT_BLOOM * dot.intensity);
      const opacity = (0.1 + 0.55 * DEFAULT_BLOOM) * Math.pow(dot.intensity, 1.6);
      return `<circle cx="${formatNumber((dot.x + 0.5) * unit)}" cy="${formatNumber((dot.y + 0.5) * unit)}" r="${formatNumber(radius)}" fill="${dot.color}" opacity="${formatNumber(opacity)}"/>`;
    })
    .join("");
  const cores = model.dots
    .map(
      (dot) =>
        `<circle cx="${formatNumber((dot.x + 0.5) * unit)}" cy="${formatNumber((dot.y + 0.5) * unit)}" r="${formatNumber(dotRadius(unit, dot.intensity))}" fill="${dot.color}"/>`,
    )
    .join("");
  const body = [
    `<rect width="${AVATAR_SIZE}" height="${AVATAR_SIZE}" rx="${formatNumber(AVATAR_RADIUS)}" fill="${FIELD_BACKGROUND}"/>`,
    `<g clip-path="url(#tile)"><g filter="url(#bloom)" style="mix-blend-mode:screen">${glow}</g>${cores}</g>`,
  ].join("");

  return createSvgDocument(body, clipPath + bloomFilter);
}

export function generateCarbonAvatar(id: string): GeneratedAvatar {
  const model = createCarbonModel(id);

  return {
    generatorVersion: AVATAR_GENERATOR_VERSION,
    kind: "carbon",
    seed: model.seed,
    svg: createCarbonSvg(model),
  };
}
