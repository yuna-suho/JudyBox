import DOMPurify from "isomorphic-dompurify";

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

const MEDIA_PATH = /^\/media\/([a-f\d]{24})$/i;

export function trackerIdFromMediaUrl(src: string) {
  try {
    const url = new URL(src, "http://local.invalid");
    return url.pathname.match(MEDIA_PATH)?.[1] || "";
  } catch {
    return "";
  }
}

export function trackerPreviewSrc(src: string) {
  const id = trackerIdFromMediaUrl(src);
  return id ? `/api/trackers/${id}/file` : "";
}

function previewHtml(html: string) {
  return sanitizeEmailHtml(html).replace(
    /(<img\b[^>]*\bsrc=")([^"]*)(")/gi,
    (full, start: string, src: string, end: string) => {
      const local = trackerPreviewSrc(src);
      if (local) {
        return `${start}${local}${end}`;
      }
      if (trackerIdFromMediaUrl(src)) {
        return full.replace(/\ssrc="[^"]*"/i, "");
      }
      return full;
    },
  );
}

export function previewDocument(html: string) {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body { margin: 0; padding: 12px 14px; font: 14px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; color: rgba(0, 0, 0, 0.88); }
  p { margin: 0 0 0.75em; }
  h1, h2, h3 { margin: 0.4em 0; line-height: 1.3; }
  ul, ol { margin: 0 0 0.75em; padding-left: 1.4em; }
  blockquote { margin: 0 0 0.75em; padding-left: 12px; border-left: 3px solid #d9d9d9; color: rgba(0, 0, 0, 0.65); }
  a { color: #1677ff; }
  img { display: block; max-width: 100%; height: auto; margin: 0 0 0.75em; }
  pre { margin: 0 0 0.75em; padding: 8px 12px; background: #f5f5f5; border-radius: 6px; overflow: auto; }
</style>
</head>
<body>${previewHtml(html)}</body>
</html>`;
}
