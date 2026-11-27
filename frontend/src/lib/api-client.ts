import { clearToken, getToken } from './auth';

export const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(
  /\/+$/,
  '',
);

/** Error thrown for any non-2xx response or network failure. */
export class ApiError extends Error {
  readonly status: number;
  /** NestJS returns `message` as a string or (for validation errors) a string[]. */
  readonly messages: string[];

  constructor(status: number, messages: string[]) {
    super(messages[0] ?? `Request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.messages = messages;
  }
}

let unauthorizedHandler: (() => void) | null = null;

/** Registered by the AuthProvider so a 401 anywhere signs the user out. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface RequestOptions {
  method?: Method;
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
  /** Attach the bearer token and treat 401 as an expired session. Default true. */
  auth?: boolean;
}

const FALLBACK_MESSAGES: Record<number, string> = {
  0: 'Unable to reach the server. Check your connection and try again.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to do that.',
  404: 'The requested resource was not found.',
  500: 'Something went wrong on the server. Please try again.',
};

function extractMessages(body: unknown): string[] | null {
  if (typeof body !== 'object' || body === null || !('message' in body)) {
    return null;
  }
  const { message } = body;
  if (typeof message === 'string') return [message];
  if (Array.isArray(message)) {
    const strings = message.filter((m): m is string => typeof m === 'string');
    return strings.length ? strings : null;
  }
  return null;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export async function apiRequest<T>(
  path: string,
  { method = 'GET', body, query, signal, auth = true }: RequestOptions = {},
): Promise<T> {
  const url = new URL(API_BASE_URL + path, window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(0, [FALLBACK_MESSAGES[0]]);
  }

  const text = await response.text();
  const data = text ? parseJson(text) : undefined;

  if (!response.ok) {
    if (response.status === 401 && auth) {
      clearToken();
      unauthorizedHandler?.();
    }
    const fallback =
      FALLBACK_MESSAGES[response.status] ??
      (response.status >= 500 ? FALLBACK_MESSAGES[500] : undefined) ??
      `Request failed with status ${response.status}`;
    throw new ApiError(response.status, extractMessages(data) ?? [fallback]);
  }

  return data as T;
}

export function getErrorMessage(error: unknown) {
  if (error instanceof ApiError) return error.messages.join(' · ');
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}
