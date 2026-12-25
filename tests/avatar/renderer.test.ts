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

  it.each(["saket", "shubham", "carbon@example.com"])(
    "keeps the pixel portrait visible on a white background for %s",
    async (id) => {
      const avatar = await renderAvatarPng({ id, kind: "carbon" });
      const { data, info } = await sharp(avatar.bytes)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const pixel = (x: number, y: number) => {
        const offset = (y * info.width + x) * info.channels;
        return Array.from(data.subarray(offset, offset + 3));
      };

      expect(pixel(0, 0)).toEqual([255, 255, 255]);
      expect(pixel(511, 511)).toEqual([255, 255, 255]);
      // A visible face with dark facial features.
      const face = await sharp(avatar.bytes)
        .extract({ left: 158, top: 228, width: 196, height: 112 })
        .removeAlpha()
        .raw()
        .toBuffer();
      let darkPixels = 0;
      for (let offset = 0; offset < face.length; offset += 3) {
        if (face[offset]! < 120 && face[offset + 1]! < 120 && face[offset + 2]! < 120) darkPixels++;
      }
      expect(darkPixels).toBeGreaterThan(100);
    },
  );
});
