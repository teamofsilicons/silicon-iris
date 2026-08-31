export const AVATAR_GENERATOR_VERSION = 1;

export type AvatarKind = "carbon" | "silicon";

export interface AvatarRequest {
  id: string;
  kind: AvatarKind;
  level?: number;
}

export interface GeneratedAvatar {
  generatorVersion: number;
  kind: AvatarKind;
  seed: number;
  svg: string;
}
