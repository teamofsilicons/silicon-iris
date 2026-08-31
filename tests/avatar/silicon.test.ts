import { describe, expect, it } from "vitest";

import {
  colorForSiliconLevel,
  createSiliconModel,
  generateSiliconAvatar,
} from "../../src/domain/avatar/silicon";

describe("Silicon avatar generation", () => {
  it("is deterministic for an identifier and level", () => {
    expect(generateSiliconAvatar("head_of_tech:tos", 2)).toEqual(
      generateSiliconAvatar("head_of_tech:tos", 2),
    );
  });

  it("keeps the creature shape stable across hierarchy levels", () => {
    const firstLevel = createSiliconModel("head_of_tech:tos", 1);
    const thirdLevel = createSiliconModel("head_of_tech:tos", 3);
    const shapeOf = (model: ReturnType<typeof createSiliconModel>) =>
      model.cells.map(({ alpha, x, y }) => ({ alpha, x, y }));

    expect(shapeOf(firstLevel)).toEqual(shapeOf(thirdLevel));
    expect(firstLevel.cells.map(({ color }) => color)).not.toEqual(
      thirdLevel.cells.map(({ color }) => color),
    );
  });

  it("maps the supplied hierarchy colors and safely cycles deeper levels", () => {
    expect(colorForSiliconLevel(1)).toBe("#2196f3");
    expect(colorForSiliconLevel(2)).toBe("#d92417");
    expect(colorForSiliconLevel(3)).toBe("#ffeb3b");
    expect(colorForSiliconLevel(4)).toBe("#009688");
    expect(colorForSiliconLevel(9)).toBe(colorForSiliconLevel(1));
  });

  it("always creates a visible creature with eyes", () => {
    for (const id of ["a", "head_of_tech:tos", "growth:acme", "🧠"] as const) {
      const model = createSiliconModel(id, 1);
      expect(model.cells.length).toBeGreaterThan(0);
      expect(model.eyes).not.toBeNull();
    }
  });
});
