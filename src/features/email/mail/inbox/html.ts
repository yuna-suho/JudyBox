import DOMPurify from "isomorphic-dompurify";
import { INLINE_IMAGE_DATA_LIMIT } from "@/features/email/mail/compose/limits";
import { safeImageUrl } from "@/features/email/mail/compose/html";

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
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "li",
  "a",
  "img",
  "blockquote",
  "code",
  "pre",
  "hr",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "td",
  "th",
  "div",
  "span",
  "font",
  "center",
  "small",
  "sub",
  "sup",
];

const ALLOWED_ATTR = [
  "href",
  "rel",
  "src",
  "alt",
  "title",
  "width",
  "height",
  "align",
  "valign",
  "colspan",
  "rowspan",
  "bgcolor",
  "color",
  "style",
];

let hooksReady = false;

function cidValue(value: string) {
  const trimmed = value.trim();
  if (!trimmed.toLowerCase().startsWith("cid:")) {
    return "";
  }
  const cid = trimmed.slice(4).replace(/^<|>$/g, "").trim();
  if (!cid || cid.length > 300 || /[\s"'<>]/.test(cid)) {
    return "";
  }
  return cid;
}

function dataImageUrl(value: string) {
  const trimmed = value.trim().replace(/\s/g, "");
  if (
    trimmed.length > INLINE_IMAGE_DATA_LIMIT ||
    !/^data:image\/(jpeg|png|gif|webp);base64,[a-z0-9+/=]+$/i.test(trimmed)
  ) {
    return "";
  }
  return trimmed;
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
    if (cidValue(data.attrValue) || dataImageUrl(data.attrValue)) {
      if (dataImageUrl(data.attrValue)) {
        data.attrValue = dataImageUrl(data.attrValue);
      }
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
    if (node.nodeName === "A") {
      node.setAttribute("rel", "noopener noreferrer");
      node.setAttribute("target", "_blank");
    }
    if (node.nodeName === "IMG" && !node.getAttribute("src")) {
      node.parentNode?.removeChild(node);
    }
  });
}

export function sanitizeInboxHtml(html: string) {
  installSanitizeHooks();
  return String(
    DOMPurify.sanitize(html, {
      ALLOWED_TAGS,
      ALLOWED_ATTR,
    }),
  );
}

export function rewriteCidImages(
  html: string,
  images: { cid: string; mimeType: string; content: Buffer }[],
) {
  if (!html || images.length === 0) {
    return html;
  }
  const byCid = new Map(
    images.map((image) => [image.cid.toLowerCase(), image]),
  );
  return html.replace(
    /(<img\b[^>]*\bsrc=")(cid:[^"]+)(")/gi,
    (full, start: string, src: string, end: string) => {
      const cid = cidValue(src);
      const image = cid ? byCid.get(cid.toLowerCase()) : undefined;
      if (!image) {
        return full.replace(/\ssrc="[^"]*"/i, "");
      }
      return `${start}data:${image.mimeType};base64,${image.content.toString("base64")}${end}`;
    },
  );
}

export function inboxDocument(html: string) {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body { margin: 0; padding: 12px 14px; font: 14px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; color: rgba(0, 0, 0, 0.88); word-break: break-word; }
  p { margin: 0 0 0.75em; }
  h1, h2, h3, h4, h5, h6 { margin: 0.4em 0; line-height: 1.3; }
  ul, ol { margin: 0 0 0.75em; padding-left: 1.4em; }
  blockquote { margin: 0 0 0.75em; padding-left: 12px; border-left: 3px solid #d9d9d9; color: rgba(0, 0, 0, 0.65); }
  a { color: #1677ff; }
  img { display: block; max-width: 100%; height: auto; margin: 0 0 0.75em; }
  pre { margin: 0 0 0.75em; padding: 8px 12px; background: #f5f5f5; border-radius: 6px; overflow: auto; }
  table { border-collapse: collapse; max-width: 100%; margin: 0 0 0.75em; }
  td, th { border: 1px solid #f0f0f0; padding: 6px 8px; vertical-align: top; }
</style>
</head>
<body>${html}</body>
</html>`;
}
