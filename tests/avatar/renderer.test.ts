import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { renderAvatarPng } from "../../src/server/avatar-renderer";

describe("avatar PNG rendering", () => {
  it.each([
    { id: "saket", kind: "carbon" as const },
    { id: "head_of_tech:tos", kind: "silicon" as const, level: 2 },
  ])("renders a 512px $kind PNG", async (request) => {
    const avatar = await renderAvatarPng(request);
    const metadata = await sharp(avatar.bytes).metadata();

    expect(Array.from(avatar.bytes.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(metadata.format).toBe("png");
    expect(metadata.width).toBe(512);
    expect(metadata.height).toBe(512);
    expect(avatar.etag).toMatch(/^"[\w-]{43}"$/);
  });

  it("produces byte-identical output across repeated renders", async () => {
    const first = await renderAvatarPng({ id: "saket", kind: "carbon" });
    const second = await renderAvatarPng({ id: "saket", kind: "carbon" });

    expect(first.etag).toBe(second.etag);
    expect(first.bytes).toEqual(second.bytes);
  });
});
