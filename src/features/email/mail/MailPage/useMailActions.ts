"use client";

import type { ComposeState } from "./useCompose";
import { useFolderActions } from "./useFolderActions";
import { useMessageActions } from "./useMessageActions";
import type { MailboxState } from "./useMailbox";

export function useMailActions(box: MailboxState, compose: ComposeState) {
  const messages = useMessageActions(box, compose);
  const folders = useFolderActions(box, messages);
  return { ...messages, ...folders };
}

export type MailActions = ReturnType<typeof useMailActions>;
