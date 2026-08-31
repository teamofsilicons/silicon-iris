import { type APIEvent } from "@solidjs/start/server";

import { handleAvatarRequest } from "~/server/avatar-response";

export function GET(event: APIEvent): Promise<Response> {
  return handleAvatarRequest(event.request, "silicon");
}
