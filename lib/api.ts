const DEFAULT_TIMEOUT_MS = 30000;

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(message: string, status: number, code = "request_failed") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type TokenState = { accessToken: string | null };
const tokens: TokenState = { accessToken: null };

export function apiBase() {
  return process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
}

export function setAccessToken(token: string | null) {
  tokens.accessToken = token;
}

export function getAccessToken() {
  return tokens.accessToken;
}

async function parseError(response: Response) {
  try {
    const payload = await response.json();
    const detail = payload.detail;
    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? detail.map((item: { msg?: string }) => item.msg).filter(Boolean).join(" ")
          : payload.details?.errors?.[0]?.msg || "Request failed";
    return new ApiError(message || "Request failed", response.status, payload.code || "request_failed");
  } catch {
    return new ApiError("Request failed", response.status);
  }
}

async function refreshAccessToken() {
  const response = await fetch(`${apiBase()}/api/v1/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  if (!response.ok) {
    setAccessToken(null);
    throw await parseError(response);
  }
  const payload = await response.json();
  setAccessToken(payload.access_token);
  return payload.access_token as string;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit & { timeoutMs?: number; raw?: boolean } = {},
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    init.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  );
  const headers = new Headers(init.headers);
  if (tokens.accessToken) headers.set("Authorization", `Bearer ${tokens.accessToken}`);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  try {
    let response = await fetch(`${apiBase()}${path}`, {
      ...init,
      headers,
      credentials: "include",
      signal: controller.signal,
    });
    if (response.status === 401 && !path.startsWith("/api/v1/auth/")) {
      await refreshAccessToken();
      if (tokens.accessToken) headers.set("Authorization", `Bearer ${tokens.accessToken}`);
      response = await fetch(`${apiBase()}${path}`, {
        ...init,
        headers,
        credentials: "include",
        signal: controller.signal,
      });
    }
    if (!response.ok) throw await parseError(response);
    if (response.status === 204) return undefined as T;
    if (init.raw) return response as T;
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("The request timed out.", 408, "timeout");
    }
    throw new ApiError("The API is unavailable.", 503, "api_unavailable");
  } finally {
    clearTimeout(timeout);
  }
}
