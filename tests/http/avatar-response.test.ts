import sharp from "sharp";
import { beforeEach, describe, expect, it } from "vitest";

import { clearAvatarCache } from "../../src/server/avatar-cache";
import { handleAvatarRequest } from "../../src/server/avatar-response";

describe("avatar HTTP responses", () => {
  beforeEach(() => clearAvatarCache());

  it.each([
    ["carbon", "https://iris.test/pfp/carbon?id=saket"],
    ["silicon", "https://iris.test/pfp/silicon?id=head_of_tech%3Atos&level=2"],
  ] as const)("returns a directly usable %s PNG", async (kind, url) => {
    const response = await handleAvatarRequest(new Request(url), kind);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const metadata = await sharp(bytes).metadata();

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/png");
    expect(response.headers.get("Content-Disposition")).toBe("inline");
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(response.headers.get("Cache-Control")).toContain("public");
    expect(metadata).toMatchObject({ format: "png", height: 512, width: 512 });
  });

  it("returns a cache-validating 304 response for a matching ETag", async () => {
    const url = "https://iris.test/pfp/carbon?id=saket";
    const initial = await handleAvatarRequest(new Request(url), "carbon");
    const etag = initial.headers.get("ETag");
    const validated = await handleAvatarRequest(
      new Request(url, { headers: { "If-None-Match": etag! } }),
      "carbon",
    );

    expect(etag).toBeTruthy();
    expect(validated.status).toBe(304);
    expect(await validated.text()).toBe("");
  });

  it("returns a structured, non-cacheable problem for invalid input", async () => {
    const response = await handleAvatarRequest(
      new Request("https://iris.test/pfp/silicon?id=agent&level=nope"),
      "silicon",
    );

    expect(response.status).toBe(400);
    expect(response.headers.get("Content-Type")).toContain("application/problem+json");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "invalid_level",
        message: 'The "level" query parameter must be a positive integer.',
      },
    });
  });
});
