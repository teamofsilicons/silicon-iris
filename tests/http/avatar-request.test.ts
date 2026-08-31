import { describe, expect, it } from "vitest";

import { parseAvatarRequest } from "../../src/server/avatar-request";

describe("avatar request parsing", () => {
  it("requires a non-empty identifier", () => {
    expect(parseAvatarRequest(new URL("https://iris.test/pfp/carbon"), "carbon")).toMatchObject({
      code: "missing_id",
      success: false,
    });
    expect(
      parseAvatarRequest(new URL("https://iris.test/pfp/carbon?id=%20%20"), "carbon"),
    ).toMatchObject({ code: "missing_id", success: false });
  });

  it("trims and accepts Unicode identifiers within the limit", () => {
    expect(
      parseAvatarRequest(new URL("https://iris.test/pfp/carbon?id=%20%E2%9C%A8saket%20"), "carbon"),
    ).toEqual({ request: { id: "✨saket", kind: "carbon" }, success: true });
  });

  it("counts Unicode code points rather than UTF-16 units", () => {
    const accepted = "🧠".repeat(256);
    const rejected = "🧠".repeat(257);

    expect(
      parseAvatarRequest(new URL(`https://iris.test/pfp/carbon?id=${accepted}`), "carbon"),
    ).toMatchObject({ success: true });
    expect(
      parseAvatarRequest(new URL(`https://iris.test/pfp/carbon?id=${rejected}`), "carbon"),
    ).toMatchObject({ code: "id_too_long", success: false });
  });

  it("defaults a Silicon to the first hierarchy level", () => {
    expect(
      parseAvatarRequest(new URL("https://iris.test/pfp/silicon?id=growth%3Atos"), "silicon"),
    ).toEqual({ request: { id: "growth:tos", kind: "silicon", level: 1 }, success: true });
  });

  it.each(["0", "-1", "1.5", "NaN", "1e2", "9007199254740992"])(
    "rejects invalid Silicon level %s",
    (level) => {
      const result = parseAvatarRequest(
        new URL(`https://iris.test/pfp/silicon?id=growth%3Atos&level=${level}`),
        "silicon",
      );

      expect(result).toMatchObject({ code: "invalid_level", success: false });
    },
  );
});
