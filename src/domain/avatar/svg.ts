export const AVATAR_SIZE = 512;
export const AVATAR_RADIUS = AVATAR_SIZE * 0.075;

export function createSvgDocument(body: string, definitions = ""): string {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg"',
    ` width="${AVATAR_SIZE}" height="${AVATAR_SIZE}"`,
    ` viewBox="0 0 ${AVATAR_SIZE} ${AVATAR_SIZE}"`,
    ' role="img">',
    definitions ? `<defs>${definitions}</defs>` : "",
    body,
    "</svg>",
  ].join("");
}

export function formatNumber(value: number, precision = 3): string {
  return Number(value.toFixed(precision)).toString();
}
