export const TOKEN_STORAGE_KEY = 'taskapi.token';

/** Claims issued by the backend: `{ sub, username }` plus standard `iat` / `exp`. */
export interface JwtPayload {
  sub: number;
  username: string;
  exp: number;
  iat?: number;
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // storage unavailable — nothing to clear
  }
}

/** Decodes (does not verify) a JWT payload. Returns null for malformed tokens. */
export function decodeJwt(token: string): JwtPayload | null {
  try {
    const segment = token.split('.')[1];
    if (!segment) return null;
    const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    const payload: unknown = JSON.parse(new TextDecoder().decode(bytes));

    if (
      typeof payload === 'object' &&
      payload !== null &&
      'exp' in payload &&
      'username' in payload &&
      typeof payload.exp === 'number' &&
      typeof payload.username === 'string'
    ) {
      return payload as JwtPayload;
    }
    return null;
  } catch {
    return null;
  }
}

export function isExpired(payload: JwtPayload, skewMs = 5_000) {
  return payload.exp * 1000 <= Date.now() + skewMs;
}
