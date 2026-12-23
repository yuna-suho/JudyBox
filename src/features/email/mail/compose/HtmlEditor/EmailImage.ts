import Image from "@tiptap/extension-image";
import { editorImageSrc } from "@/features/email/mail/compose/html";

export const EmailImage = Image.extend({
  parseHTML() {
    return [
      {
        tag: "img[src]",
        getAttrs: (element) => {
          if (!(element instanceof HTMLElement)) {
            return false;
          }
          const src = editorImageSrc(element.getAttribute("src") || "");
          if (!src) {
            return false;
          }
          return { src, alt: element.getAttribute("alt") };
        },
      },
    ];
  },
  addInputRules() {
    return [];
  },
  addNodeView() {
    return ({ node }) => {
      const img = document.createElement("img");
      const paint = (current: { attrs: Record<string, unknown>; type: { name: string } }) => {
        const src = typeof current.attrs.src === "string" ? current.attrs.src : "";
        const shown = editorImageSrc(src);
        if (shown) {
          img.src = shown;
        } else {
          img.removeAttribute("src");
        }
        const alt = typeof current.attrs.alt === "string" ? current.attrs.alt : "";
        if (alt) {
          img.alt = alt;
        } else {
          img.removeAttribute("alt");
        }
      };
      paint(node);
      return {
        dom: img,
        ignoreMutation: () => true,
        update(updated) {
          if (updated.type.name !== node.type.name) {
            return false;
          }
          paint(updated);
          return true;
        },
      };
    };
  },
});
