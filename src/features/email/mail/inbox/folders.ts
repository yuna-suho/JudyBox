import type { ImapFlow, ListResponse } from "imapflow";
import type { InboxFolderKind, InboxMailbox } from "@/types";
import type { AccessUser } from "@/lib/access";
import { withImap } from "./reader";

export const FOLDER_ORDER: InboxFolderKind[] = [
  "inbox",
  "drafts",
  "sent",
  "junk",
  "trash",
  "archive",
  "flagged",
  "all",
  "custom",
];

function mailboxFlags(box: ListResponse) {
  return [...(box.flags || [])].map((flag) => flag.toLowerCase());
}

function mailboxSelectable(box: ListResponse) {
  const flags = mailboxFlags(box);
  return (
    box.listed !== false &&
    !flags.includes("\\noselect") &&
    !flags.includes("\\nonexistent")
  );
}

export function folderKind(box: ListResponse): InboxFolderKind {
  const special = (box.specialUse || "").toLowerCase();
  if (box.path.toUpperCase() === "INBOX" || special === "\\inbox") {
    return "inbox";
  }
  if (special === "\\drafts") {
    return "drafts";
  }
  if (special === "\\sent") {
    return "sent";
  }
  if (special === "\\junk") {
    return "junk";
  }
  if (special === "\\trash") {
    return "trash";
  }
  if (special === "\\archive") {
    return "archive";
  }
  if (special === "\\flagged") {
    return "flagged";
  }
  if (special === "\\all") {
    return "all";
  }
  return "custom";
}

function folderLabel(box: ListResponse) {
  return box.name || box.path;
}

function folderDepth(box: ListResponse) {
  if (box.parent && box.parent.length > 0) {
    return box.parent.length;
  }
  const delimiter = box.delimiter || "/";
  if (!delimiter || !box.path.includes(delimiter)) {
    return 0;
  }
  return box.path.split(delimiter).length - 1;
}

async function readBoxes(client: ImapFlow) {
  try {
    return await client.list({
      statusQuery: { messages: true, unseen: true },
    });
  } catch (error) {
    console.error("IMAP folder status failed", error);
    return client.list();
  }
}

function mergeBoxes(groups: ListResponse[][]) {
  const byPath = new Map<string, ListResponse>();
  for (const group of groups) {
    for (const box of group) {
      const current = byPath.get(box.path);
      if (!current) {
        byPath.set(box.path, box);
        continue;
      }
      byPath.set(box.path, {
        ...current,
        ...box,
        specialUse: box.specialUse || current.specialUse,
        status: box.status || current.status,
      });
    }
  }
  return [...byPath.values()];
}

export function specialKind(box: ListResponse) {
  return folderKind(box);
}

export async function findBox(client: ImapFlow, path: string) {
  const boxes = await client.list();
  return boxes.find((box) => box.path === path) || null;
}

export async function trashPath(client: ImapFlow) {
  const boxes = await client.list();
  const special = boxes.find(
    (box) => (box.specialUse || "").toLowerCase() === "\\trash",
  );
  if (special) {
    return special.path;
  }
  const named = boxes.find(
    (box) => /trash|deleted/i.test(box.path) || /trash|deleted/i.test(box.name || ""),
  );
  return named?.path || "";
}

export async function listMailboxes(id: string, user: AccessUser) {
  return withImap(id, user, async (client) => {
    const listed = await readBoxes(client);
    let extra: ListResponse[] = [];
    try {
      extra = await client.list({ listOnly: true });
    } catch (error) {
      console.error("IMAP folder list failed", error);
    }
    const mailboxes: InboxMailbox[] = mergeBoxes([listed, extra])
      .filter(mailboxSelectable)
      .map((box) => {
        const kind = folderKind(box);
        return {
          path: box.path,
          name: box.name || box.path,
          label: folderLabel(box),
          specialUse: box.specialUse || "",
          kind,
          delimiter: box.delimiter || "/",
          depth: folderDepth(box),
          messages: box.status?.messages ?? 0,
          unseen: box.status?.unseen ?? 0,
        };
      })
      .sort((left, right) => {
        const kindOrder =
          FOLDER_ORDER.indexOf(left.kind) - FOLDER_ORDER.indexOf(right.kind);
        if (kindOrder !== 0) {
          return kindOrder;
        }
        return left.path.localeCompare(right.path);
      });
    return { ok: true as const, mailboxes };
  });
}
