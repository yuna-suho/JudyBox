type ApiOptions = {
  method?: string;
  body?: unknown;
  form?: FormData;
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = "GET", body, form } = options;
  const response = await fetch(path, {
    method,
    body: form || (body === undefined ? undefined : JSON.stringify(body)),
    headers:
      body === undefined || form
        ? undefined
        : { "Content-Type": "application/json" },
  });
  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      data = null;
    }
  }
  if (!response.ok) {
    const message =
      data &&
      typeof data === "object" &&
      "message" in data &&
      typeof data.message === "string"
        ? data.message
        : "";
    throw new ApiError(message, response.status);
  }
  return data as T;
}
