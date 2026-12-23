import DOMPurify from "isomorphic-dompurify";
import { INLINE_IMAGE_DATA_LIMIT } from "@/features/email/mail/compose/limits";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "h1",
  "h2",
  "h3",
  "ul",
  "ol",
  "li",
  "a",
  "img",
  "blockquote",
  "code",
  "pre",
  "hr",
];

const ALLOWED_ATTR = ["href", "rel", "src", "alt"];

let hooksReady = false;

const DATA_IMAGE =
  /^data:image\/(jpeg|png|gif|webp);base64,[a-z0-9+/=]+$/i;

export function inlineImageSrc(value: string) {
  const trimmed = value.trim().replace(/\s/g, "");
  if (trimmed.length > INLINE_IMAGE_DATA_LIMIT || !DATA_IMAGE.test(trimmed)) {
    return "";
  }
  return trimmed;
}

export function editorImageSrc(value: string) {
  return inlineImageSrc(value) || safeImageUrl(value);
}

export function emailHtmlMarkup(html: string) {
  return html.replace(
    /\bsrc=(["'])data:image\/(?:jpeg|png|gif|webp);base64,[^"']*\1/gi,
    'src=""',
  );
}

export function safeImageUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2000) {
    return "";
  }
  try {
    const url = new URL(trimmed.includes(":") ? trimmed : `https://${trimmed}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "";
    }
    if (url.username || url.password) {
      return "";
    }
    return url.toString();
  } catch {
    return "";
  }
}

function installSanitizeHooks() {
  if (hooksReady) {
    return;
  }
  hooksReady = true;
  DOMPurify.addHook("uponSanitizeAttribute", (node, data) => {
    if (node.nodeName !== "IMG" || data.attrName !== "src") {
      return;
    }
    const raw = data.attrValue.trim();
    if (/^cid:/i.test(raw)) {
      return;
    }
    const inline = inlineImageSrc(raw);
    if (inline) {
      data.attrValue = inline;
      return;
    }
    const src = safeImageUrl(data.attrValue);
    if (!src) {
      data.keepAttr = false;
      return;
    }
    data.attrValue = src;
  });
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.nodeName === "IMG" && !node.getAttribute("src")) {
      node.parentNode?.removeChild(node);
    }
  });
}

export function sanitizeEmailHtml(html: string) {
  installSanitizeHooks();
  return String(
    DOMPurify.sanitize(html, {
      ALLOWED_TAGS,
      ALLOWED_ATTR,
    }),
  );
}

export function emailHtmlText(html: string) {
  return html
    .replace(/<img\b[^>]*>/gi, (tag) => {
      const alt = tag.match(/\balt=["']([^"']*)["']/i)?.[1]?.trim() ?? "";
      return alt ? `\n${alt}\n` : "\n[image]\n";
    })
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|h1|h2|h3|li|blockquote|pre)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function emailHtmlIsEmpty(html: string) {
  return emailHtmlText(html).length === 0;
}

