import { type AvatarKind } from "~/domain/avatar/types";

export function createAvatarUrl(kind: AvatarKind, id: string, level = 1): string {
  const parameters = new URLSearchParams({ id: id.trim() });
  if (kind === "silicon") parameters.set("level", String(level));

  return `/pfp/${kind}?${parameters.toString()}`;
}
