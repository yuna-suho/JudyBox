"use client";

import { useSession } from "@/hooks/useSession";
import { useCompose } from "./useCompose";
import { useMailActions } from "./useMailActions";
import { useMailbox } from "./useMailbox";

export function useMailPage() {
  const { user } = useSession();
  const box = useMailbox(user);
  const compose = useCompose(box);
  const actions = useMailActions(box, compose);
  return { user, ...box, ...compose, ...actions };
}

export type MailPageState = ReturnType<typeof useMailPage>;
