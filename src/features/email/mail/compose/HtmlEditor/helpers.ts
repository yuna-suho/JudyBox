import {
  INLINE_IMAGE_TYPES,
  isInlineImageType,
} from "@/features/email/mail/compose/limits";

export const IMAGE_ACCEPT = INLINE_IMAGE_TYPES.join(",");

export type ImageTarget = {
  from: number;
  to: number;
  selected: boolean;
};

export type EditorActive = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  bulletList: boolean;
  orderedList: boolean;
  link: boolean;
  image: boolean;
  tracker: boolean;
};

export function safeLink(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }
  try {
    const url = new URL(trimmed.includes(":") ? trimmed : `https://${trimmed}`);
    if (
      url.protocol !== "http:" &&
      url.protocol !== "https:" &&
      url.protocol !== "mailto:"
    ) {
      return "";
    }
    return url.toString();
  } catch {
    return "";
  }
}

export function imageFiles(files: FileList | File[] | null | undefined) {
  return Array.from(files || []).filter((file) => {
    if (file.type) {
      return isInlineImageType(file.type);
    }
    return /\.(jpe?g|png|gif|webp)$/i.test(file.name);
  });
}

export function readImageFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Could not read the image"));
    reader.readAsDataURL(file);
  });
}
