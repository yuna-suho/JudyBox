export const ATTACHMENT_LIMIT = 10;
export const ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const ATTACHMENT_TOTAL_BYTES = 25 * 1024 * 1024;

export const INLINE_IMAGE_BYTES = 5 * 1024 * 1024;
export const INLINE_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
] as const;

export const INLINE_IMAGE_DATA_LIMIT =
  Math.ceil((INLINE_IMAGE_BYTES * 4) / 3) + 64;

export function isInlineImageType(value: string) {
  return (INLINE_IMAGE_TYPES as readonly string[]).includes(
    value.trim().toLowerCase(),
  );
}
