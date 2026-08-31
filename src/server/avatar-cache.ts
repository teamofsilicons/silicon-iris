import { type AvatarRequest } from "~/domain/avatar/types";

import { renderAvatarPng, type RenderedAvatar } from "./avatar-renderer";

const MAX_CACHE_ENTRIES = 128;
const renderCache = new Map<string, Promise<RenderedAvatar>>();

function cacheKey(request: AvatarRequest): string {
  return `${request.kind}:${request.level ?? 0}:${request.id}`;
}

function touch(key: string, value: Promise<RenderedAvatar>): void {
  renderCache.delete(key);
  renderCache.set(key, value);
}

function evictOldestEntry(): void {
  if (renderCache.size <= MAX_CACHE_ENTRIES) return;
  const oldestKey = renderCache.keys().next().value;
  if (oldestKey !== undefined) renderCache.delete(oldestKey);
}

export function getRenderedAvatar(request: AvatarRequest): Promise<RenderedAvatar> {
  const key = cacheKey(request);
  const cached = renderCache.get(key);

  if (cached) {
    touch(key, cached);
    return cached;
  }

  const rendering = renderAvatarPng(request).catch((error: unknown) => {
    renderCache.delete(key);
    throw error;
  });
  touch(key, rendering);
  evictOldestEntry();

  return rendering;
}

export function clearAvatarCache(): void {
  renderCache.clear();
}
