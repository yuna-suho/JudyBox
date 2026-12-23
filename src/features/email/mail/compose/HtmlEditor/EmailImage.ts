import Image from "@tiptap/extension-image";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { editorImageSrc, trackerIdFromMediaUrl } from "@/features/email/mail/compose/html";

export const EmailImage = Image.extend({
  addProseMirrorPlugins() {
    return [
      ...(this.parent?.() || []),
      new Plugin({
        key: new PluginKey("singleTrackerImage"),
        appendTransaction(transactions, _oldState, newState) {
          if (!transactions.some((transaction) => transaction.docChanged)) {
            return null;
          }
          const extras: { from: number; to: number }[] = [];
          let seen = false;
          newState.doc.descendants((node, pos) => {
            if (node.type.name !== "image") {
              return;
            }
            const src = typeof node.attrs.src === "string" ? node.attrs.src : "";
            if (!trackerIdFromMediaUrl(src)) {
              return;
            }
            if (seen) {
              extras.push({ from: pos, to: pos + node.nodeSize });
              return;
            }
            seen = true;
          });
          if (extras.length === 0) {
            return null;
          }
          const transaction = newState.tr;
          for (const extra of extras.reverse()) {
            transaction.delete(extra.from, extra.to);
          }
          return transaction;
        },
      }),
    ];
  },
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
