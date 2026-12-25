import { clamp, createRandom, hashString, randomFloat, randomItem } from "./random";
import { AVATAR_SIZE, createSvgDocument, formatNumber } from "./svg";
import { type GeneratedAvatar } from "./types";

export const CARBON_GENERATOR_VERSION = 5;
type Rgb = readonly [number, number, number];
type Part =
  "face" | "hair" | "hat" | "eyes" | "brows" | "nose" | "mouth" | "beard" | "accessory" | "shirt";

const FEATURES = {
  hat: ["brim", "cap", "beanie", "bucket", "beret", "none"],
  // Keep the original selection slots so existing square/wide eyes stay stable.
  eyes: ["square", "wide", "square", "wide", "square"],
  gaze: ["left", "center", "right"],
  spacing: ["close", "wide"],
  face: ["round", "square", "tapered", "narrow"],
  hair: ["crop", "bob", "curls", "swept", "none"],
  brows: ["flat", "raised", "angled", "none"],
  nose: ["short", "long", "button"],
  mouth: ["smile", "neutral", "grin", "open", "small"],
  beard: ["none", "stubble", "goatee", "mustache"],
  accessory: ["none", "glasses", "earring", "freckles", "scarf"],
} as const;
type Traits = { -readonly [K in keyof typeof FEATURES]: (typeof FEATURES)[K][number] };

interface CarbonPixel {
  color: string;
  opacity: number;
  part: Part;
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface CarbonModel {
  pixels: CarbonPixel[];
  traits: Traits;
  seed: number;
}

const COLORS: readonly [Rgb, ...Rgb[]] = [
  [218, 89, 72],
  [224, 151, 122],
  [192, 140, 65],
  [75, 145, 131],
  [91, 126, 173],
  [155, 104, 137],
  [75, 91, 117],
  [153, 157, 92],
];
const SKINS: readonly [Rgb, ...Rgb[]] = [
  [232, 210, 170],
  [239, 215, 189],
  [238, 204, 191],
  [235, 219, 185],
];
const HAIRS: readonly [Rgb, ...Rgb[]] = [
  [204, 181, 132],
  [180, 176, 162],
  [219, 159, 135],
  [155, 177, 173],
  [159, 167, 191],
];
const EYES: readonly [Rgb, ...Rgb[]] = [
  [25, 25, 24],
  [59, 47, 37],
  [47, 77, 69],
  [51, 69, 94],
];
const UNIT = 28;
const OFFSET = (AVATAR_SIZE - 12 * UNIT) / 2;

function pixelColor(base: Rgb, warmth = 0, lightness = 0): string {
  return `rgb(${base
    .map((channel, index) =>
      Math.round(
        clamp(channel + lightness + (index === 0 ? warmth : index === 2 ? -warmth : 0), 0, 255),
      ),
    )
    .join(",")})`;
}

export function createCarbonModel(id: string): CarbonModel {
  const seed = hashString(`carbon:${id}`);
  // Separate streams keep each trait independent from drawing order and shading.
  const pick = <T>(name: string, values: readonly [T, ...T[]]): T =>
    randomItem(createRandom(hashString(`carbon:${id}:${name}`)), values);
  const traits: Traits = {
    hat: pick("hat", FEATURES.hat),
    eyes: pick("eyes", FEATURES.eyes),
    gaze: pick("gaze", FEATURES.gaze),
    spacing: pick("spacing", FEATURES.spacing),
    face: pick("face", FEATURES.face),
    hair: pick("hair", FEATURES.hair),
    brows: pick("brows", FEATURES.brows),
    nose: pick("nose", FEATURES.nose),
    mouth: pick("mouth", FEATURES.mouth),
    beard: pick("beard", FEATURES.beard),
    accessory: pick("accessory", FEATURES.accessory),
  };
  if (traits.hat === "none" && traits.hair === "none") {
    traits.hair = pick("hair-fallback", ["crop", "bob", "curls", "swept"]);
  }
  const random = createRandom(seed);
  const hat = pick("hat-color", COLORS);
  const skin = pick("skin-color", SKINS);
  const hair = pick("hair-color", HAIRS);
  const shirt = pick("shirt-color", COLORS);
  const iris = pick("eye-color", EYES);
  // One final color per cell: every detail occupies the same whole square tile.
  const cells = new Map<string, CarbonPixel>();
  const put = (part: Part, x: number, y: number, color: string, opacity = 1) => {
    cells.set(`${x}:${y}`, { part, x, y, width: 1, height: 1, color, opacity });
  };
  const tile = (part: Part, x: number, y: number, color: Rgb, opacity = 0.8) => {
    put(
      part,
      x,
      y,
      pixelColor(color, randomFloat(random, -10, 10), randomFloat(random, -10, 10)),
      opacity * randomFloat(random, 0.85, 1),
    );
  };
  const row = (part: Part, y: number, left: number, right: number, color: Rgb, opacity = 0.8) => {
    for (let x = left; x <= right; x++) tile(part, x, y, color, opacity);
  };

  // Face widths vary across the forehead, cheeks, and jaw rather than merely recoloring a mask.
  const widths = {
    round: [6, 8, 8, 8, 6, 4],
    square: [8, 8, 8, 8, 8, 6],
    tapered: [8, 8, 8, 6, 6, 4],
    narrow: [6, 6, 8, 6, 4, 4],
  }[traits.face];
  for (const [index, width] of widths.entries()) {
    row("face", index + 4, (12 - width) / 2, (12 + width) / 2 - 1, skin, index === 5 ? 0.55 : 0.85);
  }
  const earLeft = traits.face === "narrow" ? 2 : 1;
  tile("face", earLeft, 6, skin, 0.55);
  tile("face", 11 - earLeft, 6, skin, 0.55);
  row("face", 10, 5, 6, skin, 0.4);
  row("shirt", 11, 4, 7, shirt, 0.25);

  if (traits.hair !== "none") {
    row("hair", 3, 3, 8, hair, 0.5);
    if (traits.hair === "crop") row("hair", 4, 3, 8, hair, 0.75);
    if (traits.hair === "swept") {
      row("hair", 4, 2, 6, hair);
      tile("hair", 2, 5, hair);
    }
    if (traits.hair === "bob") {
      for (let y = 4; y <= 8; y++) {
        tile("hair", 2, y, hair, 0.65);
        tile("hair", 9, y, hair, 0.65);
      }
      row("hair", 4, 3, 8, hair);
    }
    if (traits.hair === "curls") {
      for (const [x, y] of [
        [2, 4],
        [3, 3],
        [4, 4],
        [5, 3],
        [6, 4],
        [7, 3],
        [8, 4],
        [9, 4],
        [2, 5],
        [9, 5],
      ])
        tile("hair", x!, y!, hair);
    }
  }

  switch (traits.hat) {
    case "brim":
      row("hat", 1, 4, 7, hat, 0.28);
      row("hat", 2, 3, 8, hat, 0.52);
      row("hat", 3, 1, 10, hat, 0.9);
      break;
    case "cap":
      row("hat", 2, 3, 7, hat, 0.45);
      row("hat", 3, 2, 8, hat, 0.8);
      row("hat", 4, 7, 10, hat, 0.9);
      break;
    case "beanie":
      tile("hat", 5, 0, hat, 0.3);
      row("hat", 1, 4, 7, hat, 0.4);
      row("hat", 2, 3, 8, hat, 0.65);
      row("hat", 3, 2, 9, hat, 0.9);
      break;
    case "bucket":
      row("hat", 1, 3, 8, hat, 0.4);
      row("hat", 2, 3, 8, hat, 0.65);
      row("hat", 3, 2, 9, hat, 0.9);
      tile("hat", 1, 4, hat, 0.65);
      tile("hat", 10, 4, hat, 0.65);
      break;
    case "beret":
      tile("hat", 7, 1, hat, 0.35);
      row("hat", 2, 3, 9, hat, 0.6);
      row("hat", 3, 2, 8, hat, 0.85);
      break;
  }

  const eyeWidth = traits.eyes === "wide" ? 3 : 2;
  const leftEye = traits.eyes === "wide" || traits.spacing === "wide" ? 2 : 3;
  const eyeXs = [leftEye, 12 - leftEye - eyeWidth];
  const ink = pixelColor(iris);
  for (const [index, x] of eyeXs.entries()) {
    for (let column = 0; column < eyeWidth; column++) put("eyes", x + column, 6, "#ffffff");
    const pupil =
      traits.gaze === "left"
        ? 0
        : traits.gaze === "right"
          ? eyeWidth - 1
          : Math.floor(eyeWidth / 2);
    put("eyes", x + pupil, 6, ink);
    if (traits.brows === "flat") row("brows", 5, x, x + eyeWidth - 1, hair, 0.4);
    if (traits.brows === "raised") tile("brows", x + pupil, 4, hair, 0.4);
    if (traits.brows === "angled")
      tile("brows", x + (index === 0 ? eyeWidth - 1 : 0), 5, hair, 0.4);
  }
  const nose: Rgb = [220, 187, 146];
  if (traits.nose === "short") tile("nose", 5, 7, nose, 0.65);
  if (traits.nose === "long") {
    tile("nose", 5, 7, nose, 0.6);
    tile("nose", 5, 8, nose, 0.5);
  }
  if (traits.nose === "button") tile("nose", 6, 7, nose, 0.55);

  if (traits.beard === "stubble") row("beard", 9, 4, 7, hair, 0.35);
  if (traits.beard === "goatee") row("beard", 9, 5, 6, hair, 0.45);
  if (traits.beard === "mustache") row("beard", 7, 4, 7, hair, 0.4);
  const mouth: Rgb = [223, 179, 162];
  if (traits.mouth === "neutral") row("mouth", 8, 5, 6, mouth, 0.6);
  if (traits.mouth === "small") tile("mouth", 5, 8, mouth, 0.55);
  if (traits.mouth === "open") tile("mouth", 6, 8, mouth, 0.7);
  if (traits.mouth === "grin") {
    row("mouth", 8, 4, 7, mouth, 0.55);
    row("mouth", 9, 5, 6, mouth, 0.4);
  }
  if (traits.mouth === "smile") {
    tile("mouth", 4, 8, mouth, 0.55);
    row("mouth", 9, 5, 6, mouth, 0.5);
    tile("mouth", 7, 8, mouth, 0.55);
  }

  // Coarse accessories share the face grid; no thin strokes or fractional pixels.
  if (traits.accessory === "glasses") {
    for (const x of eyeXs) {
      row("accessory", 5, x, x + eyeWidth - 1, hat, 0.55);
      row("accessory", 7, x, x + eyeWidth - 1, hat, 0.4);
      tile("accessory", x - 1, 6, hat, 0.45);
      tile("accessory", x + eyeWidth, 6, hat, 0.45);
    }
  }
  if (traits.accessory === "earring") tile("accessory", 11 - earLeft, 7, [231, 204, 120], 0.7);
  if (traits.accessory === "freckles") {
    for (const x of [3, 8]) tile("accessory", x, 7, [232, 171, 152], 0.5);
  }
  if (traits.accessory === "scarf") {
    row("accessory", 10, 4, 7, hat, 0.6);
    tile("accessory", 7, 11, hat, 0.4);
  }
  return { pixels: [...cells.values()], traits, seed };
}

export function createCarbonSvg(model: CarbonModel): string {
  const pixels = model.pixels
    .map(
      ({ color, opacity, x, y, width, height }) =>
        `<rect x="${formatNumber(OFFSET + x * UNIT)}" y="${formatNumber(OFFSET + y * UNIT)}" width="${formatNumber(width * UNIT)}" height="${formatNumber(height * UNIT)}" fill="${color}" opacity="${formatNumber(opacity)}"/>`,
    )
    .join("");
  return createSvgDocument(
    `<rect width="${AVATAR_SIZE}" height="${AVATAR_SIZE}" fill="#ffffff"/><g shape-rendering="crispEdges">${pixels}</g>`,
  );
}
export function generateCarbonAvatar(id: string): GeneratedAvatar {
  const model = createCarbonModel(id);
  return {
    generatorVersion: CARBON_GENERATOR_VERSION,
    kind: "carbon",
    seed: model.seed,
    svg: createCarbonSvg(model),
  };
}
