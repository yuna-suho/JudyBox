import { sanitizeEmailHtml } from "./sanitize";

const MEDIA_PATH = /^\/media\/([a-f\d]{24})$/i;

export function trackerIdFromMediaUrl(src: string) {
  try {
    const url = new URL(src, "http://local.invalid");
    return url.pathname.match(MEDIA_PATH)?.[1] || "";
  } catch {
    return "";
  }
}

function previewHtml(html: string) {
  return sanitizeEmailHtml(html);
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
