import { type AvatarKind } from "~/domain/avatar/types";

import { getRenderedAvatar } from "./avatar-cache";
import { parseAvatarRequest } from "./avatar-request";

const SUCCESS_CACHE_CONTROL = "public, max-age=86400, stale-while-revalidate=604800";

const PUBLIC_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cross-Origin-Resource-Policy": "cross-origin",
  "X-Content-Type-Options": "nosniff",
} as const;

function createErrorResponse(code: string, message: string): Response {
  return Response.json(
    { error: { code, message } },
    {
      headers: {
        ...PUBLIC_HEADERS,
        "Cache-Control": "no-store",
        "Content-Type": "application/problem+json; charset=utf-8",
      },
      status: 400,
    },
  );
}

export async function handleAvatarRequest(request: Request, kind: AvatarKind): Promise<Response> {
  const result = parseAvatarRequest(new URL(request.url), kind);
  if (!result.success) return createErrorResponse(result.code, result.message);

  const avatar = await getRenderedAvatar(result.request);
  if (request.headers.get("If-None-Match") === avatar.etag) {
    return new Response(null, {
      headers: {
        ...PUBLIC_HEADERS,
        "Cache-Control": SUCCESS_CACHE_CONTROL,
        ETag: avatar.etag,
      },
      status: 304,
    });
  }

  return new Response(avatar.bytes.slice().buffer, {
    headers: {
      ...PUBLIC_HEADERS,
      "Cache-Control": SUCCESS_CACHE_CONTROL,
      "Content-Disposition": "inline",
      "Content-Type": "image/png",
      ETag: avatar.etag,
    },
    status: 200,
  });
}
