import { describe, expect, it } from "vitest";

import { createRandom, hashString } from "../../src/domain/avatar/random";

describe("avatar random primitives", () => {
  it("keeps the supplied hash contract stable", () => {
    expect(hashString("head_of_tech:tos")).toBe(1_552_827_851);
    expect(hashString("carbon:saket")).toBe(2_567_797_227);
  });

  it("returns the same random stream for the same seed", () => {
    const first = createRandom(42);
    const second = createRandom(42);

    expect(Array.from({ length: 10 }, first)).toEqual(Array.from({ length: 10 }, second));
  });
});
