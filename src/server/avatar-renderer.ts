import { createHash } from "node:crypto";

import sharp from "sharp";

import { generateCarbonAvatar } from "~/domain/avatar/carbon";
import { generateSiliconAvatar } from "~/domain/avatar/silicon";
import { AVATAR_SIZE } from "~/domain/avatar/svg";
import { type AvatarRequest } from "~/domain/avatar/types";

export interface RenderedAvatar {
  bytes: Uint8Array;
  etag: string;
  height: number;
  width: number;
}

export async function renderAvatarPng(request: AvatarRequest): Promise<RenderedAvatar> {
  const avatar =
    request.kind === "carbon"
      ? generateCarbonAvatar(request.id)
      : generateSiliconAvatar(request.id, request.level ?? 1);
  const bytes = await sharp(Buffer.from(avatar.svg))
    .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: "fill" })
    .png({ adaptiveFiltering: true, compressionLevel: 9 })
    .toBuffer();
  const digest = createHash("sha256").update(bytes).digest("base64url");

  return {
    bytes,
    etag: `"${digest}"`,
    height: AVATAR_SIZE,
    width: AVATAR_SIZE,
  };
}
