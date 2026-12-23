import { randomUUID } from "crypto";
import {
  ATTACHMENT_BYTES,
  INLINE_IMAGE_BYTES,
  isInlineImageType,
} from "@/features/email/mail/compose/limits";
import { inlineImageSrc } from "@/features/email/mail/compose/html";

type Failure = { ok: false; status: number; message: string };

export type InlineAttachment = {
  filename: string;
  contentType: string;
  content: Buffer;
  cid: string;
  inline: true;
};

const DATA_SRC =
  /(<img\b[^>]*\bsrc=)(["'])(data:image\/(?:jpeg|png|gif|webp);base64,[^"']+)\2/gi;

function fail(status: number, message: string): Failure {
  return { ok: false, status, message };
}

function extensionFor(type: string) {
  if (type === "image/jpeg") {
    return ".jpg";
  }
  if (type === "image/png") {
    return ".png";
  }
  if (type === "image/gif") {
    return ".gif";
  }
  return ".webp";
}

export function extractInlineImages(html: string):
  | Failure
  | { ok: true; html: string; attachments: InlineAttachment[] } {
  const attachments: InlineAttachment[] = [];
  let invalid = "";
  const next = html.replace(
    DATA_SRC,
    (full, start: string, quote: string, src: string) => {
      const data = inlineImageSrc(src);
      const match = data.match(
        /^data:(image\/(?:jpeg|png|gif|webp));base64,([a-z0-9+/=]+)$/i,
      );
      if (!match) {
        invalid = "Image type is invalid";
        return full;
      }
      const contentType = match[1].toLowerCase();
      if (!isInlineImageType(contentType)) {
        invalid = "Image type is invalid";
        return full;
      }
      const content = Buffer.from(match[2], "base64");
      if (!content.length) {
        invalid = "Image is empty";
        return full;
      }
      if (content.length > INLINE_IMAGE_BYTES || content.length > ATTACHMENT_BYTES) {
        invalid = "Image is too large";
        return full;
      }
      const cid = `inline-${randomUUID()}@judybox`;
      attachments.push({
        filename: `image-${attachments.length + 1}${extensionFor(contentType)}`,
        contentType,
        content,
        cid,
        inline: true,
      });
      return `${start}${quote}cid:${cid}${quote}`;
    },
  );
  if (invalid) {
    return fail(400, invalid);
  }
  return { ok: true, html: next, attachments };
}
