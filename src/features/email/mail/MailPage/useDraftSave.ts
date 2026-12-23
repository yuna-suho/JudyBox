"use client";

import type { FormInstance } from "antd";
import { useCallback, useEffect, useRef } from "react";
import { api } from "@/services/api";
import { appendAttachments, composeDirty } from "./helpers";
import type { ComposeValues } from "./types";
import type { Dispatch, SetStateAction } from "react";

type ComposeRef = {
  open: boolean;
  sending: boolean;
  draftId: string;
  smtpId: string;
  accountId: string;
};

export function useDraftSave(
  composeForm: FormInstance<ComposeValues>,
  composeRef: { current: ComposeRef },
  setDraftId: Dispatch<SetStateAction<string>>,
) {
  const draftSave = useRef<Promise<void> | null>(null);
  const leavingPage = useRef(false);

  const saveDraft = useCallback(
    async (keepalive = false) => {
      if (draftSave.current) {
        if (keepalive) {
          return;
        }
        await draftSave.current;
      }
      const state = composeRef.current;
      if (!state.open || state.sending || (!state.smtpId && !state.accountId)) {
        return;
      }
      const values = composeForm.getFieldsValue();
      if (!composeDirty(values)) {
        return;
      }
      const body = new FormData();
      body.append("draft", "1");
      body.append("smtpId", state.smtpId);
      body.append("accountId", state.accountId);
      body.append("draftId", state.draftId);
      body.append("to", values.to || "");
      body.append("subject", values.subject || "");
      body.append("html", values.html || "");
      appendAttachments(body, values.attachments);
      const run = (async () => {
        if (keepalive) {
          await fetch("/api/email", {
            method: "POST",
            body,
            keepalive: true,
            credentials: "include",
          });
          return;
        }
        const result = await api<{ id?: string }>("/api/email", {
          method: "POST",
          form: body,
        });
        if (result.id) {
          setDraftId(result.id);
          composeRef.current.draftId = result.id;
        }
      })();
      draftSave.current = run;
      try {
        await run;
      } finally {
        if (draftSave.current === run) {
          draftSave.current = null;
        }
      }
    },
    [composeForm, composeRef, setDraftId],
  );

  useEffect(() => {
    const onLeave = () => {
      leavingPage.current = true;
      void saveDraft(true);
    };
    window.addEventListener("beforeunload", onLeave);
    window.addEventListener("pagehide", onLeave);
    return () => {
      window.removeEventListener("beforeunload", onLeave);
      window.removeEventListener("pagehide", onLeave);
      if (!leavingPage.current) {
        void saveDraft(false);
      }
    };
  }, [saveDraft]);

  return saveDraft;
}

export type { ComposeRef };
