import { describe, expect, it } from "vitest";

import { createCarbonModel, generateCarbonAvatar } from "../../src/domain/avatar/carbon";
import { hashString } from "../../src/domain/avatar/random";

describe("Carbon avatar generation", () => {
  it("is deterministic for an identifier", () => {
    expect(generateCarbonAvatar("saket")).toEqual(generateCarbonAvatar("saket"));
  });

  it("uses the Carbon namespace when deriving a seed", () => {
    const carbon = createCarbonModel("head_of_tech:tos");

    expect(carbon.seed).toBe(hashString("carbon:head_of_tech:tos"));
  });

  it("creates distinct portraits for distinct identifiers", () => {
    const first = generateCarbonAvatar("saket");
    const second = generateCarbonAvatar("shubham");

    expect(first.seed).not.toBe(second.seed);
    expect(first.svg).not.toBe(second.svg);
  });
  it("varies actual feature geometry across IDs, not just the palette", () => {
    const models = Array.from({ length: 96 }, (_, index) => createCarbonModel(`person-${index}`));
    for (const part of [
      "hat",
      "eyes",
      "face",
      "hair",
      "brows",
      "nose",
      "mouth",
      "beard",
      "accessory",
    ] as const) {
      const shapes = new Set(
        models.map((model) =>
          JSON.stringify(
            model.pixels
              .filter((pixel) => pixel.part === part)
              .map(({ x, y, width, height }) => [x, y, width, height]),
          ),
        ),
      );
      expect(shapes.size, `${part} must have multiple visible shapes`).toBeGreaterThan(1);
    }
    const eyeTraits = new Set(models.map((model) => model.traits.eyes));
    expect([...eyeTraits].sort()).toEqual(["square", "wide"]);
    for (const model of models) {
      const whites = model.pixels.filter(
        (pixel) => pixel.part === "eyes" && pixel.color === "#ffffff",
      );
      expect(whites.length).toBeGreaterThanOrEqual(2);
      expect(
        model.pixels.filter((pixel) => pixel.part === "eyes" && pixel.color !== "#ffffff"),
      ).toHaveLength(2);
      expect(whites.every((pixel) => pixel.height === 1)).toBe(true);
    }
    expect(new Set(models.map((model) => model.traits.hat)).size).toBe(6);
  });

  it("keeps all generated details within the portrait canvas", () => {
    for (let index = 0; index < 96; index++) {
      const model = createCarbonModel(`person-${index}`);
      expect(model.traits.hair !== "none" || model.traits.hat !== "none").toBe(true);
      expect(model.pixels.some((pixel) => pixel.part === "hair" || pixel.part === "hat")).toBe(
        true,
      );
      expect(new Set(model.pixels.map(({ x, y }) => `${x}:${y}`)).size).toBe(model.pixels.length);
      for (const pixel of model.pixels) {
        expect(Number.isInteger(pixel.x) && Number.isInteger(pixel.y)).toBe(true);
        expect(pixel.width).toBe(1);
        expect(pixel.height).toBe(1);
        if (pixel.part === "face") {
          const channels = pixel.color.match(/\d+/g)!.map(Number);
          expect(channels[0]).toBeGreaterThanOrEqual(210);
          expect(channels[1]).toBeGreaterThanOrEqual(180);
          expect(channels[2]).toBeGreaterThanOrEqual(145);
        }
        expect(pixel.width).toBeGreaterThan(0);
        expect(pixel.height).toBeGreaterThan(0);
        expect(pixel.x).toBeGreaterThanOrEqual(0);
        expect(pixel.y).toBeGreaterThanOrEqual(0);
        expect(pixel.x + pixel.width).toBeLessThanOrEqual(12);
        expect(pixel.y + pixel.height).toBeLessThanOrEqual(12);
        expect(pixel.opacity).toBeGreaterThan(0);
        expect(pixel.opacity).toBeLessThanOrEqual(1);
      }
    }
  });
});
