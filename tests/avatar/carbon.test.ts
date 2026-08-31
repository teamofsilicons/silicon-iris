import { describe, expect, it } from "vitest";

import { createCarbonModel, generateCarbonAvatar } from "../../src/domain/avatar/carbon";

describe("Carbon avatar generation", () => {
  it("is deterministic for an identifier", () => {
    expect(generateCarbonAvatar("saket")).toEqual(generateCarbonAvatar("saket"));
  });

  it("uses the Carbon namespace when deriving a seed", () => {
    const carbon = createCarbonModel("head_of_tech:tos");

    expect(carbon.seed).not.toBe(1_552_827_851);
    expect(carbon.dots).toHaveLength(400);
  });

  it("creates distinct fields for distinct identifiers", () => {
    const first = generateCarbonAvatar("saket");
    const second = generateCarbonAvatar("shubham");

    expect(first.seed).not.toBe(second.seed);
    expect(first.svg).not.toBe(second.svg);
  });
});
