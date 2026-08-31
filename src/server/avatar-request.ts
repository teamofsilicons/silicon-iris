import { type AvatarKind, type AvatarRequest } from "~/domain/avatar/types";

const MAX_IDENTIFIER_LENGTH = 256;

export type RequestParseResult =
  { request: AvatarRequest; success: true } | { code: string; message: string; success: false };

function invalid(code: string, message: string): RequestParseResult {
  return { code, message, success: false };
}

export function parseAvatarRequest(url: URL, kind: AvatarKind): RequestParseResult {
  const id = url.searchParams.get("id")?.trim() ?? "";

  if (id.length === 0) {
    return invalid("missing_id", 'The "id" query parameter is required.');
  }

  if ([...id].length > MAX_IDENTIFIER_LENGTH) {
    return invalid(
      "id_too_long",
      `The "id" query parameter must not exceed ${MAX_IDENTIFIER_LENGTH} characters.`,
    );
  }

  if (kind === "carbon") {
    return { request: { id, kind }, success: true };
  }

  const rawLevel = url.searchParams.get("level");
  if (rawLevel === null || rawLevel.length === 0) {
    return { request: { id, kind, level: 1 }, success: true };
  }

  if (!/^\d+$/.test(rawLevel)) {
    return invalid("invalid_level", 'The "level" query parameter must be a positive integer.');
  }

  const level = Number(rawLevel);
  if (!Number.isSafeInteger(level) || level < 1) {
    return invalid("invalid_level", 'The "level" query parameter must be a positive integer.');
  }

  return { request: { id, kind, level }, success: true };
}
