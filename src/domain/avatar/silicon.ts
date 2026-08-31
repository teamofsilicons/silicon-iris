import {
  clamp,
  createRandom,
  createValueNoise,
  hashString,
  randomFloat,
  randomGaussian,
  randomInteger,
  randomItem,
  type RandomSource,
} from "./random";
import { AVATAR_RADIUS, AVATAR_SIZE, createSvgDocument, formatNumber } from "./svg";
import { AVATAR_GENERATOR_VERSION, type GeneratedAvatar } from "./types";

type Matrix = Float32Array[];
type Archetype = "blob" | "legged" | "tailed";
type Point = readonly [number, number];

interface Bounds {
  height: number;
  width: number;
  xMax: number;
  xMin: number;
  yMax: number;
  yMin: number;
}

interface EyePlacement {
  black: readonly [number, number];
  forced: boolean;
  white: readonly [number, number];
  y: number;
}

interface HslColor {
  hue: number;
  lightness: number;
  saturation: number;
}

interface SiliconCell {
  alpha: number;
  color: string;
  x: number;
  y: number;
}

export interface SiliconModel {
  archetype: Archetype;
  cells: SiliconCell[];
  eyes: EyePlacement | null;
  grid: number;
  level: number;
  seed: number;
}

const DEFAULT_GRID_SIZE = 10;
const DEFAULT_MASS = 1.14;
const DEFAULT_HUE_SPAN = 1.5;
const DEFAULT_FRINGE = 0.44;
const BACKGROUND = "#f2f1ed";
const SHADE_COUNT = 6;
const MIDDLE_SHADE = 3;
const HUE_FAMILY_DEGREES = 24;

export const SILICON_LEVEL_COLORS = [
  "#2196f3",
  "#d92417",
  "#ffeb3b",
  "#009688",
  "#9c27b0",
  "#ff9800",
  "#4caf50",
  "#3f51b5",
] as const;

const DIRECTIONS: readonly [Point, ...Point[]] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
  [1, 1],
  [-1, 1],
];

function createMatrix(size: number): Matrix {
  return Array.from({ length: size }, () => new Float32Array(size));
}

function readCell(matrix: Matrix, x: number, y: number): number {
  return matrix[y]?.[x] ?? 0;
}

function writeCell(matrix: Matrix, x: number, y: number, value: number): void {
  const row = matrix[y];
  if (row && x >= 0 && x < row.length) {
    row[x] = value;
  }
}

function getBounds(matrix: Matrix, size: number): Bounds {
  let xMin = size;
  let yMin = size;
  let xMax = -1;
  let yMax = -1;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (readCell(matrix, x, y) <= 0) continue;
      xMin = Math.min(xMin, x);
      xMax = Math.max(xMax, x);
      yMin = Math.min(yMin, y);
      yMax = Math.max(yMax, y);
    }
  }

  return {
    height: yMax - yMin + 1,
    width: xMax - xMin + 1,
    xMax,
    xMin,
    yMax,
    yMin,
  };
}

function countNeighbours(matrix: Matrix, x: number, y: number): number {
  let count = 0;

  for (let yOffset = -1; yOffset <= 1; yOffset += 1) {
    for (let xOffset = -1; xOffset <= 1; xOffset += 1) {
      if ((xOffset !== 0 || yOffset !== 0) && readCell(matrix, x + xOffset, y + yOffset) > 0) {
        count += 1;
      }
    }
  }

  return count;
}

function shiftMatrices(matrices: Matrix[], size: number, xOffset: number, yOffset: number): void {
  if (xOffset === 0 && yOffset === 0) return;

  for (const matrix of matrices) {
    const shifted = createMatrix(size);

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const value = readCell(matrix, x, y);
        if (value > 0) writeCell(shifted, x + xOffset, y + yOffset, value);
      }
    }

    for (let y = 0; y < size; y += 1) {
      matrix[y]!.set(shifted[y]!);
    }
  }
}

function centerOffsets(bounds: Bounds, size: number): Point {
  return [
    Math.round((size - 1 - bounds.xMax - bounds.xMin) / 2),
    Math.round((size - 1 - bounds.yMax - bounds.yMin) / 2),
  ];
}

function buildCore(random: RandomSource, size: number): Matrix {
  const matrix = createMatrix(size);
  const scale = size / 16;
  const centerCount = randomInteger(random, 3, 6);
  const spread = 1.9 * scale;
  const centers = Array.from({ length: centerCount }, () => ({
    radius: randomFloat(random, 1.9, 3.2) * scale * DEFAULT_MASS,
    x: size / 2 + randomGaussian(random) * spread,
    y: size / 2 + randomGaussian(random) * spread * 0.9,
  }));

  for (let attempt = 0, shrink = 1; attempt < 6; attempt += 1, shrink *= 0.86) {
    for (const row of matrix) row.fill(0);

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        let field = 0;

        for (const center of centers) {
          const deltaX = x + 0.5 - center.x;
          const deltaY = y + 0.5 - center.y;
          const radius = center.radius * shrink;
          field += (radius * radius) / (deltaX * deltaX + deltaY * deltaY + 0.35);
        }

        if (field >= 1) writeCell(matrix, x, y, 1);
      }
    }

    if (!matrix.some((row) => row.some((value) => value > 0))) {
      writeCell(matrix, size >> 1, size >> 1, 1);
    }

    for (let pass = 0; pass < 2; pass += 1) {
      const snapshot = matrix.map((row) => Float32Array.from(row));
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          if (readCell(snapshot, x, y) === 0 && countNeighbours(snapshot, x, y) >= 5) {
            writeCell(matrix, x, y, 1);
          }
        }
      }
    }

    const bounds = getBounds(matrix, size);
    if (bounds.width <= size - 3 && bounds.height <= size - 3) break;
  }

  const [xOffset, yOffset] = centerOffsets(getBounds(matrix, size), size);
  shiftMatrices([matrix], size, xOffset, yOffset);
  return matrix;
}

function addLegs(
  random: RandomSource,
  body: Matrix,
  core: Matrix,
  size: number,
  bounds: Bounds,
): boolean {
  if (random() >= 0.3) return false;

  const bottomOf = (x: number): number => {
    for (let y = size - 1; y >= 0; y -= 1) {
      if (readCell(core, x, y) > 0) return y;
    }
    return -1;
  };
  const columns: number[] = [];
  for (let x = bounds.xMin; x <= bounds.xMax; x += 1) {
    if (bottomOf(x) >= 0) columns.push(x);
  }

  const legCount = randomInteger(random, 2, 4);
  for (let index = 0; index < legCount; index += 1) {
    const position = (index + 0.5) / legCount;
    const columnIndex = clamp(
      Math.round(position * (columns.length - 1) + randomFloat(random, -0.8, 0.8)),
      0,
      columns.length - 1,
    );
    const x = columns[columnIndex]!;
    const y = bottomOf(x);
    const length = randomInteger(random, 2, 5);

    for (let distance = 1; distance <= length && y + distance < size; distance += 1) {
      writeCell(
        body,
        x,
        y + distance,
        1 - (distance / (length + 1)) * randomFloat(random, 0.5, 0.85),
      );
    }
  }

  return true;
}

function addLimbs(random: RandomSource, body: Matrix, core: Matrix, size: number): boolean {
  const boundary: Point[] = [];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (readCell(core, x, y) > 0) continue;
      if (
        readCell(core, x - 1, y) > 0 ||
        readCell(core, x + 1, y) > 0 ||
        readCell(core, x, y - 1) > 0 ||
        readCell(core, x, y + 1) > 0
      ) {
        boundary.push([x, y]);
      }
    }
  }

  const limbCount = random() < 0.6 ? randomInteger(random, 1, 2) : 0;
  for (let index = 0; index < limbCount && boundary.length > 0; index += 1) {
    let [x, y] = boundary[Math.floor(random() * boundary.length)]!;
    const [directionX, directionY] = randomItem(random, DIRECTIONS);
    const perpendicular: Point = [-directionY, directionX];
    const thickness = random() < 0.45 ? 1 : 0;
    const length = randomInteger(random, 2, 4);
    let alpha = randomFloat(random, 0.75, 1);

    for (let distance = 0; distance < length; distance += 1) {
      for (let width = 0; width <= thickness; width += 1) {
        const cellX = x + perpendicular[0] * width;
        const cellY = y + perpendicular[1] * width;
        writeCell(body, cellX, cellY, Math.max(readCell(body, cellX, cellY), alpha));
      }

      alpha *= randomFloat(random, 0.72, 0.94);
      x += directionX;
      y += directionY;
      if (x < 0 || x >= size || y < 0 || y >= size) break;
    }
  }

  return limbCount > 0;
}

function addFringe(random: RandomSource, body: Matrix, size: number): void {
  const noise = createValueNoise(random, 3);
  const threshold = 1 - clamp(DEFAULT_FRINGE * 1.15, 0, 1);
  const snapshot = body.map((row) => Float32Array.from(row));

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (readCell(snapshot, x, y) > 0 || countNeighbours(snapshot, x, y) === 0) continue;

      const patch = noise(x / size, y / size) > threshold;
      const speckle = random() < DEFAULT_FRINGE * 0.18;
      if (patch || speckle) {
        writeCell(body, x, y, randomFloat(random, 0.12, 0.5) * (patch ? 1 : 0.7));
      }
    }
  }
}

function buildBody(
  random: RandomSource,
  size: number,
): {
  archetype: Archetype;
  body: Matrix;
  core: Matrix;
} {
  const body = buildCore(random, size);
  const core = body.map((row) => Float32Array.from(row));
  const hasLegs = addLegs(random, body, core, size, getBounds(core, size));
  const hasLimbs = addLimbs(random, body, core, size);
  addFringe(random, body, size);

  const [xOffset, yOffset] = centerOffsets(getBounds(body, size), size);
  shiftMatrices([body, core], size, xOffset, yOffset);

  return {
    archetype: hasLegs ? "legged" : hasLimbs ? "tailed" : "blob",
    body,
    core,
  };
}

function longestRun(matrix: Matrix, y: number, size: number): Point | null {
  let best: Point | null = null;
  let start = -1;

  for (let x = 0; x <= size; x += 1) {
    const occupied = x < size && readCell(matrix, x, y) > 0;
    if (occupied && start < 0) start = x;
    if (!occupied && start >= 0) {
      if (!best || x - start > best[1] - best[0]) best = [start, x];
      start = -1;
    }
  }

  return best;
}

function createEyesAt(
  random: RandomSource,
  bodyCenter: number,
  run: Point,
  y: number,
  size: number,
  forced: boolean,
): EyePlacement {
  const slack = run[1] - run[0] - 5;
  const jitter = slack > 0 ? randomInteger(random, -1, 1) : 0;
  const target = Math.round(bodyCenter - 2.5) + jitter;
  const insideRun = clamp(target, run[0], Math.max(run[0], run[1] - 5));
  const left = clamp(insideRun, 0, size - 5);

  return random() < 0.5
    ? { black: [left + 1, left + 4], forced, white: [left, left + 3], y }
    : { black: [left, left + 3], forced, white: [left + 1, left + 4], y };
}

function placeEyes(random: RandomSource, core: Matrix, size: number): EyePlacement | null {
  const bounds = getBounds(core, size);
  if (bounds.yMax < 0) return null;

  const height = bounds.yMax - bounds.yMin;
  const preferredY = bounds.yMin + Math.round(height * randomFloat(random, 0.3, 0.46));
  const rows: number[] = [];
  for (let distance = 0; distance <= height; distance += 1) {
    if (preferredY - distance >= bounds.yMin) rows.push(preferredY - distance);
    if (distance > 0 && preferredY + distance <= bounds.yMax) rows.push(preferredY + distance);
  }
  const bodyCenter = (bounds.xMin + bounds.xMax + 1) / 2;

  for (const y of rows) {
    const run = longestRun(core, y, size);
    if (run && run[1] - run[0] >= 5) {
      return createEyesAt(random, bodyCenter, run, y, size, false);
    }
  }

  let widestRun: Point | null = null;
  let widestY = preferredY;
  for (const y of rows) {
    const run = longestRun(core, y, size);
    if (run && (!widestRun || run[1] - run[0] > widestRun[1] - widestRun[0])) {
      widestRun = run;
      widestY = y;
    }
  }

  return createEyesAt(
    random,
    bodyCenter,
    widestRun ?? [Math.max(0, (size >> 1) - 2), Math.min(size, (size >> 1) + 3)],
    widestY,
    size,
    true,
  );
}

function parseHexColor(hex: string): HslColor {
  const match = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex);
  if (!match) return { hue: 210, lightness: 56, saturation: 78 };

  const red = Number.parseInt(match[1]!, 16) / 255;
  const green = Number.parseInt(match[2]!, 16) / 255;
  const blue = Number.parseInt(match[3]!, 16) / 255;
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const delta = maximum - minimum;
  const lightness = (maximum + minimum) / 2;
  let hue = 0;
  let saturation = 0;

  if (delta > 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));
    if (maximum === red) hue = (green - blue) / delta + (green < blue ? 6 : 0);
    else if (maximum === green) hue = (blue - red) / delta + 2;
    else hue = (red - green) / delta + 4;
    hue *= 60;
  }

  return {
    hue,
    lightness: clamp(lightness * 100, 0, 100),
    saturation: clamp(saturation * 100, 0, 100),
  };
}

function createSwatch(hue: number, shade: number, base: HslColor): string {
  const shadeIndex = clamp(Math.round(shade), 0, SHADE_COUNT - 1);
  const lightness = clamp(base.lightness + (MIDDLE_SHADE - shadeIndex) * 9, 14, 94);
  const saturation = clamp(base.saturation * (shadeIndex >= MIDDLE_SHADE ? 1 : 0.96), 0, 100);
  const normalizedHue = Number((((hue % 360) + 360) % 360).toFixed(1)) % 360;
  return `hsl(${normalizedHue.toFixed(1)},${saturation.toFixed(1)}%,${lightness.toFixed(1)}%)`;
}

export function colorForSiliconLevel(level: number): string {
  return SILICON_LEVEL_COLORS[(level - 1) % SILICON_LEVEL_COLORS.length]!;
}

export function createSiliconModel(id: string, level: number): SiliconModel {
  const seed = hashString(id);
  const random = createRandom(seed);
  random();
  random();
  random();

  const { archetype, body, core } = buildBody(random, DEFAULT_GRID_SIZE);
  const eyes = placeEyes(random, core, DEFAULT_GRID_SIZE);

  if (eyes?.forced) {
    for (let x = eyes.white[0] - 1; x <= eyes.black[1] + 1; x += 1) {
      for (let yOffset = -1; yOffset <= 1; yOffset += 1) {
        const y = eyes.y + yOffset;
        writeCell(body, x, y, Math.max(readCell(body, x, y), 1));
      }
    }
  }

  const angle = random() * Math.PI * 2;
  const angleCosine = Math.cos(angle);
  const angleSine = Math.sin(angle);
  random(); // Preserve the supplied free-hue draw before applying the level color.
  const rawColor = parseHexColor(colorForSiliconLevel(level));
  const baseColor: HslColor = {
    hue: rawColor.hue,
    lightness: clamp(rawColor.lightness, 28, 74),
    saturation: clamp(rawColor.saturation, 18, 100),
  };
  const hueSpan = DEFAULT_HUE_SPAN * (random() < 0.5 ? -1 : 1);
  const bounds = getBounds(body, DEFAULT_GRID_SIZE);
  const centerX = (bounds.xMin + bounds.xMax + 1) / 2;
  const centerY = (bounds.yMin + bounds.yMax + 1) / 2;
  const extent = Math.max(bounds.xMax - bounds.xMin, bounds.yMax - bounds.yMin, 1) + 1;
  const hueNoise = createValueNoise(random, 3);
  const shadeNoise = createValueNoise(random, 4);
  const cells: SiliconCell[] = [];

  for (let y = 0; y < DEFAULT_GRID_SIZE; y += 1) {
    for (let x = 0; x < DEFAULT_GRID_SIZE; x += 1) {
      const bodyAlpha = readCell(body, x, y);
      if (bodyAlpha <= 0) continue;

      const positionX = x + 0.5;
      const positionY = y + 0.5;
      const gradientPosition =
        ((positionX - centerX) * angleCosine + (positionY - centerY) * angleSine) / extent + 0.5;
      const noise = hueNoise(x / DEFAULT_GRID_SIZE, y / DEFAULT_GRID_SIZE) - 0.5;
      const hue =
        baseColor.hue +
        ((gradientPosition - 0.5) * hueSpan + noise * 1.15 + (random() - 0.5) * 0.55) *
          HUE_FAMILY_DEGREES;
      const distance = Math.min(
        1,
        Math.hypot(positionX - centerX, positionY - centerY) / (extent / 2),
      );
      let shade =
        4.6 -
        distance * 1.8 +
        (shadeNoise(x / DEFAULT_GRID_SIZE, y / DEFAULT_GRID_SIZE) - 0.5) * 2.2 +
        (random() - 0.5) * 1.2;
      let alpha = bodyAlpha;

      if (random() < 0.07) {
        shade -= 3;
        alpha *= randomFloat(random, 0.5, 0.85);
      }

      cells.push({
        alpha: clamp(alpha, 0.06, 1),
        color: createSwatch(hue, shade, baseColor),
        x,
        y,
      });
    }
  }

  return { archetype, cells, eyes, grid: DEFAULT_GRID_SIZE, level, seed };
}

export function createSiliconSvg(model: SiliconModel): string {
  const unit = AVATAR_SIZE / model.grid;
  const cellSize = unit + 0.5;
  const clipPath = `<clipPath id="tile"><rect width="${AVATAR_SIZE}" height="${AVATAR_SIZE}" rx="${formatNumber(AVATAR_RADIUS)}"/></clipPath>`;
  const cells = model.cells
    .map(
      (cell) =>
        `<rect x="${formatNumber(cell.x * unit)}" y="${formatNumber(cell.y * unit)}" width="${formatNumber(cellSize)}" height="${formatNumber(cellSize)}" fill="${cell.color}" opacity="${formatNumber(cell.alpha)}"/>`,
    )
    .join("");
  const eyes = model.eyes
    ? [
        ...model.eyes.white.map(
          (x) =>
            `<rect x="${formatNumber(x * unit)}" y="${formatNumber(model.eyes!.y * unit)}" width="${formatNumber(cellSize)}" height="${formatNumber(cellSize)}" fill="#fff"/>`,
        ),
        ...model.eyes.black.map(
          (x) =>
            `<rect x="${formatNumber(x * unit)}" y="${formatNumber(model.eyes!.y * unit)}" width="${formatNumber(cellSize)}" height="${formatNumber(cellSize)}" fill="#111"/>`,
        ),
      ].join("")
    : "";
  const body = [
    `<rect width="${AVATAR_SIZE}" height="${AVATAR_SIZE}" rx="${formatNumber(AVATAR_RADIUS)}" fill="${BACKGROUND}"/>`,
    `<g clip-path="url(#tile)">${cells}${eyes}</g>`,
  ].join("");

  return createSvgDocument(body, clipPath);
}

export function generateSiliconAvatar(id: string, level: number): GeneratedAvatar {
  const model = createSiliconModel(id, level);

  return {
    generatorVersion: AVATAR_GENERATOR_VERSION,
    kind: "silicon",
    seed: model.seed,
    svg: createSiliconSvg(model),
  };
}
