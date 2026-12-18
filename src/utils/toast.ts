"use client";

import "toastr/build/toastr.min.css";
import type toastr from "toastr";

type ToastrClient = typeof toastr;

let loading: Promise<ToastrClient> | null = null;

function loadToastr() {
  if (!loading) {
    loading = import("toastr").then((mod) => {
      const toastr = mod.default;
      toastr.options = {
        closeButton: true,
        progressBar: true,
        positionClass: "toast-bottom-right",
        timeOut: 4000,
        extendedTimeOut: 1000,
        newestOnTop: true,
      };
      return toastr;
    });
  }
  return loading;
}

function show(kind: "success" | "error", text: string) {
  if (typeof window === "undefined") {
    return;
  }
  void loadToastr().then((toastr) => {
    toastr[kind](text);
  });
}

export function notifySuccess(text: string) {
  show("success", text);
}

export function notifyError(text: string) {
  show("error", text);
}
