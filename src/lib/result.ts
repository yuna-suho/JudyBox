export type Failure = { ok: false; status: number; message: string };

export function fail(status: number, message: string): Failure {
  return { ok: false, status, message };
}

export function asRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

export function readText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function isEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function errorCode(error: unknown) {
  if (!error || typeof error !== "object" || !("code" in error)) {
    return "";
  }
  return typeof error.code === "string" ? error.code : "";
}

export function responseCode(error: unknown) {
  if (!error || typeof error !== "object" || !("responseCode" in error)) {
    return 0;
  }
  return typeof error.responseCode === "number" ? error.responseCode : 0;
}
