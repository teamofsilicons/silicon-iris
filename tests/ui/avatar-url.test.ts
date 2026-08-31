import { describe, expect, it } from "vitest";

import { createAvatarUrl } from "../../src/lib/avatar-url";

describe("avatar URL construction", () => {
  it("encodes Carbon identifiers without a level", () => {
    expect(createAvatarUrl("carbon", " Saket & Co ")).toBe("/pfp/carbon?id=Saket+%26+Co");
  });

  it("encodes Silicon identifiers and hierarchy levels", () => {
    expect(createAvatarUrl("silicon", "head_of_tech:tos", 3)).toBe(
      "/pfp/silicon?id=head_of_tech%3Atos&level=3",
    );
  });
});
