import { useQueryClient } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { toast } from 'sonner';
import { login as loginRequest } from '@/api/auth';
import { setUnauthorizedHandler } from '@/lib/api-client';
import {
  clearToken,
  decodeJwt,
  getToken,
  isExpired,
  setToken,
  TOKEN_STORAGE_KEY,
} from '@/lib/auth';
import { AuthContext, type AuthContextValue, type AuthUser } from './auth-context';

/** Largest delay setTimeout supports (~24.8 days). */
const MAX_TIMEOUT_MS = 2_147_483_647;

function readUser(): AuthUser | null {
  const token = getToken();
  if (!token) return null;
  const payload = decodeJwt(token);
  if (!payload || isExpired(payload)) {
    clearToken();
    return null;
  }
  return {
    id: payload.sub,
    username: payload.username,
    expiresAt: payload.exp * 1000,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(readUser);

  const logout = useCallback<AuthContextValue['logout']>(
    (reason = 'manual') => {
      clearToken();
      setUser(null);
      queryClient.clear();
      if (reason === 'expired') {
        toast.error('Your session has expired. Please sign in again.', {
          id: 'session-expired',
        });
      }
    },
    [queryClient],
  );

  const login = useCallback<AuthContextValue['login']>(
    async (username, password) => {
      const { accessToken } = await loginRequest(username, password);
      const payload = decodeJwt(accessToken);
      if (!payload) throw new Error('The server returned an invalid token.');
      setToken(accessToken);
      queryClient.clear();
      setUser({
        id: payload.sub,
        username: payload.username,
        expiresAt: payload.exp * 1000,
      });
    },
    [queryClient],
  );

  // Any 401 from the API (expired / revoked token) signs the user out.
  useEffect(() => {
    setUnauthorizedHandler(() => logout('expired'));
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Proactively sign out when the token expires.
  useEffect(() => {
    if (!user) return;
    const delay = Math.min(Math.max(user.expiresAt - Date.now(), 0), MAX_TIMEOUT_MS);
    const timer = window.setTimeout(() => logout('expired'), delay);
    return () => window.clearTimeout(timer);
  }, [user, logout]);

  // Keep multiple tabs in sync (sign in / sign out elsewhere).
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === TOKEN_STORAGE_KEY) setUser(readUser());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout]);

  return <AuthContext value={value}>{children}</AuthContext>;
}
